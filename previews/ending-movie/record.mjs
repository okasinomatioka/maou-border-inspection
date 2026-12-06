import {chromium} from 'playwright';
import {readFile,writeFile} from 'node:fs/promises';
const source=await readFile(new URL('./maou-ending-preview.html',import.meta.url),'utf8');
const hook=`
window.recordEnding=async()=>{
 await prepareAudio();await audioContext.resume();pause(false);position=0;poster=false;draw(0);
 const stream=canvas.captureStream(24),audioOut=audioContext.createMediaStreamDestination();
 audioGain.connect(audioOut);for(const track of audioOut.stream.getAudioTracks())stream.addTrack(track);
 const recorder=new MediaRecorder(stream,{mimeType:'video/webm;codecs=vp9,opus',videoBitsPerSecond:3000000,audioBitsPerSecond:128000}),chunks=[];
 return await new Promise((resolve,reject)=>{
  recorder.ondataavailable=e=>{if(e.data.size)chunks.push(e.data);};recorder.onerror=reject;
  recorder.onstop=()=>{pause(false);audioGain.disconnect(audioOut);for(const track of stream.getTracks())track.stop();const reader=new FileReader();reader.onload=()=>resolve(reader.result.split(',')[1]);reader.onerror=reject;reader.readAsDataURL(new Blob(chunks,{type:'video/webm'}));};
  recorder.start(1000);playing=true;base=0;started=performance.now();startAudio();raf=requestAnimationFrame(tick);setTimeout(()=>recorder.stop(),48100);
 });
};
`;
const browser=await chromium.launch({headless:true,args:['--autoplay-policy=no-user-gesture-required','--disable-background-timer-throttling']});
try{
 const page=await browser.newPage({viewport:{width:1280,height:820}});
 await page.goto('http://127.0.0.1:4174/maou-ending-preview.html');
 await page.setContent(source.replace('})();\n</script>',hook+'})();\n</script>'));
 await page.getByRole('button',{name:'▶ 再生',exact:true}).waitFor();
 console.log('Recording 48-second ending with music...');
 const base64=await page.evaluate(()=>window.recordEnding());
 const file=process.argv[2]||'/tmp/maou-ending-render.webm';await writeFile(file,Buffer.from(base64,'base64'));
 console.log(`Recorded ${file} (${Buffer.from(base64,'base64').length} bytes)`);
}finally{await browser.close();}
