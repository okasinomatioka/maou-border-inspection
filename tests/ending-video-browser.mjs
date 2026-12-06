import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {startStaticServer} from './static-server.mjs';
const server=process.env.VIDEO_PREVIEW_URL?null:await startStaticServer(),previewURL=process.env.VIDEO_PREVIEW_URL||server.url+'ending-preview/';
const browser=await chromium.launch({headless:true});
const page=await browser.newPage({viewport:{width:1280,height:900}}),errors=[];
page.on('pageerror',e=>errors.push(e.message));
try{
 const response=await page.goto(previewURL);
 assert.equal(response.status(),200);
 await page.waitForFunction(()=>document.querySelector('video').readyState>=1);
 const metadata=await page.locator('video').evaluate(v=>({width:v.videoWidth,height:v.videoHeight,duration:v.duration,error:v.error?.message||null,source:v.currentSrc}));
 assert.equal(metadata.width,1280);assert.equal(metadata.height,720);assert.ok(metadata.duration>47&&metadata.duration<50);assert.equal(metadata.error,null);
 await page.getByRole('button',{name:'▶ ムービーを再生',exact:true}).click();
 await page.waitForFunction(()=>document.querySelector('video').currentTime>1);
 assert.equal(await page.locator('video').evaluate(v=>v.paused),false);
 await page.getByRole('button',{name:'一時停止',exact:true}).click();assert.equal(await page.locator('video').evaluate(v=>v.paused),true);
 await page.locator('video').evaluate(v=>{v.currentTime=23;});
 await page.waitForFunction(()=>{const v=document.querySelector('video');return !v.seeking&&Math.abs(v.currentTime-23)<1;});
 await page.screenshot({path:'/tmp/maou-video-player.png',fullPage:true});
 await page.setViewportSize({width:390,height:844});assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
 await page.screenshot({path:'/tmp/maou-video-player-mobile.png',fullPage:true});
 const videoUrl=await page.getByRole('link',{name:'動画を直接開く',exact:true}).last().getAttribute('href');assert.equal(videoUrl,'./ending.mp4');
 await page.locator('video').evaluate(v=>{v.currentTime=v.duration-.5;});
 await page.getByRole('button',{name:'▶ ムービーを再生',exact:true}).click();await page.waitForFunction(()=>document.querySelector('video').ended);
 assert.equal(await page.locator('#play').innerText(),'▶ もう一度再生');assert.equal(await page.locator('#status').innerText(),'');assert.deepEqual(errors,[]);
 console.log('PASS: native video metadata, playback, pause, seek, ending, direct video link and mobile layout.',metadata);
}finally{await browser.close();server?.close();}
