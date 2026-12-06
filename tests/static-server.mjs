import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

export async function startStaticServer(){
 const dist=fileURLToPath(new URL('../dist/',import.meta.url));
 const server=http.createServer((req,res)=>{try{
  let pathname=decodeURIComponent(new URL(req.url,'http://localhost').pathname);if(pathname.endsWith('/'))pathname+='index.html';
  const file=path.resolve(dist,'.'+pathname);if(!file.startsWith(dist))throw Error('Invalid path');
  const size=fs.statSync(file).size,headers={'Content-Type':({'.mp4':'video/mp4','.webm':'video/webm','.html':'text/html','.png':'image/png','.svg':'image/svg+xml','.js':'text/javascript','.mjs':'text/javascript','.css':'text/css'}[path.extname(file)]||'application/octet-stream'),'Accept-Ranges':'bytes'};
  const range=/bytes=(\d+)-(\d*)/.exec(req.headers.range||'');let start=0,end=size-1,status=200;
  if(range){start=Number(range[1]);end=Math.min(end,range[2]?Number(range[2]):end);if(start>=size){res.writeHead(416).end();return;}status=206;headers['Content-Range']=`bytes ${start}-${end}/${size}`;}
  headers['Content-Length']=end-start+1;res.writeHead(status,headers);fs.createReadStream(file,{start,end}).pipe(res);
 }catch{res.writeHead(404).end();}});
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 return {url:`http://127.0.0.1:${server.address().port}/`,close:()=>server.close()};
}
