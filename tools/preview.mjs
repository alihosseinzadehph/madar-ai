import http from 'node:http';
import {readFile} from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const port=Number(process.env.MADAR_PREVIEW_PORT||8772);
const publicFiles=new Set(['research/ai-in-education/shahin-rouhani.pdf','madar.css','madar-share.png','products/peyk/index.html','products/wealth/index.html','products/growth/index.html','lab/multi-agent-systems/index.html','about/index.html','research/index.html','research/ai-in-education/index.html','academy/index.html','courses/ai-agent-engineering/index.html','services/index.html','index.html','app.js','config.js','contact.js','styles.css','launch.css','student-portal.js','student-access.mjs','student-portal.css','robots.txt','sitemap.xml','notes.pdf']);
const mime={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.mjs':'text/javascript; charset=utf-8','.json':'application/json; charset=utf-8','.css':'text/css; charset=utf-8','.svg':'image/svg+xml','.png':'image/png','.jpg':'image/jpeg','.woff2':'font/woff2','.ttf':'font/ttf','.pdf':'application/pdf','.txt':'text/plain; charset=utf-8','.xml':'application/xml; charset=utf-8'};
http.createServer(async(req,res)=>{
  if(!['GET','HEAD'].includes(req.method)){res.writeHead(405);res.end();return;}
  try{
    const pathname=decodeURIComponent(new URL(req.url,'http://localhost').pathname);
    const relative=pathname.slice(1)+(pathname.endsWith('/')?'index.html':'');
    if(!publicFiles.has(relative)&&!relative.startsWith('assets/'))throw Error('Not public');
    const target=path.resolve(root,relative);
    if(!target.startsWith(root+path.sep))throw Error('Outside root');
    const body=await readFile(target);
    res.writeHead(200,{'Content-Type':mime[path.extname(target)]||'application/octet-stream','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'});
    res.end(req.method==='HEAD'?undefined:body);
  }catch{res.writeHead(404,{'Content-Type':'text/plain; charset=utf-8'});res.end('Not found');}
}).listen(port,'127.0.0.1',()=>console.log(`Madar preview: http://127.0.0.1:${port}/`));
