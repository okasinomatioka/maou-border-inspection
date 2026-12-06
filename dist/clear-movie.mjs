import {mountMovie} from './movie-player.mjs';
import {DAYS} from './engine.mjs';

export function clearMovieUnlocked(s){
 return s?.phase==='won'&&s.day===DAYS&&s.troops>0&&s.night?.day===DAYS&&s.night.fallen===false;
}
export function shouldPlayClearMovie(s){return clearMovieUnlocked(s)&&s.clearMovie?.completed!==true;}
export function beginClearMovie(s){
 if(!shouldPlayClearMovie(s))return false;
 s.clearMovie={completed:false,position:Number.isFinite(s.clearMovie?.position)?Math.max(0,Math.min(48,s.clearMovie.position)):0};
 return true;
}
export function rememberClearMovie(s,position){
 if(!shouldPlayClearMovie(s)||!Number.isFinite(position))return false;
 s.clearMovie={completed:false,position:Math.max(0,Math.min(48,position))};return true;
}
export function completeClearMovie(s){
 if(!shouldPlayClearMovie(s))return false;
 s.clearMovie={completed:true,position:48};return true;
}

export function mountClearMovie(options){
 return mountMovie({...options,presentation:{label:'EIGHT NIGHTS · MISSION COMPLETE',title:'八日間、魔王様を守り抜いた。',lead:'あなたが開いた門の、その先へ。',directory:'./ending-preview',file:'ending',accessible:'クリア記念エンディングムービー',skip:'スキップして結果へ',note:'再生が終わるとクリア結果へ進みます。',duration:48},progress:{begin:beginClearMovie,position:s=>s.clearMovie.position,remember:rememberClearMovie,complete:completeClearMovie}});
}
