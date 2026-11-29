import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {chromium} from 'playwright-core';

test('visible cursor glides, retargets and settles; reduced motion and disarm snap immediately', async t=>{
  const browser=await chromium.launch({headless:true,executablePath:process.env.WHALE_TEST_CHROMIUM||chromium.executablePath()});
  t.after(()=>browser.close());
  const page=await browser.newPage({viewport:{width:800,height:500}});
  await page.setContent('<button id="a" style="position:absolute;left:60px;top:100px;width:80px;height:40px">A</button><button id="b" style="position:absolute;left:600px;top:100px;width:80px;height:40px">B</button><button id="c" style="position:absolute;left:300px;top:250px;width:80px;height:40px">C</button>');
  await page.addScriptTag({content:await readFile(new URL('../browser-extension/cursor-layer.js',import.meta.url),'utf8')});
  const data='data:image/png;base64,'+(await readFile(new URL('../browser-extension/cursor-large.png',import.meta.url))).toString('base64');
  await page.evaluate(async data=>{
    window.testBind={key:'fixture',epoch:1,url:location.href,active:true,mode:'clean',variant:'large',size:64,hotspot:88/1254,hold:5000,data};
    await window.__dshWhaleCursor.bind(window.testBind);
    window.__dshWhaleCursor.point(document.getElementById('a'),'fixture');
  },data);
  const location=()=>page.evaluate(()=>{
    const r=document.querySelector('[data-dsh-cursor]').getBoundingClientRect();
    return {x:r.x+r.width*88/1254,y:r.y+r.height*88/1254};
  });
  assert.ok(Math.abs((await location()).x-100)<1);
  await page.evaluate(()=>window.__dshWhaleCursor.point(document.getElementById('b'),'fixture'));
  await page.waitForTimeout(45);
  const middle=await location();
  assert.ok(middle.x>100&&middle.x<640,'observed a rendered intermediate position');
  await page.evaluate(()=>window.__dshWhaleCursor.point(document.getElementById('c'),'fixture'));
  await page.waitForTimeout(240);
  const final=await location();
  assert.ok(Math.abs(final.x-340)<1&&Math.abs(final.y-270)<1,'retargeted arrow reaches the exact intended point');
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.evaluate(()=>window.__dshWhaleCursor.point(document.getElementById('a'),'fixture'));
  assert.ok(Math.abs((await location()).x-100)<1);
  await page.evaluate(()=>window.__dshWhaleCursor.disarm('fixture',1));
  assert.equal(await page.locator('[data-dsh-cursor]').count(),0);
  // Companion playback parks away from the video center after the action,
  // without teleporting across the player. Test real CSS transition frames.
  await page.emulateMedia({reducedMotion:'no-preference'});
  await page.evaluate(async data=>{
    const video=document.createElement('video');video.id='fixtureVideo';
    video.style.cssText='position:absolute;left:140px;top:150px;width:480px;height:280px';
    document.body.append(video);
    await window.__dshWhaleCursor.bind({...window.testBind,key:'video',epoch:2,mode:'companion',data});
    window.__dshWhaleCursor.point(video,'video');
  },data);
  await page.waitForTimeout(300);
  const center=await location();
  const parking=await page.evaluate(async()=>{
    const frames=[],until=performance.now()+1400;
    while(performance.now()<until){
      await new Promise(requestAnimationFrame);
      const r=document.querySelector('[data-dsh-cursor]').getBoundingClientRect();
      frames.push({x:r.x+r.width*88/1254,y:r.y+r.height*88/1254});
    }
    return frames;
  });
  const parked=parking.at(-1),travel=Math.hypot(parked.x-center.x,parked.y-center.y);
  assert.ok(travel>80,'companion moved away from the video center');
  assert.ok(parking.some(p=>Math.hypot(p.x-center.x,p.y-center.y)>5&&Math.hypot(p.x-parked.x,p.y-parked.y)>5),'parking has an observed intermediate rendered position');
  await page.evaluate(()=>window.__dshWhaleCursor.disarm('video',2));
  assert.equal(await page.locator('[data-dsh-cursor]').count(),0);
});
