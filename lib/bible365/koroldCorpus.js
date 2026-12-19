import fs from 'node:fs/promises';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {bookCodes} from '../../src/services/koroldIndex.mjs';

const root=path.join(process.cwd(),'public','scripture','korold');
export const KOROLD_VERSION='1910년 한국어 성경';
const notice='Public Domain · KOROLD';
const archive='5d4957ebd5b186d6199e26c697131bc47578d9ff81bfef5aa3f8bb5dcfeddc6c';
const books=new Map();
for(const [name,code] of Object.entries(bookCodes))if(!books.has(code))books.set(code,name);
let manifestPromise, searchPromise;
function manifest(){
 if(!manifestPromise)manifestPromise=fs.readFile(path.join(root,'manifest.json'),'utf8').then(JSON.parse).then(m=>{
  if(m.edition!=='KOROLD'||m.license!=='Public Domain'||m.archiveSha256!==archive||m.books!==66||!m.chapterFiles)throw Error('CORPUS_IDENTITY');
  return m;
 }).catch(e=>{manifestPromise=undefined;throw e});
 return manifestPromise;
}
const maxVerse=(code,ch,count)=>code==='1PE'&&ch===4?19:count;
function meta(code,ch,count){
 return {version:KOROLD_VERSION,book:books.get(code),bookCode:code,chapter:ch,verseMax:maxVerse(code,ch,count),complete:!(code==='1PE'&&ch===4)};
}
async function chapterItems(m,code,ch){
 const key=code+'/'+ch, entry=m.chapterFiles[key];
 if(!books.has(code)||!/^[A-Z0-9]{3}\/[1-9]\d{0,2}$/.test(key)||!entry) return [];
 const bytes=await fs.readFile(path.join(root,code,ch+'.json'));
 if(createHash('sha256').update(bytes).digest('hex')!==entry.sha256)throw Error('CORPUS_INTEGRITY');
 const data=JSON.parse(bytes.toString('utf8')), keys=Object.keys(data);
 if(keys.length!==entry.count||keys.some((v,i)=>Number(v)!==i+1||typeof data[v]!=='string'||!data[v].trim()))throw Error('CORPUS_INTEGRITY');
 const b=meta(code,ch,entry.count), sourceUrl='https://ebible.org/kor/'+code+String(ch).padStart(2,'0')+'.htm';
 return keys.map(v=>({id:'KOROLD_'+code+'_'+ch+'_'+v,book:b.book,bookCode:code,chapter:ch,verse:Number(v),verseMax:b.verseMax,ref:b.book+' '+ch+':'+v,text:data[v],version:KOROLD_VERSION,notice,sourceUrl}));
}
export async function koroldCatalog(){
 const m=await manifest(), chapters=[];
 for(const code of books.keys()){
  const keys=Object.keys(m.chapterFiles).filter(k=>k.startsWith(code+'/')).sort((a,b)=>Number(a.split('/')[1])-Number(b.split('/')[1]));
  for(const key of keys){const ch=Number(key.split('/')[1]);chapters.push(meta(code,ch,m.chapterFiles[key].count));}
 }
 return {success:true,ready:true,code:'',items:chapters,versions:[KOROLD_VERSION],notice:'1910년 한국어 성경 · 공개 원문. 베드로전서 4장 15절 이후와 5장은 이 판본에 없습니다.'};
}
export async function koroldRead(code,ch){
 return chapterItems(await manifest(),code,ch);
}
export async function koroldSearch(){
 if(!searchPromise)searchPromise=(async()=>{
  const m=await manifest(), keys=Object.keys(m.chapterFiles), all=[];
  for(let i=0;i<keys.length;i+=24){
   const batch=await Promise.all(keys.slice(i,i+24).map(k=>{const [code,ch]=k.split('/');return chapterItems(m,code,Number(ch))}));
   all.push(...batch.flat());
  }
  return all;
 })().catch(e=>{searchPromise=undefined;throw e});
 return searchPromise;
}
