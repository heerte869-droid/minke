import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createServer} from 'node:http';
import {chromium} from 'playwright-core';
import {operate} from '../browser-extension/page.js';

test('extension: visible operation arrives before click, fast mode snaps, switching and stale targets',async t=>{
  const browser=await chromium.launch({headless:true,executablePath:process.env.WHALE_TEST_CHROMIUM||chromium.executablePath()});
  t.after(()=>browser.close());
  const page=await browser.newPage({viewport:{width:800,height:500}});
  const server=createServer((_req,res)=>{res.setHeader('content-type','text/html');res.end('<button id="a" style="position:absolute;left:60px;top:100px;width:80px;height:40px">A</button><button id="b" style="position:absolute;left:600px;top:250px;width:80px;height:40px">B</button>')});
  await new Promise(r=>server.listen(0,'127.0.0.1',r));
  t.after(()=>server.close());
  await page.goto('http://127.0.0.1:'+server.address().port);
  await page.addScriptTag({content:await readFile(new URL('../browser-extension/cursor-layer.js',import.meta.url),'utf8')});
  const data='data:image/png;base64,'+(await readFile(new URL('../browser-extension/cursor-large.png',import.meta.url))).toString('base64');
  await page.evaluate(()=>{
    window.clicked=[];
    for(const el of document.querySelectorAll('button'))el.addEventListener('click',()=>{
      const host=document.querySelector('[data-dsh-cursor]'),r=host.getBoundingClientRect(),target=el.getBoundingClientRect();
      clicked.push({id:el.id,t:performance.now(),error:Math.hypot(r.x+r.width*88/1254-target.x-target.width/2,r.y+r.height*88/1254-target.y-target.height/2),duration:getComputedStyle(host).transitionDuration});
    });
  });
  let epoch=1,call=0;
  async function mode(reducedMotion,active=true,displayMode='clean'){
    await page.evaluate(async p=>window.__dshWhaleCursor.bind({...p,url:location.href}),{key:'fixture',epoch:epoch++,active,mode:displayMode,variant:'large',size:64,hotspot:88/1254,hold:5000,data,reducedMotion});
  }
  const args=async()=>page.evaluate(()=>({origin:location.origin,url:location.href,deadline:Date.now()+5000}));
  async function observe(){return page.evaluate(operate,{...(await args()),op:'observe'});}
  async function click(title,reducedMotion,tabActive=true,mutate){
    const s=await observe();assert.ok(s.tree,JSON.stringify(s));const ref=s.tree.find(n=>n.title===title)?.ref;
    assert.ok(ref);
    if(mutate)await page.evaluate(()=>setTimeout(()=>{document.getElementById('b').textContent='Changed'},55));
    const start=performance.now();
    const result=await page.evaluate(operate,{...(await args()),op:'click',snapshotId:s.snapshotId,ref,callId:String(++call),shareKey:'fixture',showCursor:true,tabActive,reducedMotion});
    return {result,elapsed:performance.now()-start};
  }
  const trace=()=>page.evaluate(async()=>{
    const points=[],until=performance.now()+330;
    while(performance.now()<until){
      await new Promise(requestAnimationFrame);
      const host=document.querySelector('[data-dsh-cursor]');
      if(host){const r=host.getBoundingClientRect();points.push({x:r.x+r.width*88/1254,y:r.y+r.height*88/1254});}
    }
    return points;
  });
  await mode(false);assert.equal((await click('A',false)).result.dispatched,true);
  const smoothTrace=trace();const smooth=await click('B',false);assert.equal(smooth.result.dispatched,true);
  const smoothPoints=await smoothTrace;
  assert.ok(smoothPoints.some(p=>p.x>110&&p.x<630),'real intermediate extension frame exists');
  const smoothEvent=await page.evaluate(()=>clicked.at(-1));
  assert.ok(smoothEvent.error<=1,'arrived at exact target BEFORE actual click');
  await mode(true);
  const fastTrace=trace();const fast=await click('A',true);assert.equal(fast.result.dispatched,true);
  const fastPoints=await fastTrace;
  assert.ok(!fastPoints.some(p=>p.x>110&&p.x<630),'speed mode has no interpolated cursor frames');
  const fastEvent=await page.evaluate(()=>clicked.at(-1));
  assert.equal(fastEvent.duration,'0s');assert.ok(fastEvent.error<=1);
  assert.ok(fast.elapsed+45<smooth.elapsed,`fast ${fast.elapsed}ms smooth ${smooth.elapsed}ms`);
  await mode(false);assert.equal((await click('B',false)).result.dispatched,true);
  assert.ok((await page.evaluate(()=>clicked.at(-1))).error<=1);
  await click('A',false);
  const stale=await click('B',false,true,true);
  assert.equal(stale.result.notDispatched,true,'changed target must not be clicked after motion');
  assert.equal(await page.evaluate(()=>clicked.length),5);
  await page.evaluate(()=>{document.getElementById('b').textContent='B'});
  await mode(false,false);
  const background=await click('B',false,false);
  assert.equal(background.result.dispatched,true,'inactive task tab does not wait for motion');
  assert.ok(background.elapsed+45<smooth.elapsed,'Background operation retains the no-animation fast path');
  for(const displayMode of ['clean','companion']){
    await mode(false,true,displayMode);
    await page.evaluate(()=>{
      const button=document.getElementById('a');window.replaced=false;
      button.addEventListener('click',()=>{button.replaceWith(button.cloneNode(true));window.replaced=true},{once:true});
    });
    assert.equal((await click('A',false)).result.dispatched,true);
    assert.equal(await page.evaluate(()=>window.replaced),true);
    // A real rerender removes the original observed control. The completed
    // pointer must stay at its last click rather than disappearing or parking.
    const points=await trace();assert.ok(points.length>3);
    for(const p of points)assert.ok(Math.abs(p.x-100)<1&&Math.abs(p.y-120)<1);
    await page.waitForTimeout(500);
    assert.equal(await page.locator('[data-dsh-cursor]:visible').count(),1);
  }
  // Simulate a stalled frame callback in this disposable page only. A
  // visible operation still snaps to the intended point before input.
  await page.evaluate(()=>{
    const button=document.getElementById('b');
    button.addEventListener('click',()=>{
      const r=document.querySelector('[data-dsh-cursor]').getBoundingClientRect(),b=button.getBoundingClientRect();
      window.slowFrameArrival=Math.hypot(r.x+r.width*88/1254-b.x-b.width/2,r.y+r.height*88/1254-b.y-b.height/2);
    },{once:true});
    window.originalFrame=requestAnimationFrame;
    window.requestAnimationFrame=()=>0;
  });
  try {
    assert.equal((await click('B',false)).result.dispatched,true);
    assert.ok(await page.evaluate(()=>window.slowFrameArrival<=1),'Slow-frame fallback reaches actual target before dispatch');
    assert.equal(await page.locator('[data-dsh-cursor]:visible').count(),1);
  } finally {await page.evaluate(()=>{window.requestAnimationFrame=window.originalFrame;delete window.originalFrame});}
});
