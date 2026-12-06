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

export function mountClearMovie({container,state,settings,onSave,onFinish,onExit}){
 if(!beginClearMovie(state))return null;
 onSave();
 container.innerHTML=`<main class="clear-movie-screen"><section class="clear-movie-frame"><p class="small-label">EIGHT NIGHTS · MISSION COMPLETE</p><h1>八日間、魔王様を守り抜いた。</h1><p class="clear-movie-lead">あなたが開いた門の、その先へ。</p><video class="clear-movie-video" controls playsinline preload="auto" poster="./ending-preview/poster.png" aria-label="クリア記念エンディングムービー"><source src="./ending-preview/ending.mp4" type="video/mp4"><source src="./ending-preview/ending.webm" type="video/webm"></video><p class="clear-movie-status" role="status" aria-live="polite"></p><div class="clear-movie-controls"><button class="btn primary" data-movie="play">▶ ムービーを再生</button><button class="btn ghost" data-movie="skip">スキップして結果へ</button><button class="btn ghost" data-movie="title">保存してタイトルへ</button></div><p class="clear-movie-note">再生が終わるとクリア結果へ進みます。</p></section></main>`;
 const video=container.querySelector('video'),play=container.querySelector('[data-movie="play"]'),status=container.querySelector('.clear-movie-status');
 let disposed=false,finishing=false,restored=false,lastSaved=-1;
 const resumeAt=state.clearMovie.position;
 video.volume=Math.max(0,Math.min(1,settings?.bgm??.35));video.muted=!!settings?.muted||video.volume===0;
 function persist(force=false){if(disposed||finishing||!restored)return;if(force||Math.floor(video.currentTime)!==lastSaved){lastSaved=Math.floor(video.currentTime);if(rememberClearMovie(state,video.currentTime))onSave();}}
 function finish(){if(disposed||finishing||!completeClearMovie(state))return;finishing=true;video.pause();onSave();onFinish();}
 async function attemptPlay(){
  if(disposed||finishing)return;
  status.textContent='';
  try{await video.play();}catch{if(!disposed&&!finishing)status.textContent='「ムービーを再生」を押すと始まります。再生できない場合も、スキップして結果へ進めます。';}
 }
 video.addEventListener('loadedmetadata',()=>{if(disposed)return;const duration=Number.isFinite(video.duration)?video.duration:48;video.currentTime=Math.min(resumeAt,Math.max(0,duration-.2));restored=true;});
 video.addEventListener('timeupdate',()=>persist());
 video.addEventListener('play',()=>{play.textContent='一時停止';});
 video.addEventListener('pause',()=>{play.textContent='▶ ムービーを再生';persist(true);});
 video.addEventListener('ended',finish);
 video.addEventListener('error',()=>{status.textContent='動画を読み込めませんでした。再生を試すか、スキップしてクリア結果へ進めます。';});
 // A video with only <source> children may report unsupported media on the sources.
 let failedSources=0;for(const source of video.querySelectorAll('source'))source.addEventListener('error',()=>{if(++failedSources===2&&!disposed)status.textContent='この環境では動画を再生できません。スキップしてクリア結果へ進めます。';});
 play.addEventListener('click',()=>{if(video.paused)attemptPlay();else video.pause();});
 container.querySelector('[data-movie="skip"]').addEventListener('click',finish);
 container.querySelector('[data-movie="title"]').addEventListener('click',()=>{persist(true);onExit();});
 if(!document.hidden)attemptPlay();
 return {video,owner:state,pause(){if(!disposed){video.pause();persist(true);}},destroy(){
  if(disposed)return;persist(true);disposed=true;video.pause();video.removeAttribute('src');for(const source of video.querySelectorAll('source'))source.remove();video.load();
 }};
}
