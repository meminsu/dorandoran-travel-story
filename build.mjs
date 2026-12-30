import { build } from 'esbuild';
import fs from 'node:fs';
import path from 'node:path';
const result = await build({
  entryPoints:['src/main.tsx'], bundle:true, write:false, outdir:'dist',
  jsx:'automatic', minify:true, define:{'process.env.NODE_ENV':'"production"'},
  loader:{'.png':'dataurl','.webp':'dataurl','.woff2':'dataurl'},
  plugins:[{name:'images',setup(builder){
    builder.onResolve({filter:/^\/(neodgm\.woff2|sky\.webp)$/},a=>({path:path.resolve('public'+a.path)}));
  }}]
});
const asset = ext=>result.outputFiles.find(f=>f.path.endsWith(ext)).text;
const html = fs.readFileSync('index.html','utf8')
  .replace(/<link\s+rel="preload"[^>]+>/,'')
  .replace('</head>',()=>`<style>${asset('.css')}</style></head>`)
  .replace(/<script.*?<\/script>/,()=>`<script>${asset('.js').replace(/<\/script/gi,'<\\/script')}</script>`)
  .replace('</html>',()=>`<!--\n${['LICENSE','NOTICES.txt'].map(f=>fs.readFileSync(f,'utf8')).join('\n').replaceAll('-->','-- >')}\n-->\n</html>`);
fs.mkdirSync('dist',{recursive:true});
fs.writeFileSync('dist/index.html',html);
