import test from 'node:test';
import assert from 'node:assert/strict';
import {newGame,current,act,endNight,nextDay} from '../dist/engine.mjs';
import {getEnding} from '../dist/endings.mjs';
import {clearMovieUnlocked,shouldPlayClearMovie,beginClearMovie,rememberClearMovie,completeClearMovie} from '../dist/clear-movie.mjs';

function victory(){const s=newGame(308);for(let day=1;day<=8;day++){while(s.queue.length)act(s,current(s).hero?'deny':'admit');endNight(s);if(day<8)nextDay(s);}return s;}
test('movie unlocks only after surviving the final night',()=>{
 const s=newGame(308);
 for(let day=1;day<=8;day++){
  assert.equal(shouldPlayClearMovie(s),false);
  while(s.queue.length)act(s,current(s).hero?'deny':'admit');
  assert.equal(shouldPlayClearMovie(s),false);endNight(s);
  assert.equal(shouldPlayClearMovie(s),day===8);if(day<8)nextDay(s);
 }
});
test('all successful endings unlock the same requested movie',()=>{
 const base=victory();
 for(const [id,change] of [['dawn',()=>{}],['tomorrow',s=>s.troops=60],['scarred',s=>s.troops=30],['iron',s=>s.history.push({action:'殺害',hero:false})]]){
  const s=structuredClone(base);change(s);assert.equal(getEnding(s).id,id);assert.equal(beginClearMovie(s),true);
 }
});
test('defeat on any day, including day eight, never unlocks a movie',()=>{
 for(let day=1;day<=8;day++)for(const troops of [0,50]){
  const s=victory();s.phase='lost';s.day=day;s.troops=troops;s.night.day=day;s.night.fallen=true;
  const before=structuredClone(s);assert.equal(beginClearMovie(s),false);assert.equal(completeClearMovie(s),false);assert.deepEqual(s,before);
 }
});
test('inconsistent completion records cannot trigger playback',()=>{
 const s=victory();
 for(const change of [s=>s.day=7,s=>s.night.day=7,s=>s.night.fallen=true,s=>s.troops=0,s=>delete s.night]){
  const copy=structuredClone(s);change(copy);assert.equal(clearMovieUnlocked(copy),false);
 }
});
test('legacy wins play once; progress and completion survive reload without changing results',()=>{
 const s=victory(),before=structuredClone(s);assert.equal(beginClearMovie(s),true);rememberClearMovie(s,23.5);
 const restored=JSON.parse(JSON.stringify(s));beginClearMovie(restored);assert.equal(restored.clearMovie.position,23.5);
 assert.equal(completeClearMovie(restored),true);assert.equal(shouldPlayClearMovie(restored),false);assert.equal(beginClearMovie(restored),false);assert.equal(rememberClearMovie(restored,0),false);
 assert.equal(shouldPlayClearMovie(JSON.parse(JSON.stringify(restored))),false);delete restored.clearMovie;assert.deepEqual(restored,before);
});
test('invalid saved positions are bounded and a new run is independent',()=>{
 const s=victory();s.clearMovie={position:'oops'};beginClearMovie(s);assert.equal(s.clearMovie.position,0);
 rememberClearMovie(s,-2);assert.equal(s.clearMovie.position,0);rememberClearMovie(s,999);assert.equal(s.clearMovie.position,48);assert.equal(rememberClearMovie(s,NaN),false);
 assert.equal(newGame(308).clearMovie,undefined);assert.equal(shouldPlayClearMovie(newGame(308)),false);
});
