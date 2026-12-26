/* Offline assembler. Reads only specified JSON and packaged HTML. No dependencies. */
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
let [file,out]=process.argv.slice(2);
if(!file||!out||!file.endsWith('.json')||!out.endsWith('.html'))throw Error('用法：node build.mjs deck.json index.html');
const template=fs.readFileSync(fileURLToPath(new URL('../assets/stage.html', import.meta.url)),'utf8');
const d=JSON.parse(fs.readFileSync(file,'utf8').replace(/^\uFEFF/,''));
function need(x,what){if(!x)throw Error(what)}
function str(x){return typeof x==='string'&&x.trim()&&!/[\r\n]/.test(x)}
function array(a,lo,hi,f=str){return Array.isArray(a)&&a.length>=lo&&a.length<=hi&&a.every(f)}
function pair(a){return array(a,2,2)}
need(str(d.label)&&str(d.by)&&['ocean','jade','clay'].includes(d.theme)&&array(d.slides,1,40,s=>s&&str(s.section)),'核对 label、by、theme、slides 及 section');
let types=[];
for(let [i,s] of d.slides.entries()){
 let ok=!!(s.hero&&pair(s.hero)&&str(s.lead)) || (!s.hero&&str(s.title));
 for(const k of ['source','notes','lead'])if(k in s)ok=ok&&!!str(s[k]);
 let fields=['hero','metrics','focus','steps','paragraphs'].filter(k=>k in s);
 ok=ok&&fields.length===1;
 if(s.metrics)ok=ok&&array(s.metrics,1,3,v=>str(v.name)&&str(v.unit)&&Number.isFinite(v.actual)&&v.actual>=0&&Number.isFinite(v.target)&&v.target>0);
 if(s.focus)ok=ok&&str(s.focus)&&str(s.group)&&str(s.detail)&&array(s.items,2,4);
 if(s.steps)ok=ok&&array(s.steps,2,4,pair);
 if(s.checks||s.sheet)ok=ok&&array(s.steps,3,3,pair)&&str(s.sheet)&&array(s.checks,2,3);
 if(s.paragraphs)ok=ok&&array(s.paragraphs,1,3,pair);
 need(ok,'第 '+(i+1)+' 页字段不正确，请核对说明');
 types.push(s.checks?'sheet':fields[0]);
}
const body=JSON.stringify(d,null,2).replace(/</g,'\\u003c');
const output=template.replace('__DECK_DATA__',()=>body);
fs.writeFileSync(out,output,{flag:'wx'});
console.log(path.basename(out),d.slides.length,types.join(' / '));
