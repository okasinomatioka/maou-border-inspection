import test from 'node:test';
import assert from 'node:assert/strict';
import {newGame,act} from '../dist/engine.mjs';
import {queueOpeningMovie,shouldPlayOpeningMovie,beginOpeningMovie,rememberOpeningMovie,completeOpeningMovie} from '../dist/opening-movie.mjs';

test('only explicitly queued new missions play the opening; existing saves stay compatible',()=>{
 const s=newGame(308);assert.equal(shouldPlayOpeningMovie(s),false);assert.equal(beginOpeningMovie(s),false);
 assert.equal(queueOpeningMovie(s),true);assert.equal(shouldPlayOpeningMovie(s),true);
 for(const change of [s=>s.day=2,s=>s.phase='won',s=>s.phase='lost',s=>act(s,'admit')]){
  const copy=structuredClone(s);change(copy);assert.equal(shouldPlayOpeningMovie(copy),false);assert.equal(queueOpeningMovie(copy),false);
 }
});
test('resume, completion and skipping preserve the entire initial game state',()=>{
 const s=newGame(308),before=structuredClone(s);queueOpeningMovie(s);beginOpeningMovie(s);rememberOpeningMovie(s,7.5);
 const resumed=JSON.parse(JSON.stringify(s));assert.equal(beginOpeningMovie(resumed),true);assert.equal(resumed.openingMovie.position,7.5);
 completeOpeningMovie(resumed);assert.equal(shouldPlayOpeningMovie(resumed),false);assert.equal(rememberOpeningMovie(resumed,0),false);
 assert.equal(shouldPlayOpeningMovie(JSON.parse(JSON.stringify(resumed))),false);delete resumed.openingMovie;assert.deepEqual(resumed,before);
 const fresh=newGame(308);queueOpeningMovie(fresh);assert.equal(shouldPlayOpeningMovie(fresh),true);
});
test('saved positions stay within the opening duration',()=>{
 const s=newGame(308);queueOpeningMovie(s);s.openingMovie.position='bad';beginOpeningMovie(s);assert.equal(s.openingMovie.position,0);
 rememberOpeningMovie(s,-3);assert.equal(s.openingMovie.position,0);rememberOpeningMovie(s,999);assert.equal(s.openingMovie.position,20);
 assert.equal(rememberOpeningMovie(s,NaN),false);
});
