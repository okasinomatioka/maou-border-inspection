const root=document.getElementById('maou-ending-film');
const canvas=root.querySelector('canvas'),ctx=canvas.getContext('2d');
const playButton=root.querySelector('[data-film="play"]'),restartButton=root.querySelector('[data-film="restart"]');
const soundButton=root.querySelector('[data-film="sound"]'),seek=root.querySelector('input'),timeLabel=root.querySelector('output'),status=root.querySelector('[role="status"]');
const W=1280,H=720,DURATION=48;
const serif='"Noto Serif JP","Yu Mincho","Hiragino Mincho ProN",serif';
let position=0,playing=false,poster=true,muted=false,started=0,base=0,raf=0,ready=false,loading=false;
let lastSaved=null;
let audioContext=null,audioBuffer=null,audioSource=null,audioGain=null,audioPromise=null;
const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x));
const smooth=x=>{x=clamp(x);return x*x*(3-2*x);};
const blend=(a,b,t)=>a+(b-a)*t;
function path(d,fill,stroke,width=1){const p=new Path2D(d);if(fill){ctx.fillStyle=fill;ctx.fill(p);}if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=width;ctx.stroke(p);}}
function ellipse(x,y,rx,ry,fill){ctx.fillStyle=fill;ctx.beginPath();ctx.ellipse(x,y,rx,ry,0,0,Math.PI*2);ctx.fill();}
function line(x1,y1,x2,y2,color,width=1){ctx.beginPath();ctx.moveTo(x1,y1);ctx.lineTo(x2,y2);ctx.strokeStyle=color;ctx.lineWidth=width;ctx.stroke();}
function text(value,x,y,size=32,color='#ead7af',align='center',spacing=0){ctx.save();ctx.font=`400 ${size}px ${serif}`;ctx.fillStyle=color;ctx.textAlign=align;ctx.textBaseline='middle';if('letterSpacing' in ctx)ctx.letterSpacing=`${spacing}px`;ctx.fillText(value,x,y);ctx.restore();}
function glow(x,y,r,color){const g=ctx.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,color);g.addColorStop(1,'transparent');ctx.fillStyle=g;ctx.fillRect(x-r,y-r,r*2,r*2);}
function imageFromSvg(svg){return new Promise((resolve,reject)=>{const img=new Image();img.onload=()=>resolve(img);img.onerror=reject;img.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg.replace('<svg ','<svg xmlns="http://www.w3.org/2000/svg" '));});}
let castleImage,figures=[];

