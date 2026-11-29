import AppKit
import ScreenCaptureKit
import CoreMedia
import CoreVideo
import ImageIO

// Visual acceptance only: capture a single exact owned helper window. No
// desktop pixels, user window titles, cursor or audio are collected.
private func emit(_ object:[String:Any]) {
    if let data=try? JSONSerialization.data(withJSONObject:object,options:[.sortedKeys]) {
        FileHandle.standardOutput.write(data);FileHandle.standardOutput.write(Data([10]))
    }
}
private struct Frame {
    let metadata:[String:Any]
    let data:Data
    let width:Int
    let height:Int
    let stride:Int
}
private final class Sink:NSObject,SCStreamOutput {
    var frames:[Frame]=[]
    func stream(_ stream:SCStream,didOutputSampleBuffer sample:CMSampleBuffer,of type:SCStreamOutputType) {
        guard type == .screen, CMSampleBufferIsValid(sample),
              let buffer=sample.imageBuffer,
              let info=CMSampleBufferGetSampleAttachmentsArray(sample,createIfNecessary:false) as? [[SCStreamFrameInfo:Any]],
              let raw=info.first?[.status] as? Int,
              SCFrameStatus(rawValue:raw) == .complete else {return}
        guard frames.count<180 else {return}
        CVPixelBufferLockBaseAddress(buffer,.readOnly)
        defer{CVPixelBufferUnlockBaseAddress(buffer,.readOnly)}
        guard let base=CVPixelBufferGetBaseAddress(buffer) else {return}
        let w=CVPixelBufferGetWidth(buffer),h=CVPixelBufferGetHeight(buffer),stride=CVPixelBufferGetBytesPerRow(buffer)
        let pixels=base.assumingMemoryBound(to:UInt8.self)
        var minX=w,minY=h,maxX = -1,maxY = -1
        // The transparent overlay itself is all that is captured; distinguish
        // the blue/white sprite from the capture's transparent/black padding.
        for y in 0..<h {
            for x in 0..<w {
                let p=pixels+y*stride+x*4
                if max(p[0],p[1],p[2])>24 && p[3]>16 {
                    minX=min(minX,x);minY=min(minY,y);maxX=max(maxX,x);maxY=max(maxY,y)
                }
            }
        }
        let ts=CMSampleBufferGetPresentationTimeStamp(sample).seconds
        let content=(info.first?[.contentRect] as? [String:Any]).flatMap{CGRect(dictionaryRepresentation:$0 as CFDictionary)}
        var row:[String:Any]=["timestamp":ts,"width":w,"height":h,"visible":maxX>=minX&&maxY>=minY]
        if maxX>=minX&&maxY>=minY {row["sprite"]=["x":minX,"y":minY,"width":maxX-minX+1,"height":maxY-minY+1]}
        if let content {row["contentRect"]=["x":content.minX,"y":content.minY,"width":content.width,"height":content.height]}
        frames.append(Frame(metadata:row,data:Data(bytes:base,count:stride*h),width:w,height:h,stride:stride))
    }
}
@main struct Probe {
    @MainActor
    static func main() async {
        guard CommandLine.arguments.count==4,
              let pid=Int32(CommandLine.arguments[1]),pid>0,
              let fixturePID=Int32(CommandLine.arguments[2]),fixturePID>0 else {emit(["event":"error","reason":"invalid-arguments"]);return}
        // Initialize AppKit's WindowServer connection before constructing a
        // window filter. The probe itself never creates or activates a window.
        let app=NSApplication.shared
        app.setActivationPolicy(.prohibited)
        guard CGPreflightScreenCaptureAccess() else {emit(["event":"error","reason":"screen-capture-not-authorized"]);return}
        let directory=URL(fileURLWithPath:CommandLine.arguments[3],isDirectory:true)
        let queue=DispatchQueue(label:"fixture.overlay.render.capture")
        do {
            let content=try await SCShareableContent.excludingDesktopWindows(true,onScreenWindowsOnly:true)
            let matches=content.windows.filter{$0.owningApplication?.processID==pid && $0.owningApplication?.bundleIdentifier=="local.dsh.whale-computer.helper" && $0.isOnScreen}
            guard matches.count==1,let window=matches.first else {emit(["event":"error","reason":"owned-overlay-not-unique","count":matches.count]);return}
            let fixtureWindows=content.windows.filter{$0.owningApplication?.processID==fixturePID && $0.owningApplication?.bundleIdentifier=="local.dsh.computer-use.fixture" && $0.isOnScreen}
            guard fixtureWindows.count==1,let fixture=fixtureWindows.first,
                  let display=content.displays.first(where:{$0.frame.contains(fixture.frame)&&$0.frame.contains(window.frame)}) else {
                emit(["event":"error","reason":"fixture-display-not-unique"]);return
            }
            guard window.frame.width>0,window.frame.height>0,
                  window.frame.minX.isFinite,window.frame.minY.isFinite,
                  !NSScreen.screens.isEmpty else {emit(["event":"error","reason":"invalid-window-frame"]);return}
            let config=SCStreamConfiguration()
            config.sourceRect=fixture.frame.offsetBy(dx:-display.frame.minX,dy:-display.frame.minY)
            config.width=Int(fixture.frame.width.rounded());config.height=Int(fixture.frame.height.rounded())
            config.minimumFrameInterval=CMTime(value:1,timescale:60)
            config.queueDepth=5;config.pixelFormat=kCVPixelFormatType_32BGRA
            config.showsCursor=false;config.capturesAudio=false;config.ignoreShadowsSingleWindow=true
            // Display-coordinate filter with an explicit one-window inclusion
            // list. This keeps the coordinate system stable across resizing;
            // no fixture contents, desktop, or unrelated windows are captured.
            let sink=Sink(),stream=SCStream(filter:SCContentFilter(display:display,including:[window]),configuration:config,delegate:nil)
            try stream.addStreamOutput(sink,type:.screen,sampleHandlerQueue:queue)
            try await stream.startCapture()
            emit(["event":"ready","windowID":Int(window.windowID),"onlyOwnedWindow":true])
            try await Task.sleep(nanoseconds:1_650_000_000)
            try await stream.stopCapture()
            let frames=queue.sync{sink.frames}
            var results:[[String:Any]]=[]
            for (i,frame) in frames.enumerated() {
                var row=frame.metadata
                let name=String(format:"frame-%03d.png",i)
                if let provider=CGDataProvider(data:frame.data as CFData),
                   let image=CGImage(width:frame.width,height:frame.height,bitsPerComponent:8,bitsPerPixel:32,bytesPerRow:frame.stride,space:CGColorSpaceCreateDeviceRGB(),bitmapInfo:CGBitmapInfo(rawValue:CGImageAlphaInfo.premultipliedFirst.rawValue).union(.byteOrder32Little),provider:provider,decode:nil,shouldInterpolate:false,intent:.defaultIntent),
                   let dest=CGImageDestinationCreateWithURL(directory.appendingPathComponent(name) as CFURL,"public.png" as CFString,1,nil) {
                    CGImageDestinationAddImage(dest,image,nil)
                    if CGImageDestinationFinalize(dest) {row["file"]=name}
                }
                results.append(row)
            }
            emit(["event":"result","frames":results,"onlyOwnedWindow":true])
        } catch {emit(["event":"error","reason":"capture-unavailable","detail":String(describing:error)])}
    }
}
