import { readFile } from 'node:fs/promises';
const assets = new Map();
function imageURL(variant) {
  const file = variant === 'mini' ? 'cursor-mini.png' : 'cursor-large.png';
  if (!assets.has(file)) assets.set(file,readFile(new URL('../browser-extension/'+file,import.meta.url)).then(data=>'data:image/png;base64,'+data.toString('base64')));
  return assets.get(file);
}

// This function runs only in the already approved document containing the target.
async function createMarker({ origin, url, hotspot }) {
  if (location.origin !== origin) return null;
  const image = new Image();
  image.alt = '';
  image.src = url;
  let timer;
  try {
    await Promise.race([image.decode(), new Promise((_, reject) => { timer = setTimeout(() => reject(Error('image timeout')),600); })]);
  } finally { clearTimeout(timer); }
  const host = document.createElement('div');
  host.setAttribute('data-whale-ai-pointer','');
  host.setAttribute('aria-hidden','true');
  host.inert = true;
  host.style.cssText = 'all:initial!important;position:fixed!important;top:0!important;left:0!important;pointer-events:none!important;z-index:2147483647!important;margin:0!important;padding:0!important;border:0!important;';
  const shadow = host.attachShadow({mode:'closed'});
  image.style.cssText='display:block;width:100%;height:100%;pointer-events:none;user-select:none;';
  shadow.append(image);
  let expiry, removeListeners = () => {}, placementEpoch=0;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  function disarm() { removeListeners(); removeListeners = () => {}; }
  function stopMotion(){host.style.setProperty('transition','none','important');}
  function hide() {
    placementEpoch++;disarm();clearTimeout(expiry);stopMotion();host.remove();
    document.removeEventListener('visibilitychange',hide);
    window.removeEventListener('resize',hide);
    window.removeEventListener('scroll',hide,true);
    reduced.removeEventListener('change',stopMotion);
  }
  return {
    async arm({node, action, point, size, hold, reducedMotion, origin: expected}) {
      disarm();clearTimeout(expiry);
      if (document.hidden || location.origin !== expected || (node && !node.isConnected)) {hide();return false;}
      const parent = node?.closest('dialog[open]') || document.fullscreenElement || document.documentElement;
      if(host.isConnected&&host.parentElement!==parent)hide();
      const place = (x,y,animate=true) => {
        if (!Number.isFinite(x)||!Number.isFinite(y)||x<0||y<0||x>=innerWidth||y>=innerHeight||document.hidden) {hide();return null;}
        const left=x-size*hotspot,top=y-size*hotspot;
        let duration=0;
        if(animate&&host.isConnected&&!reducedMotion&&!reduced.matches){
          const previous=host.getBoundingClientRect();
          const d=Math.hypot(left-previous.left,top-previous.top);
          if(d>=4)duration=Math.min(225,Math.max(115,95+d*.25));
        }
        host.style.setProperty('width',size+'px','important');
        host.style.setProperty('height',size+'px','important');
        host.style.setProperty('transition',duration?'transform '+duration+'ms cubic-bezier(.333,0,.667,1)':'none','important');
        // Each original drawing has its own normalized tip.
        host.style.setProperty('transform','translate('+ (x-size*hotspot)+'px,'+(y-size*hotspot)+'px)','important');
        if (!host.isConnected) {
          parent.append(host);
          document.addEventListener('visibilitychange',hide);
          window.addEventListener('resize',hide);
          window.addEventListener('scroll',hide,true);
          reduced.addEventListener('change',stopMotion);
        }
        clearTimeout(expiry); expiry=setTimeout(hide,hold);
        return {epoch:++placementEpoch,left,top,duration};
      };
      // Await a real rendered position (not a fixed animation sleep). A
      // throttled/hidden document is never allowed to animate after input.
      const arrived = move => move && new Promise(resolve=>{
        let raf=0,timer=0,finished=false;
        const valid=()=>move.epoch===placementEpoch&&host.isConnected&&!document.hidden&&location.origin===expected;
        const atTarget=()=>{if(!valid())return false;const r=host.getBoundingClientRect();return Math.hypot(r.left-move.left,r.top-move.top)<=0.75};
        const finish=value=>{if(finished)return;finished=true;cancelAnimationFrame(raf);clearTimeout(timer);document.removeEventListener('visibilitychange',visibilityChanged);resolve(value)};
        const visibilityChanged=()=>{if(document.hidden)finish(false)};
        const tick=()=>{
          if(!valid()){finish(false);return}
          if(atTarget()){
            raf=requestAnimationFrame(()=>finish(atTarget()));
          }else raf=requestAnimationFrame(tick);
        };
        // If the frame clock stalls, settle synchronously or disappear;
        // never leave the old transition running behind the click.
        document.addEventListener('visibilitychange',visibilityChanged);
        timer=setTimeout(()=>{
          if(!valid()){finish(false);return}
          cancelAnimationFrame(raf);stopMotion();
          if(!atTarget()){hide();finish(false);return}
          raf=requestAnimationFrame(()=>finish(atTarget()));
          timer=setTimeout(()=>finish(atTarget()),45);
        },Math.min(300,move.duration+65));
        raf=requestAnimationFrame(tick);
      });
      const r=node?.getBoundingClientRect();
      let destination=point;
      if(r){
        const l=Math.max(0,r.left),t=Math.max(0,r.top),right=Math.min(innerWidth,r.right),bottom=Math.min(innerHeight,r.bottom);
        if(right-l>=2&&bottom-t>=2){
          const x=(l+right)/2,y=(t+bottom)/2,hit=document.elementFromPoint(x,y);
          if(hit&&(hit===node||node.contains(hit)))destination={x,y};
        }
      }
      // The intended target is presented before dispatch. For a clipped or
      // offscreen control, don't guess; a trusted event can snap the marker to
      // the exact delivered point without a post-click glide.
      if(destination){
        const smooth=!reducedMotion&&!reduced.matches&&action!=='press';
        const move=place(destination.x,destination.y,smooth);
        if(smooth)await arrived(move);
      }
      else hide();
      if(document.hidden||location.origin!==expected||(node&&!node.isConnected)){hide();return false;}
      if (action==='click'||action==='hover'||action==='drag') {
        const type=action==='hover'?'pointermove':'pointerdown';
        let dragging=false;
        const dragMove=e=>{if(dragging&&e.isTrusted)place(e.clientX,e.clientY,false)};
        const dragEnd=()=>{dragging=false;disarm()};
        const listener=e=>{
          if (!e.isTrusted || (node && !e.composedPath().includes(node)) ||
            (!node && (!point || Math.abs(e.clientX-point.x)>2 || Math.abs(e.clientY-point.y)>2))) return;
          place(e.clientX,e.clientY,false);
          if(action==='drag'){dragging=true;window.removeEventListener(type,listener,true)}
          else disarm();
        };
        window.addEventListener(type,listener,true);
        if(action==='drag'){window.addEventListener('pointermove',dragMove,true);window.addEventListener('pointerup',dragEnd,true)}
        removeListeners=()=>{window.removeEventListener(type,listener,true);window.removeEventListener('pointermove',dragMove,true);window.removeEventListener('pointerup',dragEnd,true)};
        if(!destination){clearTimeout(expiry);expiry=setTimeout(hide,3200)}
      } else if(!destination){hide();return false;}
      return true;
    },
    disarm, hide,
  };
}
export class BrowserCursor {
  #entry; #epoch=0;
  async arm(page,element,args,pref,signal) {
    if (!pref || pref.mode==='hidden') { await this.clear(); return false; }
    const frame=element?.frame ?? page.mainFrame();
    const url=frame.url(), origin=new URL(url).origin;
    if (origin!==new URL(page.url()).origin) return false;
    const variant=pref.variant === 'mini' ? 'mini' : 'large';
    if (this.#entry && (this.#entry.variant!==variant||this.#entry.frame!==frame||this.#entry.url!==url)) await this.clear();
    const epoch=this.#epoch;
    try {
      if (!this.#entry) {
        const handle=await frame.evaluateHandle(createMarker,{origin,url:await imageURL(variant),hotspot:variant==='mini'?48/512:88/1254});
        if(signal?.aborted||epoch!==this.#epoch){await handle.dispose();return false;}
        this.#entry={handle,frame,url,variant};
      }
      const parameters={node:element?.handle??null,action:args.action,
        point:args.x===undefined?null:{x:args.x,y:args.y},size:Math.max(20,Math.min(128,pref.size??28)),
        hold:pref.mode==='companion'?15000:Math.max(300,Math.min(5000,pref.hold??1800)),reducedMotion:pref.reducedMotion===true,origin};
      const armed=await this.#entry.handle.evaluate((r,p)=>r?.arm(p)??false,parameters);
      if(signal?.aborted||epoch!==this.#epoch){await this.clear();return false;}
      return armed;
    }catch{await this.clear();return false;}
  }
  async settled(){await this.#entry?.handle.evaluate(r=>r?.disarm()).catch(()=>{});}
  async clear(){
    this.#epoch++; const entry=this.#entry;this.#entry=undefined;
    if(entry){await entry.handle.evaluate(r=>r?.hide()).catch(()=>{});await entry.handle.dispose().catch(()=>{});}
  }
}
