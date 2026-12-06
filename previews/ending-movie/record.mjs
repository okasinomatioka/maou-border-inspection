import {chromium} from 'playwright';
import {readFile,writeFile,mkdir} from 'node:fs/promises';
const source=await readFile(process.argv[3]||new URL('./maou-ending-preview.html',import.meta.url),'utf8');
const duration=Number(process.argv[4]||48),images=process.argv[5];
const hook=`
window.previewMovieAt=t=>{pause(false);poster=false;draw(t);};
window.recordEnding=async()=>{
 await prepareAudio();await audioContext.resume();pause(false);position=0;poster=false;draw(0);
 const stream=canvas.captureStream(24),audioOut=audioContext.createMediaStreamDestination();
 audioGain.connect(audioOut);for(const track of audioOut.stream.getAudioTracks())stream.addTrack(track);
 const recorder=new MediaRecorder(stream,{mimeType:'video/webm;codecs=vp9,opus',videoBitsPerSecond:3000000,audioBitsPerSecond:128000}),chunks=[];
 return await new Promise((resolve,reject)=>{
  recorder.ondataavailable=e=>{if(e.data.size)chunks.push(e.data);};recorder.onerror=reject;
  recorder.onstop=()=>{pause(false);audioGain.disconnect(audioOut);for(const track of stream.getTracks())track.stop();const reader=new FileReader();reader.onload=()=>resolve(reader.result.split(',')[1]);reader.onerror=reject;reader.readAsDataURL(new Blob(chunks,{type:'video/webm'}));};
  recorder.start(1000);playing=true;base=0;started=performance.now();startAudio();raf=requestAnimationFrame(tick);setTimeout(()=>recorder.stop(),${duration*1000+100});
 });
};
`;
const browser=await chromium.launch({headless:true,args:['--autoplay-policy=no-user-gesture-required','--disable-background-timer-throttling']});
try{
 const page=await browser.newPage({viewport:{width:1280,height:820}});
 await page.setContent(source.replace('})();\n</script>',hook+'})();\n</script>'));
 await page.getByRole('button',{name:'▶ 再生',exact:true}).waitFor();
 if(images){await mkdir(images,{recursive:true});await page.locator('canvas').screenshot({path:images+'/poster.png'});for(const t of [2,7,12,18]){await page.evaluate(t=>window.previewMovieAt(t),t);await page.locator('canvas').screenshot({path:`${images}/scene-${t}.png`});}}
 console.log(`Recording ${duration}-second movie with music...`);
 const base64=await page.evaluate(()=>window.recordEnding());
 const file=process.argv[2]||'/tmp/maou-ending-render.webm';await writeFile(file,Buffer.from(base64,'base64'));
 console.log(`Recorded ${file} (${Buffer.from(base64,'base64').length} bytes)`);
}finally{await browser.close();}
