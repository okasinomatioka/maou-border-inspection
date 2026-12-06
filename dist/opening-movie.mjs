import {mountMovie} from './movie-player.mjs';

function atStart(s){return s?.phase==='day'&&s.day===1&&s.processed===0&&s.history?.length===0;}
export function queueOpeningMovie(s){if(!atStart(s))return false;s.openingMovie={completed:false,position:0};return true;}
export function shouldPlayOpeningMovie(s){return atStart(s)&&s.openingMovie?.completed===false;}
export function beginOpeningMovie(s){
 if(!shouldPlayOpeningMovie(s))return false;
 s.openingMovie.position=Number.isFinite(s.openingMovie.position)?Math.max(0,Math.min(20,s.openingMovie.position)):0;return true;
}
export function rememberOpeningMovie(s,position){
 if(!shouldPlayOpeningMovie(s)||!Number.isFinite(position))return false;
 s.openingMovie.position=Math.max(0,Math.min(20,position));return true;
}
export function completeOpeningMovie(s){
 if(!shouldPlayOpeningMovie(s))return false;
 s.openingMovie={completed:true,position:20};return true;
}
export function mountOpeningMovie(options){
 return mountMovie({...options,presentation:{label:'OBSIDIAN KINGDOM · PROLOGUE',title:'門番、着任。',lead:'そのハンコが、魔王の運命を変える。',directory:'./opening-movie',file:'opening',accessible:'オープニングムービー 門番、着任。',skip:'スキップして第1日へ',note:'再生が終わると、第1日の任務が始まります。',duration:20},progress:{begin:beginOpeningMovie,position:s=>s.openingMovie.position,remember:rememberOpeningMovie,complete:completeOpeningMovie}});
}
