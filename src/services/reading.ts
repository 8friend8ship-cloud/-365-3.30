import {cleanReadingText,readingTrackOK} from './readingCopy.mjs';
function prepareReading(a: Reading, track: Track): Reading {
  return {...a,body:cleanReadingText(a.body,track),title:cleanReadingText(a.title,track),
    scripture:cleanReadingText(a.scripture,track),question:cleanReadingText(a.question,track),action:cleanReadingText(a.action,track)};
}
export type Track = 'A' | 'B';
export type Reading = { id: string; title: string; reference: string; body: string; scripture?: string; question?: string; action?: string; audioUrl?: string; audioStatus?: string };
export type ReadingSet = { date: string; articles: Reading[]; privatePreview: boolean; code?: string };

const sessionKey = 'b365-owner-preview';
export function acceptPreviewLink() {
  if (!location.hash.startsWith('#preview=')) return;
  const key = location.hash.slice(9);
  history.replaceState(null, '', location.pathname + location.search + '#b365-home');
  if (/^[A-Za-z0-9_-]{43}$/.test(key)) sessionStorage.setItem(sessionKey, key);
}

export function isOwnerPreview() { return Boolean(sessionStorage.getItem(sessionKey)); }
export function closeOwnerPreview() { sessionStorage.removeItem(sessionKey); }

function decodeBase64(text: string) {
  return Uint8Array.from(atob(text.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
}

async function loadPreview(key: string, track: Track, signal: AbortSignal): Promise<ReadingSet> {
  const response = await fetch('/api/bible365/engine?type=review_snapshot', {cache:'no-store', signal});
  if (!response.ok) throw new Error('Preview unavailable');
  const bytes = new Uint8Array(await response.arrayBuffer());
  const aes = await crypto.subtle.importKey('raw', decodeBase64(key), 'AES-GCM', false, ['decrypt']);
  const plain = await crypto.subtle.decrypt({name:'AES-GCM', iv:bytes.slice(0,12)}, aes, bytes.slice(12));
  const snapshot = JSON.parse(new TextDecoder().decode(plain));
  return { date:snapshot.date, articles:snapshot[track].filter((a: Reading)=>readingTrackOK(a.reference,track)).map((a:Reading)=>prepareReading(a,track)), privatePreview:true };
}

export type HistoryEntry = {dayKey:string;id:string;title:string;reference:string};
export async function loadProverbsHistory(signal:AbortSignal):Promise<HistoryEntry[]> {
  const r=await fetch('/api/bible365/engine?type=proverbs_history',{cache:'no-store',signal});
  const data=await r.json();
  if(!r.ok||!data.success||!Array.isArray(data.items))throw Error('SOURCE_UNAVAILABLE');
  return data.items;
}
// Public today only: a short-lived tab-local snapshot avoids repeat navigation requests.
const todayMemory=new Map<Track,{key:string;until:number;data:ReadingSet}>();
const kstDay=()=>{const p=Object.fromEntries(new Intl.DateTimeFormat('en-US',{timeZone:'Asia/Seoul',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(new Date()).map(x=>[x.type,x.value]));return p.year+'-'+p.month+'-'+p.day};
export async function loadReadings(track: Track, mode: 'today'|'latest'|'day', signal: AbortSignal, day?:string): Promise<ReadingSet> {
  const key = sessionStorage.getItem(sessionKey);
  if (key) return loadPreview(key, track, signal);
  const dateKey=kstDay();
  const hit=todayMemory.get(track);
  if(mode==='today'&&hit?.key===dateKey&&hit.until>Date.now()&&!signal.aborted)return hit.data;
  const type = (track === 'A' ? 'daily5_' : 'proverbs_') + mode;
  const response = await fetch('/api/bible365/engine?' + new URLSearchParams({type,...(mode==='day'&&day?{dayKey:day}:{})}), {cache:'no-store',signal});
  const data = await response.json();
  if (!response.ok || !data.success) throw new Error(['ENV_MISSING','PARSE_ERROR','UPSTREAM_401','UPSTREAM_404'].includes(data.error)?data.error:'SOURCE_UNAVAILABLE');
  const articles: Reading[] = track === 'B'
    ? (data.ready && data.article ? [data.article] : [])
    : (data.meta?.complete ? data.items.map((item: {id:string;devotion:{title:string;body:string};bible:{ref:string;text:string};audioUrl?:string;audioStatus?:string}) => ({
        id:item.id, title:item.devotion.title, body:item.devotion.body, reference:item.bible.ref, scripture:item.bible.text, audioUrl:item.audioUrl, audioStatus:item.audioStatus
      })) : []);
  const result:ReadingSet={date:data.dayKey, articles: articles.filter(a=>readingTrackOK(a.reference,track)).map(a=>prepareReading(a,track)), privatePreview:false,code:data.code||data.meta?.hold};
  if(mode==='today'&&articles.length===(track==='A'?5:1)&&data.dayKey===(track==='A'?dateKey:dateKey.slice(5))&&!signal.aborted)todayMemory.set(track,{key:dateKey,until:Date.now()+30000,data:result});
  return result;
}
