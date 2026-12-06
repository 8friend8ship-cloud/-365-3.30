import {parseCsv} from './source.js';
const fields=['COURSE_ID','COURSE_TITLE','LESSON_ID','LESSON_TITLE','ORDER','BODY','QUESTION','SOURCE_URL','RIGHTS_CLASS','APPROVAL_ID','R1_STATUS','R2_STATUS','R3_STATUS','ACTIVE','VIDEO_URL'];
const allowed=new Set(['ORIGINAL_APPROVED','PUBLIC_DOMAIN','REDISTRIBUTION_LICENSE']);
function safeUrl(value){try{const u=new URL(value);return u.protocol==='https:'&&!u.username&&!u.password?u.href:''}catch{return ''}}
export function educationRows(csv){
 const raw=parseCsv(csv),h=(raw.shift()||[]).map(x=>x.trim().replace(/^\uFEFF/,''));
 if(!fields.every(k=>h.filter(x=>x===k).length===1))throw Error('SCHEMA');
 const seen=new Set(),order=new Set(),out=[];
 for(const row of raw){if(row.length!==h.length)throw Error('SCHEMA');const r=Object.fromEntries(h.map((x,i)=>[x,row[i]]));
 if(r.ACTIVE!=='Y'||!allowed.has(r.RIGHTS_CLASS)||!r.APPROVAL_ID?.trim()||!['R1_STATUS','R2_STATUS','R3_STATUS'].every(k=>r[k]==='PASS'))continue;
 const source=safeUrl(r.SOURCE_URL),video=r.VIDEO_URL?safeUrl(r.VIDEO_URL):'';
 if(![r.COURSE_ID,r.COURSE_TITLE,r.LESSON_ID,r.LESSON_TITLE,r.BODY,r.QUESTION].every(x=>x?.trim())||!source||r.VIDEO_URL&&!video||!/^[1-9]\d{0,3}$/.test(r.ORDER))throw Error('SCHEMA');
 const key=r.COURSE_ID+'|'+r.LESSON_ID,ord=r.COURSE_ID+'|'+r.ORDER;if(seen.has(key)||order.has(ord))throw Error('SCHEMA');seen.add(key);order.add(ord);
 out.push({courseId:r.COURSE_ID,courseTitle:r.COURSE_TITLE,id:r.LESSON_ID,title:r.LESSON_TITLE,order:Number(r.ORDER),body:r.BODY,question:r.QUESTION,sourceUrl:source,videoUrl:video});
 }return out.sort((a,b)=>a.courseId.localeCompare(b.courseId)||a.order-b.order)
}
export function educationPayload(items,q){if(q.type==='education_list')return {success:true,ready:items.length>0,code:items.length?'':'APPROVAL_HOLD',items:items.map(({body,question,...r})=>r)};
 if(q.type==='education_detail'){const lesson=items.find(x=>x.courseId===q.courseId&&x.id===q.lessonId);return {success:true,ready:!!lesson,lesson:lesson||null,code:lesson?'':'EMPTY_ROWS'}}return {success:false,error:'INVALID_REQUEST'}}
export async function educationRequest(q){
 const env=String(process.env.BIBLE365_EDUCATION_APPROVED_CSV_URL||'').trim();
 if(!env)return q.type==='education_list'?{success:true,ready:false,code:'APPROVAL_HOLD',items:[]}:{success:true,ready:false,code:'APPROVAL_HOLD',lesson:null};
 try{let url=new URL(env);if(url.protocol!=='https:'||url.hostname!=='docs.google.com'||!/^\/spreadsheets\/d\/e\/[^/]+\/pub$/.test(url.pathname)||url.searchParams.get('output')!=='csv'||!/^\d+$/.test(url.searchParams.get('gid')||'')||url.username||url.password)throw Error('INVALID_FEED');
 let res;const signal=AbortSignal.timeout(10000);for(let i=0;i<=3;i++){res=await fetch(url,{redirect:'manual',cache:'no-store',signal});if(![301,302,303,307,308].includes(res.status))break;if(i===3||!res.headers.get('location'))throw Error('REDIRECT');url=new URL(res.headers.get('location'),url);if(url.protocol!=='https:'||url.username||url.password||!(url.hostname==='docs.google.com'||url.hostname.endsWith('-sheets.googleusercontent.com')))throw Error('REDIRECT')}
 if(!res.ok||!res.headers.get('content-type')?.includes('csv'))throw Error('FEED');const reader=res.body.getReader();let bytes=0,csv='',dec=new TextDecoder();try{while(true){const {done,value}=await reader.read();if(done)break;bytes+=value.byteLength;if(bytes>4*1024*1024)throw Error('LIMIT');csv+=dec.decode(value,{stream:true})}csv+=dec.decode()}finally{await reader.cancel().catch(()=>{})}return educationPayload(educationRows(csv),q)
 }catch{return {success:false,ready:false,error:'SOURCE_UNAVAILABLE',items:[]}}
}
