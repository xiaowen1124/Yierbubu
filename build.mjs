import {build} from 'esbuild';
import {readFile,writeFile,copyFile} from 'node:fs/promises';
const result=await build({entryPoints:['src/main.js'],bundle:true,write:false,minify:true,format:'iife',target:'es2022',legalComments:'inline'});
const resultCss=await readFile('src/style.css','utf8');
let html=await readFile('src/template.html','utf8');
html=html.replace('/* STYLE */',()=>resultCss).replace('/* APP */',()=>result.outputFiles[0].text.replace(/<\/script/gi,'<\\/script'));
await writeFile('album.html',html);
await copyFile('node_modules/three/LICENSE','assets/THREE-LICENSE.txt');


const basic=await build({entryPoints:['src/basic.js'],bundle:true,write:false,minify:true,format:'iife',target:'es2022',legalComments:'inline'});
const template=await readFile('src/basic.html','utf8');
const app=basic.outputFiles[0].text.replace(/<\/script/gi,'<\\/script');
const plush=template.replace('<html lang="zh-CN">','<html lang="zh-CN" data-finish="plush">')
 .replace('一二布布 · 动态模型','一二布布 · 毛茸茸版')
 .replace('<small>基础造型</small>','<small>毛茸茸版</small>')
 .replace('href="plush.html">毛茸茸版','href="index.html">基础造型')
 .replace('src="renders/front.png" alt="一二布布基础造型正面图"','src="renders/plush-front.png" alt="一二布布短绒毛版正面图"');
await Promise.all([
 writeFile('index.html',template.replace('/* APP */',()=>app)),
 writeFile('plush.html',plush.replace('/* APP */',()=>app))
]);

const orbit=await build({entryPoints:['src/orbit-demo.js'],bundle:true,write:false,minify:true,format:'iife',target:'es2022',legalComments:'inline'});
const orbitTemplate=await readFile('src/orbit-demo.html','utf8');
await writeFile('demo-360.html',orbitTemplate.replace('/* APP */',()=>orbit.outputFiles[0].text.replace(/<\/script/gi,'<\\/script')));

await copyFile('node_modules/mp4-muxer/LICENSE','assets/MP4-MUXER-LICENSE.txt');
const story=await build({entryPoints:['src/story-demo.js'],loader:{'.aac':'binary'},bundle:true,write:false,minify:true,format:'iife',target:'es2022',legalComments:'inline'});
const storyTemplate=await readFile('src/story-demo.html','utf8');
await writeFile('demo-story.html',storyTemplate.replace('/* APP */',()=>story.outputFiles[0].text.replace(/<\/script/gi,'<\\/script')));
