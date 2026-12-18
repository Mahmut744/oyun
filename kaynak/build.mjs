// Kullanım: npm install && npm run build  →  ../Tupcu-Simulator.html (tek dosya)
import {build} from 'esbuild';import fs from 'node:fs';import path from 'node:path';import {fileURLToPath} from 'node:url';
const d=path.dirname(fileURLToPath(import.meta.url));
const r=await build({entryPoints:[path.join(d,'main.js')],bundle:true,minify:true,format:'iife',write:false,charset:'utf8',target:'es2022',nodePaths:(process.env.NODE_PATH||'').split(path.delimiter).filter(Boolean)});
const js=r.outputFiles[0].text.replace(/<\/script/gi,'<\\/script');
const h=fs.readFileSync(path.join(d,'index.html'),'utf8').replace('<script type="module" src="main.js"></script>',()=>'<script>'+js+'</script>');
const out=path.join(d,'..','Tupcu-Simulator.html');fs.writeFileSync(out,h);console.log(out,(h.length/1e6).toFixed(2)+' MB');
