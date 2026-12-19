import {KOROLD_VERSION,koroldCatalog,koroldRead,koroldSearch} from './koroldCorpus.js';
import {parseCsv} from './source.js';

// Only a separately reviewed, owner-approved output feed may be configured.
// The hidden working Bible_Verses sheet is never fetched by this reader.
const required=['VERSE_ID','BOOK','BOOK_CODE','CHAPTER','VERSE_FROM','VERSE_TO','REF','TEXT_FULL','SOURCE_VERSION','RIGHTS_CLASS','COPYRIGHT_NOTICE','COMMERCIAL_ALLOWED_YN','CACHE_ALLOWED_YN','ACTIVE','APPROVAL_ID','SOURCE_URL','VERSE_MAX'];
const classes=new Set(['PUBLIC_DOMAIN','REDISTRIBUTION_LICENSE']);
const code=/^[a-z0-9_-]{1,20}$/i;
const integer=s=>/^[1-9]\d{0,2}$/.test(String(s))?Number(s):0;
const fail=error=>({success:false,ready:false,error,items:[]});
export function validateScriptureRows(csv){
 const raw=parseCsv(csv), headers=(raw.shift()||[]).map(s=>s.trim().replace(/^\uFEFF/,''));
 if(!required.every(h=>headers.filter(x=>x===h).length===1))throw Error('PARSE_ERROR');
 const ids=new Set(), coordinates=new Set(), items=[];
 for(const row of raw){
  if(row.length!==headers.length)throw Error('PARSE_ERROR');
  const r=Object.fromEntries(headers.map((h,i)=>[h,row[i]]));
  if(r.ACTIVE!=='Y'||r.COMMERCIAL_ALLOWED_YN!=='Y'||r.CACHE_ALLOWED_YN!=='Y'||!classes.has(r.RIGHTS_CLASS)||!r.APPROVAL_ID?.trim()||!r.COPYRIGHT_NOTICE?.trim()||!r.SOURCE_VERSION?.trim())continue;
  const chapter=integer(r.CHAPTER),verse=integer(r.VERSE_FROM),max=integer(r.VERSE_MAX);
  if(!chapter||!verse||verse!==integer(r.VERSE_TO)||verse>max||!code.test(r.BOOK_CODE)||!r.BOOK?.trim()||!r.REF?.trim()||!r.TEXT_FULL?.trim()||!r.VERSE_ID?.trim())throw Error('PARSE_ERROR');
  let source;try{source=new URL(r.SOURCE_URL);if(source.protocol!=='https:'||source.username||source.password)throw Error()}catch{throw Error('PARSE_ERROR')}
  const key=[r.SOURCE_VERSION,r.BOOK_CODE,chapter,verse].join('|');
  if(ids.has(r.VERSE_ID)||coordinates.has(key))throw Error('PARSE_ERROR');ids.add(r.VERSE_ID);coordinates.add(key);
  items.push({id:r.VERSE_ID,book:r.BOOK,bookCode:r.BOOK_CODE,chapter,verse,verseMax:max,ref:r.REF,text:r.TEXT_FULL,version:r.SOURCE_VERSION,notice:r.COPYRIGHT_NOTICE,sourceUrl:source.href});
 }
 return items;
}
export function scripturePayload(items,q){
 const action=String(q.type||''),version=String(q.version||''),book=String(q.book||''),chapter=String(q.chapter||''),query=String(q.q||'').trim();
 if(version.length>100||book.length>20||query.length>100||!['scripture_catalog','scripture_read','scripture_search'].includes(action))return fail('INVALID_REQUEST');
 const filtered=items.filter(r=>!version||r.version===version);
 if(action==='scripture_catalog'){
  const chapters=new Map();
  for(const r of filtered){const key=[r.version,r.bookCode,r.chapter].join('|');let e=chapters.get(key);if(!e){e={version:r.version,book:r.book,bookCode:r.bookCode,chapter:r.chapter,verseMax:r.verseMax,count:0,consistent:true};chapters.set(key,e)}e.count++;if(e.verseMax!==r.verseMax)e.consistent=false}
  return {success:true,ready:items.length>0,code:items.length?'':'RIGHTS_APPROVAL_HOLD',items:[...chapters.values()].map(({consistent,...r})=>({...r,complete:consistent&&r.count===r.verseMax})),versions:[...new Set(items.map(r=>r.version))]};
 }
 if(!version||!items.some(r=>r.version===version))return fail('VERSION_REQUIRED');
 if(action==='scripture_read'&&(!code.test(book)||!integer(chapter)))return fail('BOOK_CHAPTER_REQUIRED');
 if(action==='scripture_search'&&!query)return fail('SEARCH_REQUIRED');
 const match=filtered.filter(r=>(!book||r.bookCode===book)&&(!chapter||r.chapter===integer(chapter))&&(action!=='scripture_search'||[r.ref,r.text,r.book].some(v=>v.includes(query))));
 if(action==='scripture_read'){
  match.sort((a,b)=>a.verse-b.verse);
  const complete=!!match.length&&match.every((r,i)=>r.verse===i+1&&r.verseMax===match[0].verseMax)&&match.length===match[0].verseMax;
  return {success:true,ready:match.length>0,items:match,complete,code:match.length?(complete?'':'PARTIAL_CHAPTER'):'EMPTY_ROWS'};
 }
 const page=Math.max(1,Math.min(10000,Math.floor(Number(q.page)||1)));
 return {success:true,ready:match.length>0,items:match.slice((page-1)*50,page*50),total:match.length,page,complete:false,code:match.length?'':'EMPTY_ROWS'};
}

export async function scriptureRequest(q){
 try{
  const action=String(q.type||''),version=String(q.version||'');
  if(!['scripture_catalog','scripture_read','scripture_search'].includes(action))return fail('INVALID_REQUEST');
  if(version&&version!==KOROLD_VERSION)return fail('VERSION_REQUIRED');
  if(action==='scripture_catalog')return await koroldCatalog();
  if(version!==KOROLD_VERSION)return fail('VERSION_REQUIRED');
  if(action==='scripture_read'){
   const book=String(q.book||''),chapter=integer(q.chapter);
   if(!code.test(book)||!chapter)return fail('BOOK_CHAPTER_REQUIRED');
   const items=await koroldRead(book,chapter);
   return items.length?scripturePayload(items,q):{success:true,ready:false,items:[],complete:false,code:'EMPTY_ROWS'};
  }
  const query=String(q.q||'').trim();
  if(!query||query.length>100)return fail('SEARCH_REQUIRED');
  return scripturePayload(await koroldSearch(),q);
 }catch{return fail('SOURCE_UNAVAILABLE')}
}
