import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
const out=new URL('./stills/',import.meta.url);await mkdir(out,{recursive:true});
const browser=await chromium.launch({headless:true});
const page=await browser.newPage({viewport:{width:1100,height:850}}),errors=[];
page.on('pageerror',e=>errors.push(e.message));
try{
 await page.goto('http://127.0.0.1:4174/player.html');
 const f=page.frameLocator('iframe'),play=f.locator('[data-film="play"]');
 await play.getByText('▶ 再生',{exact:true}).waitFor();
 console.log('Preview ready');
 for(const [label,t] of [['poster',0],['gate',9],['desk',16],['king',23],['medal',35],['dawn',41],['end',46]]){
  if(t)await f.locator('input').evaluate((el,t)=>{el.value=t;el.dispatchEvent(new Event('input',{bubbles:true}));},t);
  await f.locator('canvas').screenshot({path:new URL(`${label}.png`,out).pathname});
 }
 await page.setViewportSize({width:390,height:720});
 await f.locator('input').evaluate(el=>{el.value=23;el.dispatchEvent(new Event('input',{bubbles:true}));});
 await f.locator('#maou-ending-film').screenshot({path:new URL('mobile.png',out).pathname});
 assert.equal(await f.locator('body').evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
 await page.setViewportSize({width:1100,height:850});
 await f.locator('canvas').evaluate(()=>{
  const original=OfflineAudioContext.prototype.startRendering;
  OfflineAudioContext.prototype.startRendering=async function(){const buffer=await original.call(this);const data=buffer.getChannelData(0);let peak=0,sum=0;for(let i=0;i<data.length;i++){peak=Math.max(peak,Math.abs(data[i]));sum+=data[i]*data[i];}window.__movieAudio={peak,rms:Math.sqrt(sum/data.length),duration:buffer.duration};return buffer;};
 });
 await f.locator('[data-film="restart"]').click();
 await play.getByText('一時停止',{exact:true}).waitFor();
 await page.waitForTimeout(1800);await play.click();
 const paused=Number(await f.locator('input').inputValue());assert.ok(paused>1&&paused<5,paused);
 await page.waitForTimeout(300);assert.equal(Number(await f.locator('input').inputValue()),paused);
 console.log('Playback and pause checked');
 const audio=await f.locator('canvas').evaluate(()=>window.__movieAudio);assert.equal(audio.duration,48);assert.ok(audio.peak>0.02&&audio.peak<=1);assert.ok(audio.rms>0.005);
 await play.click();
 await f.locator('[data-film="sound"]').click();assert.equal(await f.locator('[data-film="sound"]').getAttribute('aria-pressed'),'true');
 await page.waitForTimeout(350);assert.equal(await play.innerText(),'一時停止');
 await f.locator('input').evaluate(el=>{el.value=47.3;el.dispatchEvent(new Event('input',{bubbles:true}));el.dispatchEvent(new Event('change',{bubbles:true}));});
 await play.getByText('もう一度再生',{exact:true}).waitFor();assert.equal(await f.locator('input').inputValue(),'48');
 assert.equal(await f.locator('.film-status').innerText(),'');assert.deepEqual(errors,[]);
 console.log('PASS: seven scene previews, mobile, playback/pause/seek/end, mute and synthesized non-clipping soundtrack.',audio);
}finally{await browser.close();}
