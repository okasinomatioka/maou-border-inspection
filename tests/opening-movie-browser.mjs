import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {startStaticServer} from './static-server.mjs';
const server=process.env.GAME_TEST_URL?null:await startStaticServer(),url=process.env.GAME_TEST_URL||server.url;
const browser=await chromium.launch({headless:true});
const page=await browser.newPage({viewport:{width:1280,height:900}}),errors=[];
page.on('pageerror',e=>errors.push(e.message));
const saved=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('maou-border-v1')));
const audio=()=>page.evaluate(async()=>(await import('./music.mjs')).gameAudio.status());
try{
 await page.goto(url);await page.locator('[data-action="new"]').click();
 await page.waitForFunction(()=>document.querySelector('video')?.currentTime>.2);
 assert.equal(await page.locator('h1').textContent(),'門番、着任。');
 assert.equal(await page.locator('#modal').evaluate(m=>m.open),false);
 const initial=await saved();assert.equal(initial.day,1);assert.equal(initial.processed,0);
 assert.equal((await audio()).hidden,true);assert.equal((await audio()).groups,0);
 await page.keyboard.press('1');assert.deepEqual((await saved()).queue,initial.queue,'Inspection hotkeys cannot act behind the movie');
 await page.locator('video').evaluate(v=>{v.pause();v.currentTime=7;});
 await page.waitForFunction(()=>JSON.parse(localStorage.getItem('maou-border-v1')).openingMovie.position>=6);
 await page.locator('[data-movie="title"]').click();assert.equal((await audio()).hidden,false);
 await page.locator('[data-action="continue"]').click();await page.waitForFunction(()=>document.querySelector('video')?.currentTime>=6);
 await page.reload();await page.locator('[data-action="continue"]').click();await page.waitForFunction(()=>document.querySelector('video')?.currentTime>=6);
 await page.setViewportSize({width:390,height:844});assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
 await page.screenshot({path:'/tmp/maou-opening-mobile.png',fullPage:true});
 await page.locator('[data-movie="skip"]').click();assert.equal((await saved()).openingMovie.completed,true);
 assert.equal(await page.locator('#modal').evaluate(m=>m.open),true);assert.equal((await audio()).hidden,false);
 await page.locator('[data-action="close"]').last().click();assert.equal(await page.locator('.visitor-area').count(),1);
 const after=await saved();delete initial.openingMovie;delete after.openingMovie;assert.deepEqual(after,initial);
 await page.locator('[data-action="title"]').click();await page.locator('[data-action="continue"]').click();assert.equal(await page.locator('video').count(),0);
 await page.locator('[data-action="title"]').click();await page.locator('[data-action="new"]').click();await page.locator('[data-action="restart"]').click();
 await page.waitForFunction(()=>document.querySelector('video')?.readyState>=1);
 await page.locator('video').evaluate(async v=>{v.currentTime=v.duration-.3;await v.play();});
 await page.locator('#modal[open]').waitFor();assert.equal((await saved()).openingMovie.completed,true);
 // Broken media never prevents starting the first day.
 await page.locator('[data-action="close"]').last().click();await page.locator('[data-action="title"]').click();
 await page.route('**/opening-movie/*',r=>r.abort());await page.locator('[data-action="new"]').click();await page.locator('[data-action="restart"]').click();
 await page.locator('[data-movie="skip"]').click();assert.equal(await page.locator('#modal').evaluate(m=>m.open),true);await page.unroute('**/opening-movie/*');
 // Standalone preview is playable without replacing a saved mission.
 const mission=await saved();await page.goto(new URL('opening-movie/',url).href);await page.locator('#play').click();await page.waitForFunction(()=>document.querySelector('video')?.currentTime>.2);
 const duration=await page.locator('video').evaluate(v=>v.duration);assert.ok(duration>=19&&duration<22);
 assert.deepEqual(await saved(),mission);assert.deepEqual(errors,[]);
 console.log('PASS: 20-second opening, new/restarted runs, BGM isolation, hotkey isolation, resume, skip, natural completion, first-day briefing, no repeat, failed media, mobile and standalone playback.');
}finally{await browser.close();server?.close();}
