// Device-only habit store; never store private preview article content.
import type { Reading, Track } from './reading';
type Store = Pick<Storage,'getItem'|'setItem'>;
export type Saved = Pick<Reading,'id'|'title'|'reference'|'scripture'|'body'> & {track:Track};
export type Journal = {prayer:string;gratitude:string;action:string};
export type Progress = {date:string;id:string;track:Track};
const emptyJournal=():Journal=>({prayer:'',gratitude:'',action:''});
export function kstDay(now=new Date()){return new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Seoul',year:'numeric',month:'2-digit',day:'2-digit'}).format(now)}
function get(s:Store,key:string):unknown {try{return JSON.parse(s.getItem(key)||'null')}catch{return null}}
function put(s:Store,key:string,value:unknown){s.setItem(key,JSON.stringify(value))}
function strings(x:unknown):string[]{return Array.isArray(x)?[...new Set(x.filter(v=>typeof v==='string'))]:[]}
function object(x:unknown):x is Record<string,unknown>{return !!x&&typeof x==='object'&&!Array.isArray(x)}
export function readJournal(s:Store,date:string):Journal{const x=get(s,'b365_journal_v1:'+date);const out=emptyJournal();if(object(x))for(const k of ['prayer','gratitude','action'] as const)if(typeof x[k]==='string')out[k]=x[k];return out}
export function saveJournal(s:Store,date:string,j:Journal){put(s,'b365_journal_v1:'+date,j)}
export function savedList(s:Store):Saved[]{const a=get(s,'b365_saved_public_v1');return Array.isArray(a)?a.filter(x=>object(x)&&['id','title','reference','body'].every(k=>typeof x[k]==='string')&&(x.track==='A'||x.track==='B')) as Saved[]:[]}
export function legacyBookmarks(s:Store){return strings(get(s,'b365_bookmarks'))}
export function isSaved(s:Store,track:Track,id:string){return savedList(s).some(a=>a.track===track&&a.id===id)}
export function toggleSaved(s:Store,track:Track,article:Reading,privatePreview:boolean){if(privatePreview)return false;const a=savedList(s);const exists=a.some(x=>x.track===track&&x.id===article.id);const next=exists?a.filter(x=>x.track!==track||x.id!==article.id):[...a,{id:article.id,title:article.title,reference:article.reference,scripture:article.scripture,body:article.body,track}];put(s,'b365_saved_public_v1',next);return !exists}
export function progressList(s:Store):Progress[]{const a=get(s,'b365_progress_v1');return Array.isArray(a)?a.filter(x=>object(x)&&typeof x.date==='string'&&typeof x.id==='string'&&(x.track==='A'||x.track==='B')) as Progress[]:[]}
export function completedDays(s:Store){return [...new Set([...strings(get(s,'b365_completed_days')),...progressList(s).map(x=>x.date)])].filter(x=>/^\d{4}-\d\d-\d\d$/.test(x)).sort().reverse()}
export function toggleProgress(s:Store,track:Track,id:string,date:string,privatePreview:boolean){if(privatePreview)return false;const a=progressList(s);const exists=a.some(x=>x.track===track&&x.id===id&&x.date===date);put(s,'b365_progress_v1',exists?a.filter(x=>x.track!==track||x.id!==id||x.date!==date):[...a,{date,id,track}]);return !exists}
export function streak(s:Store,today=kstDay()){const days=new Set(completedDays(s));let d=new Date(today+'T00:00:00Z');if(!days.has(today))d.setUTCDate(d.getUTCDate()-1);let n=0;while(days.has(d.toISOString().slice(0,10))){n++;d.setUTCDate(d.getUTCDate()-1)}return n}
