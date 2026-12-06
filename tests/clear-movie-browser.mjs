import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {newGame,current,act,endNight,nextDay,makeDay} from '../dist/engine.mjs';
import {startStaticServer} from './static-server.mjs';
const server=process.env.GAME_TEST_URL?null:await startStaticServer(),url=process.env.GAME_TEST_URL||server.url;
const browser=await chromium.launch({headless:true});
const page=await browser.newPage({viewport:{width:1280,height:900}}),errors=[],movieRequests=[];
page.on('pageerror',e=>errors.push(e.message));page.on('request',r=>{if(r.url().includes('/ending-preview/'))movieRequests.push(r.url());});
function finalDay(){const s=newGame(308);for(let day=1;day<=8;day++){while(s.queue.length)act(s,current(s).hero?'deny':'admit');if(day<8){endNight(s);nextDay(s);}}return s;}
async function load(s,target=page){await target.goto(url);await target.evaluate(s=>localStorage.setItem('maou-border-v1',JSON.stringify(s)),s);await target.reload();await target.locator('[data-action="continue"]').click();}
const saved=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('maou-border-v1')));
const audio=()=>page.evaluate(async()=>(await import('./music.mjs')).gameAudio.status());
async function night(){await page.locator('[data-action="night"]').first().click();await page.locator('[data-action="end-night"]').click();}
try{
 await load(newGame(308));assert.equal(await page.locator('video').count(),0);
 const seventh=newGame(308);seventh.day=7;makeDay(seventh);seventh.queue=[];await load(seventh);await night();assert.equal(await page.locator('.report').count(),1);assert.equal(await page.locator('video').count(),0);
 for(const day of [1,8]){const loss=newGame(308);loss.day=day;makeDay(loss);loss.queue=[];loss.troops=0;await load(loss);await night();assert.equal((await saved()).phase,'lost');assert.equal(await page.locator('video').count(),0);}
 assert.deepEqual(movieRequests,[],'No movie assets are requested during incomplete or failed runs');

 await page.evaluate(()=>localStorage.setItem('maou-audio-v1',JSON.stringify({bgm:.25,effects:.4,muted:true})));
 await load(finalDay());await night();assert.equal(await page.locator('.clear-movie-video').count(),1);
 assert.equal((await saved()).phase,'won');assert.equal((await saved()).day,8);
 await page.waitForFunction(()=>document.querySelector('video')?.currentTime>.2);
 assert.equal((await audio()).hidden,true);assert.equal((await audio()).groups,0);
 assert.equal(await page.locator('video').evaluate(v=>v.muted),true);assert.equal(await page.locator('video').evaluate(v=>v.volume),.25);
 await page.evaluate(()=>window.dispatchEvent(new Event('pageshow')));assert.equal((await audio()).hidden,true);
 await page.locator('video').evaluate(v=>{v.pause();v.currentTime=12;});
 await page.waitForFunction(()=>JSON.parse(localStorage.getItem('maou-border-v1')).clearMovie.position>=11);
 const battle=await saved();
 await page.locator('[data-movie="title"]').click();assert.equal(await page.locator('video').count(),0);assert.equal((await audio()).hidden,false);
 await page.locator('[data-action="continue"]').click();await page.waitForFunction(()=>document.querySelector('video')?.currentTime>=11);
 await page.reload();await page.locator('[data-action="continue"]').click();await page.waitForFunction(()=>document.querySelector('video')?.currentTime>=11);
 await page.setViewportSize({width:390,height:844});assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);await page.screenshot({path:'/tmp/maou-clear-movie-mobile.png',fullPage:true});
 await page.locator('[data-movie="skip"]').click();assert.equal(await page.locator('.report').count(),1);assert.equal((await saved()).clearMovie.completed,true);
 const after=await saved();delete after.clearMovie;delete battle.clearMovie;assert.deepEqual(after,battle);
 await page.locator('[data-action="title"]').click();await page.locator('[data-action="continue"]').click();assert.equal(await page.locator('video').count(),0);

 // Let a real native ended event complete an old, unwatched win.
 const won=finalDay();endNight(won);await load(won);await page.waitForFunction(()=>document.querySelector('video')?.readyState>=1);
 await page.locator('video').evaluate(async v=>{v.currentTime=v.duration-.3;await v.play();});
 await page.locator('.report').waitFor();assert.equal((await saved()).clearMovie.completed,true);

 // Autoplay refusal leaves an explicit play button, then ordinary playback works.
 const blocked=await browser.newPage();blocked.on('pageerror',e=>errors.push(e.message));
 await blocked.addInitScript(()=>{const original=HTMLMediaElement.prototype.play;let first=true;HTMLMediaElement.prototype.play=function(){if(first){first=false;return Promise.reject(new DOMException('Autoplay blocked','NotAllowedError'));}return original.call(this);};});
 await load(won,blocked);await blocked.getByText('「ムービーを再生」を押すと始まります。',{exact:false}).waitFor();await blocked.locator('[data-movie="play"]').click();await blocked.waitForFunction(()=>document.querySelector('video').currentTime>.2);await blocked.locator('[data-movie="skip"]').click();assert.equal(await blocked.locator('.report').count(),1);await blocked.close();

 // Loading errors cannot trap a cleared game behind an unplayable video.
 await page.route('**/ending-preview/**',route=>route.abort());await load(won);
 await page.locator('[data-movie="skip"]').click();assert.equal(await page.locator('.report').count(),1);assert.equal((await saved()).clearMovie.completed,true);
 assert.deepEqual(errors,[]);
 console.log('PASS: final-night-only automatic movie, early/final losses excluded, BGM isolation, mute/volume, saved resume, skip, natural completion, no repeat, autoplay refusal, failed media and mobile.');
}finally{await browser.close();server?.close();}