function dust(t,warm=false,count=45){ctx.save();for(let i=0;i<count;i++){const x=(i*173.79+Math.sin(t*.17+i)*25)%W;const y=(i*109.31-t*(7+i%9)+H*10)%H;const a=.08+.2*(.5+.5*Math.sin(t*.7+i));ellipse(x,y,i%4===0?2:1,i%4===0?2:1,warm?`rgba(245,204,128,${a})`:`rgba(188,197,221,${a})`);}ctx.restore();}
function fog(t,y=480,light=false){ctx.save();ctx.globalAlpha=.32;for(let i=0;i<5;i++){const x=(i*360+t*(6+i*2))%1900-260;const g=ctx.createRadialGradient(x,y+i*21,0,x,y+i*21,350);g.addColorStop(0,light?'#c1a77c55':'#8b94ad30');g.addColorStop(1,'transparent');ctx.fillStyle=g;ctx.fillRect(x-350,y-350+i*21,700,700);}ctx.restore();}
function rays(t,warm=true){ctx.save();ctx.globalCompositeOperation='screen';for(let i=0;i<5;i++){const alpha=.025+Math.sin(t*.25+i)*.009;path(`M${900+i*55} 0 L${250+i*135} 720 L${365+i*145} 720 Z`,warm?`rgba(245,199,128,${alpha})`:`rgba(133,158,204,${alpha})`);}ctx.restore();}
function castleScene(t,dawn=0,close=false){
 ctx.save();const zoom=(close?1.34:1.08)+t*.0017;ctx.translate(W/2,H*.49);ctx.scale(zoom,zoom);ctx.translate(-W/2,-H*.49);ctx.drawImage(castleImage,0,-37,W,800);ctx.restore();
 if(dawn){ctx.save();ctx.globalCompositeOperation='screen';glow(970,180,900,`rgba(238,161,93,${dawn*.3})`);glow(1060,140,370,`rgba(255,211,144,${dawn*.42})`);ctx.restore();rays(t);}
 fog(t,480,dawn>.5);dust(t,dawn>.5,35);
}
function gateScene(t){castleScene(t,1,true);ctx.save();path('M0 720V170L115 135 185 720Z','#0b1019');path('M1280 720V170L1165 135 1095 720Z','#0b1019');
 const people=[{i:0,x:290,y:351,h:325},{i:1,x:540,y:390,h:265},{i:2,x:797,y:355,h:320}];
 for(const p of people){const x=p.x+t*2.2,y=p.y+Math.sin(t*2+p.i)*2;ellipse(x+p.h*.41,y+p.h-7,p.h*.27,12,'#080a1266');ctx.drawImage(figures[p.i],x,y,p.h*300/360,p.h);}
 ctx.restore();glow(1110,255,400,'#f8bb5a25');dust(t,true,50);
}
function crown(x,y,size,color='#ddbc77'){ctx.save();ctx.translate(x,y);ctx.scale(size/100,size/100);path('M-43 -26 -23 -5 0 -42 23 -5 43 -26 34 27H-34Z',null,color,3);line(-33,38,33,38,color,3);ellipse(0,-42,4,4,color);ctx.restore();}
function deskScene(t){
 const g=ctx.createLinearGradient(0,0,W,H);g.addColorStop(0,'#161b25');g.addColorStop(1,'#352c2a');ctx.fillStyle=g;ctx.fillRect(0,0,W,H);
 ctx.save();ctx.translate(640,355);ctx.rotate(-.055+t*.0009);ctx.scale(1+t*.001,1+t*.001);
 for(let i=0;i<17;i++)line(-800,-360+i*51,800,-344+i*51,'#b18b6030',2);
 ctx.shadowBlur=35;ctx.shadowColor='#0009';path('M-370 -237 319 -227 340 276-352 284Z','#a49375');ctx.shadowBlur=0;
 path('M-359 -249 300 -244 318 257-355 262Z','#c7b48e');path('M-336 -225 279 -220 294 235-332 240Z',null,'#655b4555',2);
 text('黒曜城・入城審査記録',-19,-176,34,'#393632');line(-292,-131,236,-131,'#796b4d',2);
 for(let i=0;i<5;i++){text(['モグ・モグ','ベルベル','グリム','ティティ','ルーメン'][i],-272,-78+i*49,24,'#504b40','left');line(-116,-66+i*49,235,-66+i*49,'#6c614242');text('入城許可',179,-81+i*49,22,'#74504a');}
 ctx.save();ctx.translate(171,158);ctx.rotate(-.21);ctx.strokeStyle='#924536';ctx.lineWidth=5;ctx.beginPath();ctx.arc(0,0,74,0,Math.PI*2);ctx.stroke();ctx.lineWidth=1;ctx.beginPath();ctx.arc(0,0,65,0,Math.PI*2);ctx.stroke();crown(0,-15,58,'#924536');text('許 可',0,30,27,'#924536');ctx.restore();ctx.restore();
 // A burning candle and its reflection keep the desk alive.
 ctx.save();ellipse(1083,507,65,19,'#66513c');path('M1063 497V273H1101V497Z','#b5a88e');path('M1063 273Q1082 264 1101 273L1096 311 1088 286 1077 299Z','#d5c7a5');line(1082,271,1084,255,'#17151a',3);
 const flicker=1+Math.sin(t*9)*.05;glow(1084,236,140,'#e5a54535');ctx.translate(1084,251);ctx.scale(flicker,1);path('M0 4C-27-17-2-43 3-55 29-22 16 2 0 4Z','#e7a857');path('M0 3C-12-9-2-22 2-31 13-12 9 2 0 3Z','#fff0bb');ctx.restore();
 rays(t);dust(t,true,28);
}
function throneScene(t){
 const g=ctx.createRadialGradient(640,290,20,640,320,760);g.addColorStop(0,'#49404e');g.addColorStop(.5,'#232432');g.addColorStop(1,'#090d15');ctx.fillStyle=g;ctx.fillRect(0,0,W,H);
 ctx.save();ctx.translate(640,350);const z=1.015+t*.0017;ctx.scale(z,z);ctx.translate(-640,-350);
 // High windows, stone ribs, and a long carpet establish the throne room.
 for(const x of [153,1127]){path(`M${x-36} 380V190Q${x} 111 ${x+36} 190V380Z`,'#89929b35','#a9947144',3);line(x,159,x,380,'#18202b',5);}
 for(const x of [66,281,999,1214]){path(`M${x-28} 600V0H${x+28}V600Z`,'#151b27','#615b5b66',2);path(`M${x-45} 600H${x+45}V624H${x-45}Z`,'#252734');}
 path('M340 83Q640-170 940 83',null,'#9b866a45',9);path('M366 99Q640-118 914 99',null,'#9b866a22',2);
 path('M496 497H784L1064 720H216Z','#4a2637');path('M507 497 277 720 M773 497 1003 720',null,'#ae895d65',3);
 for(let i=0;i<4;i++)path(`M${400-i*25} ${469+i*31}H${880+i*25}V${493+i*31}H${400-i*25}Z`,i%2?'#242837':'#353442','#80715b44',1);
 glow(640,255,290,'#ac8a6330');ctx.strokeStyle='#c4a57755';ctx.lineWidth=1;ctx.beginPath();ctx.arc(640,250,179,0,Math.PI*2);ctx.stroke();ctx.beginPath();ctx.arc(640,250,193,0,Math.PI*2);ctx.stroke();
 for(let i=0;i<24;i++){const a=i*Math.PI/12;line(640+Math.cos(a)*185,250+Math.sin(a)*185,640+Math.cos(a)*193,250+Math.sin(a)*193,'#cbb07977',2);}
 path('M490 498 500 154 543 176 575 118 640 162 705 118 737 176 780 154 790 498Z','#272332','#b39a6d',3);
 path('M526 462V217Q640 93 754 217V462Z','#482b40','#c0a16b77',2);
 path('M496 370 453 345 453 485 496 509 M784 370 827 345 827 485 784 509','#292738','#b29a6d',3);
 // The king is kept as a deliberate silhouette for this first cinematic.
 path('M537 490 551 321Q575 286 610 282H670Q705 286 729 321L743 490Z','#161926','#b5a07855',2);
 path('M578 306 610 400 565 485 M702 306 670 400 715 485',null,'#725268',18);
 path('M610 276V300L640 328 670 300V276Z','#353445');
 path('M603 221Q640 190 677 221L670 269Q640 294 610 269Z','#272d3d','#a2978077',1);
 path('M609 224Q565 186 582 139 583 181 622 193 M671 224Q715 186 698 139 697 181 658 193','#5b4c5c','#b5a078',2);
 crown(640,193,66);line(613,241,628,244,'#e5ba79',3);line(652,244,667,241,'#e5ba79',3);glow(640,242,65,'#d2a26012');
 path('M613 306 640 340 667 306',null,'#d4b57c',3);ellipse(640,342,9,12,'#b89c65');ellipse(640,342,4,6,'#654b69');
 line(790,292,767,493,'#b19b70',5);glow(790,278,64,'#b7b0ee24');ellipse(790,278,14,20,'#8680ad');
 ctx.restore();rays(t,false);dust(t,true,45);fog(t,650);
}
function medalScene(t){deskScene(t*.3);ctx.fillStyle='#0a101acd';ctx.fillRect(0,0,W,H);ctx.save();ctx.translate(640,290);ctx.rotate(Math.sin(t*.16)*.018);const z=.94+t*.005;ctx.scale(z,z);
 path('M-83-260H-12L16-110-41-63-76-110Z','#5a3046','#ae8b64',2);path('M12-260H83L76-110 41-63-16-110Z','#633347','#ae8b64',2);
 glow(0,0,230,'#ddae5730');for(let i=0;i<32;i++){const a=i*Math.PI/16;ctx.save();ctx.rotate(a);path('M-9-104 0-148 9-104Z',i%2?'#c7a366':'#ddbb76','#f1d79c66',1);ctx.restore();}
 ellipse(0,0,107,107,'#a2844e');ellipse(0,0,97,97,'#232532');ellipse(0,0,88,88,'#a58a53');ellipse(0,0,85,85,'#34313a');
 crown(0,-11,100);text('守 門',0,56,23,'#e6ce99');ctx.restore();
 text('黒曜城・第一等守門勲章',640,482,27,'#d4bd8e', 'center',4);dust(t,true,60);
}
function vignette(){const g=ctx.createRadialGradient(640,320,200,640,340,780);g.addColorStop(0,'transparent');g.addColorStop(.7,'#05070c24');g.addColorStop(1,'#03060bcc');ctx.fillStyle=g;ctx.fillRect(0,0,W,H);}
function caption(t,start,end,lines,speaker=''){const alpha=Math.min(smooth((t-start)/.7),smooth((end-t)/.6));if(!alpha)return;ctx.save();ctx.globalAlpha=alpha;const gradient=ctx.createLinearGradient(0,470,0,720);gradient.addColorStop(0,'transparent');gradient.addColorStop(.6,'#070b1499');gradient.addColorStop(1,'#070b14f5');ctx.fillStyle=gradient;ctx.fillRect(0,470,W,250);const mobile=root.getBoundingClientRect().width<520,size=mobile?51:38;if(speaker)text(speaker,640,lines.length===2?529:555,mobile?35:24,'#d1ae73','center',5);lines.forEach((value,i)=>text(value,640,(lines.length===2?584:611)+i*(mobile?59:53),size,'#f0e7d3'));ctx.restore();}
const scenes=[
 {start:0,end:6,draw:t=>castleScene(t,0),captions:[{from:1,to:5.8,lines:['八度目の夜が、明けた。']}]},
 {start:6,end:13,draw:t=>gateScene(t),captions:[{from:6.8,to:12.7,lines:['門の向こうには、','いつもと同じ足音がある。']}]},
 {start:13,end:20,draw:t=>deskScene(t),captions:[{from:13.7,to:19.7,lines:['あなたが通したのは、','この城の明日をつくる者たち。']}]},
 {start:20,end:32,draw:t=>throneScene(t),captions:[{from:20.8,to:25.9,lines:['「よくぞ、余の城を守り抜いた。」'],speaker:'魔王様'},{from:26.3,to:31.8,lines:['「迎えるべき者を、','お前は見失わなかった。」'],speaker:'魔王様'}]},
 {start:32,end:39,draw:t=>medalScene(t),captions:[{from:33,to:38.5,lines:['机の上に、金の勲章と','新しい通達が置かれていた。']}]},
 {start:39,end:44,draw:t=>castleScene(t,1.5),captions:[{from:39.3,to:43.8,lines:['これからも、','よく見て、よく聞くこと。']}]},
 {start:44,end:48,draw:t=>castleScene(t,1.5),captions:[]}
];
function endingTitle(alpha=1){const narrow=root.getBoundingClientRect().width<520;ctx.save();ctx.globalAlpha=alpha;ctx.fillStyle='#09101b77';ctx.fillRect(0,0,W,H);crown(640,205,90);line(428,287,852,287,'#b69a6655');text('暁の門番',640,360,88,'#efdaad','center',11);text('その門は、誰かの帰る場所になった。',640,443,narrow?43:31,'#e1d3b8');line(428,499,852,499,'#b69a6655');text('魔王城にも入国審査があるってこと！？',640,552,25,'#baad93');ctx.restore();}
function draw(t){
 ctx.setTransform(1,0,0,1,0,0);ctx.globalAlpha=1;ctx.fillStyle='#080b12';ctx.fillRect(0,0,W,H);
 const scene=scenes.find(s=>t>=s.start&&t<s.end)||scenes.at(-1);scene.draw(t-scene.start);vignette();
 ctx.fillStyle='#070a12';ctx.fillRect(0,0,W,38);ctx.fillRect(0,682,W,38);
 if(t<6){ctx.save();ctx.globalAlpha=smooth((t-.3)/1.3);text('第 九 日 の 朝',640,185,26,'#bcb5a9','center',7);ctx.restore();}
 for(const c of scene.captions)caption(t,c.from,c.to,c.lines,c.speaker);
 if(t>=44)endingTitle(smooth((t-44)/1.2));
 // Brief dips to black provide clean cuts while the music continues.
 let fade=t<1.2?1-smooth(t/1.2):0;
 for(const cut of [6,13,20,32,39,44])fade=Math.max(fade,1-clamp(Math.abs(t-cut)/.65));
 if(fade>0){ctx.fillStyle=`rgba(4,7,12,${fade})`;ctx.fillRect(0,0,W,H);}
 if(poster){castleScene(3,1.3);vignette();endingTitle();text('ENDING FILM · PREVIEW',640,105,21,'#c6b99b','center',5);}
}
function remember(){lastSaved={position,muted};try{window.openai?.setWidgetState?.({modelContent:{preview:'暁の門番',duration:48},privateContent:{position,muted}})?.catch(()=>{});}catch{}}
function update(){seek.value=position;timeLabel.textContent=`0:${String(Math.floor(position)).padStart(2,'0')} / 0:48`;playButton.textContent=playing?'一時停止':position>=DURATION?'もう一度再生':'▶ 再生';soundButton.textContent=muted?'BGM オフ':'BGM オン';soundButton.setAttribute('aria-pressed',String(muted));}
function stopAudio(){if(audioSource){try{audioSource.stop();}catch{}audioSource=null;}}
async function prepareAudio(){
 if(audioBuffer)return;
 if(audioPromise)return audioPromise;
 audioPromise=(async()=>{
  const Audio=window.AudioContext||window.webkitAudioContext;
  if(!Audio||!window.OfflineAudioContext)throw Error('audio unsupported');
  if(!audioContext){audioContext=new Audio();audioGain=audioContext.createGain();audioGain.gain.value=muted?0:.7;audioGain.connect(audioContext.destination);}
  await audioContext.resume();
  const offline=new OfflineAudioContext(2,DURATION*44100,44100),master=offline.createGain(),compressor=offline.createDynamicsCompressor();
  master.gain.setValueAtTime(0,0);master.gain.linearRampToValueAtTime(.65,3);master.gain.setValueAtTime(.65,44);master.gain.linearRampToValueAtTime(0,48);
  compressor.threshold.value=-14;compressor.ratio.value=4;master.connect(compressor);compressor.connect(offline.destination);
  const delay=offline.createDelay(1),echo=offline.createGain();delay.delayTime.value=.3;echo.gain.value=.17;delay.connect(echo);echo.connect(master);
  const voices=offline.createGain();voices.connect(master);voices.connect(delay);const noise=makeNoise(offline);
  for(const note of buildScore('title').events)scheduleVoice(offline,voices,{...note,duration:note.duration*.87},1+note.time*.87,noise);
  audioBuffer=await offline.startRendering();status.textContent='';
 })().catch(error=>{audioPromise=null;status.textContent='BGMを再生できませんでした。映像はそのまま再生できます。';throw error;});
 return audioPromise;
}
function startAudio(){stopAudio();if(!audioBuffer||!audioContext||position>=DURATION)return;audioSource=audioContext.createBufferSource();audioSource.buffer=audioBuffer;audioSource.connect(audioGain);audioSource.start(0,position);}
function tick(now){if(!playing)return;position=Math.min(DURATION,base+(now-started)/1000);draw(position);update();if(position>=DURATION){playing=false;stopAudio();update();remember();return;}raf=requestAnimationFrame(tick);}
async function play(){if(!ready||loading)return;if(playing){pause();return;}loading=true;playButton.disabled=true;restartButton.disabled=true;playButton.textContent='BGMを準備中…';try{await prepareAudio();await audioContext?.resume();}catch{}loading=false;playButton.disabled=false;restartButton.disabled=false;if(position>=DURATION)position=0;poster=false;playing=true;base=position;started=performance.now();startAudio();update();raf=requestAnimationFrame(tick);}
function pause(persist=true){if(playing)position=Math.min(DURATION,base+(performance.now()-started)/1000);playing=false;cancelAnimationFrame(raf);stopAudio();draw(position);update();if(persist)remember();}
playButton.addEventListener('click',play);
restartButton.addEventListener('click',()=>{pause();position=0;poster=false;play();});
soundButton.addEventListener('click',()=>{muted=!muted;if(audioGain)audioGain.gain.setTargetAtTime(muted?0:.7,audioContext.currentTime,.035);update();remember();});
seek.addEventListener('input',()=>{position=Number(seek.value);poster=false;base=position;started=performance.now();if(playing)startAudio();draw(position);update();});
seek.addEventListener('change',remember);
document.addEventListener('visibilitychange',()=>{if(document.hidden&&playing)pause();});
function restore(value){if(!value)return;pause(false);position=clamp(Number(value.position)||0,0,DURATION);muted=!!value.muted;poster=position===0;if(audioGain)audioGain.gain.value=muted?0:.7;draw(position);update();}
window.addEventListener('openai:set_globals',event=>{const value=event.detail?.globals?.widgetState?.privateContent;if(lastSaved&&value?.position===lastSaved.position&&value?.muted===lastSaved.muted)return;if(ready)restore(value);});
new ResizeObserver(()=>{if(ready&&!playing)draw(position);}).observe(root);
Promise.all([imageFromSvg(castle()),...['モグ・モグ','ベルベル','ティティ'].map((name,i)=>imageFromSvg(portrait({id:200+i,look:[0,2,4][i],name})))])
 .then(([castleArt,...portraits])=>{castleImage=castleArt;figures=portraits;ready=true;playButton.disabled=false;restore(window.openai?.widgetState?.privateContent);draw(position);update();})
 .catch(()=>{status.textContent='映像の準備に失敗しました。プレビューを開き直してください。';});
