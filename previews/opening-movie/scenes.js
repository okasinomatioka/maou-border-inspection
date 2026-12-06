function appointmentScene(t){
 const g=ctx.createLinearGradient(0,0,W,H);g.addColorStop(0,'#111725');g.addColorStop(1,'#30252e');ctx.fillStyle=g;ctx.fillRect(0,0,W,H);
 for(let i=0;i<17;i++)line(0,80+i*42,1280,94+i*42,'#af8d5020',2);
 ctx.save();ctx.translate(640,328);ctx.rotate(-.045+t*.004);const zoom=1+t*.006;ctx.scale(zoom,zoom);
 ctx.shadowBlur=40;ctx.shadowColor='#0009';path('M-390-235H365L387 213-373 228Z','#c9b58c');ctx.shadowBlur=0;
 path('M-366-211H343L364 192-350 206Z',null,'#7c674b77',2);
 crown(-272,-140,54,'#74603e');text('黒曜城・王命',-192,-143,26,'#64533d','left');line(-326,-102,319,-102,'#856e4955');
 text('任 命 状',0,-48,55,'#3d3534');
 text('任務　城門の入国審査',-270,26,31,'#484039','left');
 text('期間　八日間',-270,82,31,'#484039','left');
 text('守るべき者　魔王様',-270,138,31,'#484039','left');
 ctx.save();ctx.translate(244,110);ctx.rotate(.14);const stampAlpha=smooth((t-.25)/.5);ctx.globalAlpha=stampAlpha;
 ellipse(0,0,65,65,'#713e45');ellipse(0,0,55,55,'#914e4f');crown(0,0,63,'#dcac78');ctx.restore();ctx.restore();
 glow(1100,255,310,'#ce88422b');rays(t);dust(t,true,28);
}
function openingGate(t){
 castleScene(t,.25,true);
 const opening=smooth(t/2.5),slide=opening*210;
 ctx.save();ctx.fillStyle='#090f1be8';ctx.fillRect(-slide,0,640,H);ctx.fillRect(640+slide,0,640,H);
 for(let i=0;i<6;i++){const x=50+i*98;line(x-slide,0,x-slide,H,'#63564977',7);line(640+x+slide,0,640+x+slide,H,'#63564977',7);}
 line(640-slide,0,640-slide,H,'#b2966599',4);line(640+slide,0,640+slide,H,'#b2966599',4);
 ctx.restore();
 for(let i=0;i<3;i++){const h=240+i%2*35,x=380+i*190,y=330+Math.sin(t*1.7+i)*3;ctx.save();ctx.globalAlpha=smooth(t/1.5);ctx.drawImage(figures[i],x,y,h*300/360,h);ctx.restore();}
 dust(t,true,35);glow(640,450,260,'#d8ab5022');
}
function openingTitle(alpha=1){ctx.save();ctx.globalAlpha=alpha;ctx.fillStyle='#0b101ccb';ctx.fillRect(0,0,W,H);glow(640,290,360,'#d7ac4b12');crown(640,119,65);line(383,191,897,191,'#bda16c77');text('魔王城にも',640,265,62,'#e3c98f','center',9);text('入国審査が',640,363,96,'#f1dfb6','center',9);text('あるってこと！？',640,466,67,'#e3c98f','center',5);line(383,543,897,543,'#bda16c77');text('第 一 日 、 開 門 。',640,605,37,'#d5c2a0','center',5);ctx.restore();}
function draw(t){
 ctx.setTransform(1,0,0,1,0,0);ctx.globalAlpha=1;ctx.fillStyle='#080b12';ctx.fillRect(0,0,W,H);
 if(t<4.5){castleScene(t,0);caption(t,.6,4.3,['勇者は、魔物の顔でやってくる。']);}
 else if(t<10.5){appointmentScene(t-4.5);caption(t,5,10.2,['あなたの任務は、八日間。','魔王様を守ること。']);}
 else if(t<15.5){openingGate(t-10.5);caption(t,11,15.3,['通すか、拒むか。','その判断が、城の運命を変える。']);}
 else{castleScene(t,.15);openingTitle(smooth((t-15.5)/.9));dust(t,true,30);}
 vignette();ctx.fillStyle='#070a12';ctx.fillRect(0,0,W,30);ctx.fillRect(0,690,W,30);
 let fade=t<.7?1-smooth(t/.7):0;for(const cut of [4.5,10.5,15.5])fade=Math.max(fade,1-clamp(Math.abs(t-cut)/.42));
 if(fade>0){ctx.fillStyle=`rgba(4,7,12,${fade})`;ctx.fillRect(0,0,W,H);}
 if(poster){castleScene(3,0);openingTitle();vignette();}
}
async function prepareAudio(){
 if(audioBuffer)return;if(audioPromise)return audioPromise;
 audioPromise=(async()=>{
  const Audio=window.AudioContext||window.webkitAudioContext;if(!Audio||!window.OfflineAudioContext)throw Error('audio unsupported');
  if(!audioContext){audioContext=new Audio();audioGain=audioContext.createGain();audioGain.gain.value=muted?0:.7;audioGain.connect(audioContext.destination);}
  await audioContext.resume();
  const offline=new OfflineAudioContext(2,DURATION*44100,44100),master=offline.createGain(),compressor=offline.createDynamicsCompressor();
  master.gain.setValueAtTime(0,0);master.gain.linearRampToValueAtTime(.72,1.3);master.gain.setValueAtTime(.72,17.6);master.gain.linearRampToValueAtTime(0,20);
  compressor.threshold.value=-14;compressor.ratio.value=4;master.connect(compressor);compressor.connect(offline.destination);
  const noise=makeNoise(offline);for(const note of buildScore('play').events)if(note.time<14.8)scheduleVoice(offline,master,note,.2+note.time,noise);
  for(const [i,pitch] of [45,52,57,60].entries())scheduleVoice(offline,master,{pitch,duration:3.3,voice:i?'pad':'bass',level:i?.045:.13},15.5,noise);
  for(const [i,pitch] of [69,72,76].entries())scheduleVoice(offline,master,{pitch,duration:2.5,voice:'bell',level:.11},15.6+i*.17,noise);
  scheduleVoice(offline,master,{pitch:38,duration:.5,voice:'drum',level:.14},5,noise);
  audioBuffer=await offline.startRendering();status.textContent='';
 })().catch(error=>{audioPromise=null;status.textContent='BGMを再生できませんでした。映像はそのまま再生できます。';throw error;});
 return audioPromise;
}
