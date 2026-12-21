import {cleanReadingText,readingTrackOK} from '../../src/services/readingCopy.mjs';
const copy = (text,track='A')=>cleanDuplicateText(cleanReadingText(text,track));
import {createTodayCache} from '../../lib/bible365/todayCache.mjs';
import {cleanDuplicateText} from '../../src/services/textQuality.mjs';
import {diagnostic} from '../../lib/bible365/source.js';
import {scriptureRequest} from '../../lib/bible365/scripture.js';
import {educationRequest} from '../../lib/bible365/education.js';
import {audioFor, audioInventory, audioPath} from '../../lib/bible365/audio.js';
import { createHash } from 'node:crypto';
function parseCsv(text) {
  const rows = [];
  let row = [], cell = '', quoted = false;
  for (let i = 0; i < text.length; i += 1) {
    const ch = text[i];
    if (quoted) {
      if (ch === '"' && text[i + 1] === '"') { cell += '"'; i += 1; }
      else if (ch === '"') quoted = false;
      else cell += ch;
    } else if (ch === '"') quoted = true;
    else if (ch === ',') { row.push(cell); cell = ''; }
    else if (ch === '\n') { row.push(cell.replace(/\r$/, '')); rows.push(row); row = []; cell = ''; }
    else cell += ch;
  }
  if (cell.length || row.length) { row.push(cell.replace(/\r$/, '')); rows.push(row); }
  return rows.filter(r => r.some(v => v !== ''));
}

function seoulDay() {
  const parts = new Intl.DateTimeFormat('en-US', { timeZone: 'Asia/Seoul', year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(new Date());
  const map = Object.fromEntries(parts.map(p => [p.type, p.value]));
  return `${map.year}-${map.month}-${map.day}`;
}const DAILY5_HEADERS = ['DATE','SLOT','PACKAGE_ID','T2_ID','BIBLE_REF','BIBLE_TEXT','TITLE','BODY','PERSONA_ID','PERSONA_NAME','YOUTUBE_SCRIPT','SHORT_SOCIAL','AUDIO_TEXT','TAGS','READY_YN','RUNTIME_STATE','UPDATED_AT','TRACK','SOURCE_ID','R1_STATUS','R2_STATUS','R3_STATUS','OWNER_APPROVED_YN','APPROVAL_ID','CONTENT_SHA256'];
const DAILY5_HASH_FIELDS = DAILY5_HEADERS.slice(0,-1);
function daily5Digest(row) {
  return createHash('sha256').update(JSON.stringify(DAILY5_HASH_FIELDS.map(h => String(row[h] ?? ''))), 'utf8').digest('hex');
}
// V2 output routes are explicit in every environment. Old sheet IDs and old
// publication env keys must never be consulted by the two article readers.
function assertDistinctPublicationFeeds(configured, other) {
  if (!other?.trim()) return;
  const a = new URL(configured), b = new URL(other.trim());
  if (a.origin === b.origin && a.pathname === b.pathname && a.searchParams.get('gid') === b.searchParams.get('gid')) throw new Error('PUBLICATION_TRACK_COLLISION');
}
// Exact owner-approved V2 output-only identity. No old sheet or wrong gid.
const V2_PUBLISHED_PATH = '/spreadsheets/d/e/2PACX-1vRfYjFfUCOKSuyE1lggFtEX19x2Tg8wiVfUiYyWhZZw7Z5QyQLRPKs17XtxY2VRYm0ZBtNzV1bTLkal/pub';
function assertV2FeedIdentity(configured, gid) {
  const u = new URL(configured);
  if (u.protocol !== 'https:' || u.hostname !== 'docs.google.com' || u.pathname !== V2_PUBLISHED_PATH ||
      u.searchParams.getAll('gid').length !== 1 || u.searchParams.get('gid') !== gid ||
      u.searchParams.getAll('output').length !== 1 || u.searchParams.get('output') !== 'csv' ||
      [...u.searchParams.keys()].some(k=>!['gid','output'].includes(k)) || u.username || u.password || u.port || u.hash)
    throw Error('V2_OUTPUT_IDENTITY_MISMATCH');
}
async function loadRecords() {
  // Owner-authorized output-only feed; never fall back to working sheets.
  const configured = String(process.env.BIBLE365_V2_DAILY5_PUBLISHED_CSV_URL || '').trim();
  if (!configured) return {records:[],hold:'ENV_MISSING'};
  assertDistinctPublicationFeeds(configured, process.env.BIBLE365_V2_PROVERBS_PUBLISHED_CSV_URL);
  assertV2FeedIdentity(configured, '0');
  const url = new URL(configured);
  if (url.protocol !== 'https:' || url.hostname !== 'docs.google.com' || !/^\/spreadsheets\/d\/e\/[^/]+\/pub$/.test(url.pathname) || url.searchParams.get('output') !== 'csv' || !/^\d+$/.test(url.searchParams.get('gid') || '') || url.username || url.password) throw new Error('DAILY5_FEED_MUST_BE_OWNER_APPROVED_OUTPUT_CSV');
  let target = url, response;
  const signal = AbortSignal.timeout(8000);
  for (let hop=0;hop<=3;hop++) {
    response = await fetch(target,{cache:'no-store',redirect:'manual',signal});
    if (![301,302,303,307,308].includes(response.status)) break;
    if (hop===3 || !response.headers.get('location')) throw new Error('DAILY5_FEED_REDIRECT_LIMIT');
    target = new URL(response.headers.get('location'),target);
    if (target.protocol!=='https:' || target.username || target.password || !(target.hostname==='docs.google.com' || target.hostname.endsWith('-sheets.googleusercontent.com'))) throw new Error('DAILY5_FEED_REDIRECT_DENIED');
  }
  if (!response.ok) throw new Error('DAILY5_FEED_UNAVAILABLE');
  const text=await response.text();
  if (text.length>9500000) throw new Error('DAILY5_FEED_TOO_LARGE');
  const rows=parseCsv(text), headers=(rows.shift()||[]).map(v=>v.trim().replace(/^\uFEFF/,''));
  if (!DAILY5_HEADERS.every(h=>headers.filter(x=>x===h).length===1) || headers.length!==DAILY5_HEADERS.length || rows.some(r=>r.length!==headers.length)) throw new Error('DAILY5_FEED_SCHEMA_MISMATCH');
  return {records:rows.map(values=>Object.fromEntries(headers.map((h,i)=>[h,values[i]||'']))),hold:''};
}
function approvedDaily5Row(r) {
  return r.TRACK==='TRACK_A' && readingTrackOK(r.BIBLE_REF,'A') && r.READY_YN==='Y' && r.RUNTIME_STATE==='LIVE_READY' &&
    r.R1_STATUS==='PASS' && r.R2_STATUS==='PASS' && r.R3_STATUS==='PASS' && r.OWNER_APPROVED_YN==='Y' &&
    ['PACKAGE_ID','T2_ID','SOURCE_ID','APPROVAL_ID','BIBLE_REF','BIBLE_TEXT','TITLE','BODY','PERSONA_ID'].every(k=>typeof r[k]==='string'&&r[k].trim()) &&
    /^말씀 요지\s*(?:\([^)]*\))?\s*:/.test(r.BIBLE_TEXT) && validDay(r.DATE) && /^[1-5]$/.test(r.SLOT) && /^[a-f0-9]{64}$/.test(r.CONTENT_SHA256) && daily5Digest(r)===r.CONTENT_SHA256;
}
function readyRows(records) {
  const keys=['PACKAGE_ID','T2_ID','APPROVAL_ID'], counts=keys.map(()=>new Map());
  for(const r of records) keys.forEach((k,i)=>counts[i].set(r[k],(counts[i].get(r[k])||0)+1));
  return records.filter(r=>approvedDaily5Row(r) && keys.every((k,i)=>counts[i].get(r[k])===1));
}

function latestDay(records, today = seoulDay()) {
  const days = [...new Set(readyRows(records).map(r => String(r.DATE || '').trim()).filter(day => validDay(day) && day <= today))].sort().reverse();
  return days.find(day => completeDaily5(buildPayload(records, day).items)) || today;
}
function validDay(day){if(typeof day!=="string"||!/^\d{4}-\d{2}-\d{2}$/.test(day))return false;const date=new Date(day+"T00:00:00Z");return Number.isFinite(date.getTime())&&date.toISOString().slice(0,10)===day}
function completeDaily5(items){return Array.isArray(items)&&items.length===5&&new Set(items.map(i=>i.id)).size===5&&items.every(i=>typeof i.id==="string"&&i.id.trim()!==""&&Number.isInteger(i.slot)&&i.slot>=1&&i.slot<=5&&i.bible?.ref?.trim()&&i.bible?.text?.trim()&&i.devotion?.title?.trim()&&i.devotion?.body?.trim())&&new Set(items.map(i=>i.slot)).size===5}
function buildPayload(records, dayKey) {
  const rows = readyRows(records).filter(r => String(r.DATE || '').trim() === dayKey).sort((a, b) => Number(a.SLOT || 0) - Number(b.SLOT || 0));
  const dayRows = records.filter(r => String(r.DATE || '').trim() === dayKey);
  const completeRows = dayRows.length===5 && rows.length===5 && new Set(rows.map(r=>r.SLOT)).size===5 && new Set(rows.map(r=>r.APPROVAL_ID)).size===5;
  const items = (completeRows ? rows : []).map(r => ({
    slot: Number(r.SLOT || 0),
    id: String(r.PACKAGE_ID || ''),
    situation: `${String(r.PERSONA_NAME || '')} · ${copy(r.TITLE)}`,
    dry: { title: copy(r.TITLE), body: copy(r.BODY) },
    devotion: { title: copy(r.TITLE), body: copy(r.BODY) },
    merged: copy(r.BODY),
    audio: {},
    tags: String(r.TAGS || '').split(',').map(v => v.trim()).filter(Boolean),
    status: String(r.RUNTIME_STATE || ''),
    bible: { ref: String(r.BIBLE_REF || ''), text: copy(r.BIBLE_TEXT) },
    youtube: copy(r.YOUTUBE_SCRIPT),
    createdAt: String(r.UPDATED_AT || '')
  }));
  if (!completeDaily5(items)) items.length=0;
  return { success: true, dayKey, items, updatedAt: new Date().toISOString(), meta: { source: 'OWNER_APPROVED_DAILY5_OUTPUT_ONLY', target: 5, produced: items.length, publishMode: 'APPROVED_ONLY', complete: completeDaily5(items), audioGeneration: 'DISABLED', contentDay: dayKey } };
}


const PROVERBS_APPROVED = 'B365_CUSTOM_ORIGINAL_APPROVED_V1';
const PROVERBS_HEADERS = ['SERIES_ID','DATE_KEY','TITLE_KO','BOOK_CODE','CHAPTER','VERSE_FROM','VERSE_TO','VERSE_REF_KO','VERSE_TEXT_KO','BODY_KO','QUESTION_KO','ACTION_KO','SOURCE_TYPE','ACTIVE'];
async function loadProverbsRecords() {
  // Explicit owner-authorized, output-only CSV feed. Never expose the library or raw photo sheets.
  const configured = String(process.env.BIBLE365_V2_PROVERBS_PUBLISHED_CSV_URL || '').trim();
  if (!configured) throw Error('ENV_MISSING');
  assertDistinctPublicationFeeds(configured, process.env.BIBLE365_V2_DAILY5_PUBLISHED_CSV_URL);
  assertV2FeedIdentity(configured, '12071202');
  const url = new URL(configured);
  if (url.protocol !== 'https:' || url.hostname !== 'docs.google.com' || !/^\/spreadsheets\/d\/e\/[^/]+\/pub$/.test(url.pathname) || url.searchParams.get('output') !== 'csv' || !/^\d+$/.test(url.searchParams.get('gid') || '') || url.username || url.password) throw new Error('PROVERBS_FEED_MUST_BE_OWNER_APPROVED_OUTPUT_CSV');
  let target = url, response;
  const signal = AbortSignal.timeout(8000);
  for (let hop=0;hop<=3;hop++) {
    response = await fetch(target, { cache:'no-store', redirect:'manual', signal });
    if (![301,302,303,307,308].includes(response.status)) break;
    if (hop===3 || !response.headers.get('location')) throw new Error('PROVERBS_FEED_REDIRECT_LIMIT');
    target = new URL(response.headers.get('location'), target);
    if (target.protocol!=='https:' || target.username || target.password || !(target.hostname==='docs.google.com' || target.hostname.endsWith('-sheets.googleusercontent.com'))) throw new Error('PROVERBS_FEED_REDIRECT_DENIED');
  }
  if (!response.ok) throw new Error('PROVERBS_FEED_UNAVAILABLE');
  const text = await response.text();
  if (text.length > 4000000) throw new Error('PROVERBS_FEED_TOO_LARGE');
  const rows = parseCsv(text);
  const headers = (rows.shift() || []).map(v => v.trim().replace(/^\uFEFF/, ''));
  if (headers.length !== PROVERBS_HEADERS.length || !PROVERBS_HEADERS.every(h => headers.filter(x => x === h).length === 1) || rows.some(r => r.length !== headers.length)) throw new Error('PROVERBS_FEED_SCHEMA_MISMATCH');
  return rows.map(values => Object.fromEntries(headers.map((h,i) => [h, values[i] || ''])));
}
function validAnnualDay(day) {
  return typeof day === 'string' && /^\d{2}-\d{2}$/.test(day) && validDay(`2000-${day}`);
}

function normalizeProverbsHistoryDay(requested, today) {
  if (validDay(requested) && requested <= today) return requested.slice(5);
  if (validAnnualDay(requested) && requested <= today.slice(5) && validDay(today.slice(0,4)+'-'+requested)) return requested;
  return null;
}
function buildProverbsHistory(records, today) {
  const dates=[...new Set(records.map(r=>r.DATE_KEY))].filter(d=>normalizeProverbsHistoryDay(d,today)===d).sort().reverse();
  const items=dates.map(dayKey=>buildProverbsPayload(records,dayKey,today)).filter(x=>x.ready).map(x=>({dayKey:x.dayKey,id:x.article.id,title:x.article.title,reference:x.article.reference}));
  return {success:true,ready:items.length>0,items};
}
function buildProverbsPayload(records, requested, today) {
  const annual = requested === 'latest' || validAnnualDay(requested);
  const active = records.filter(row => row.ACTIVE === 'Y' && row.SOURCE_TYPE === PROVERBS_APPROVED && (
    annual ? validAnnualDay(row.DATE_KEY) : validDay(row.DATE_KEY) && row.DATE_KEY <= today
  ));
  const monthDay = today.slice(5);
  const dayKey = requested === 'latest'
    ? active.map(row => row.DATE_KEY).filter(day => day <= monthDay && validDay(`${today.slice(0, 4)}-${day}`)).sort().at(-1) || monthDay
    : requested;
  const matched = active.filter(row => row.DATE_KEY === dayKey);
  if (matched.length !== 1) {
    const code = matched.length ? 'DUPLICATE_PUBLICATION_DAY' : records.some(row => row.DATE_KEY === dayKey) ? 'APPROVAL_HOLD' : 'EMPTY_ROWS';
    return {success:true, ready:false, dayKey, article:null, code, reason:matched.length ? 'DUPLICATE_PUBLICATION_DAY' : 'NO_APPROVED_ARTICLE'};
  }
  const r = matched[0];
  const chapter = Number(r.CHAPTER), from = Number(r.VERSE_FROM), to = Number(r.VERSE_TO);
  if (!r.SERIES_ID?.trim() || active.filter(x => x.SERIES_ID === r.SERIES_ID).length !== 1 || r.BOOK_CODE !== 'PRO' || !Number.isInteger(chapter) || chapter<1 || chapter>31 || !Number.isInteger(from) || !Number.isInteger(to) || from<1 || to<from || to>[33,22,35,27,23,35,27,36,18,32,31,28,25,35,33,33,28,24,29,30,31,29,35,34,28,28,27,28,27,33,31][chapter-1] || r.VERSE_REF_KO !== `잠언 ${chapter}:${from}${to===from?'':'-'+to}` || ![r.TITLE_KO,r.VERSE_REF_KO,r.VERSE_TEXT_KO,r.BODY_KO,r.QUESTION_KO,r.ACTION_KO].every(v=>typeof v==='string'&&v.trim()) || !r.VERSE_TEXT_KO.startsWith('말씀 요지(직접 인용 아님):')) return {success:true,ready:false,dayKey,article:null,code:'INVALID_APPROVED_ARTICLE',reason:'INVALID_APPROVED_ARTICLE'};
  const [title,scripture,body,question,action]=[r.TITLE_KO,r.VERSE_TEXT_KO,r.BODY_KO,r.QUESTION_KO,r.ACTION_KO].map(v=>copy(v,'B'));
  if (!title || !body || !question || !action) return {success:true,ready:false,dayKey,article:null,code:'INVALID_APPROVED_ARTICLE'};
  return {success:true,ready:true,dayKey,code:'READY',article:{id:r.SERIES_ID,title,reference:r.VERSE_REF_KO,scripture,body,question,action},audioGeneration:'DISABLED'};
}

function send(res, callback, status, payload) {
  res.statusCode = status;
  res.setHeader('Cache-Control', 'no-store');
  if (callback && /^[A-Za-z_$][A-Za-z0-9_$.]*$/.test(callback)) {
    res.setHeader('Content-Type', 'application/javascript; charset=utf-8');
    res.end(`${callback}(${JSON.stringify(payload)});`);
  } else {
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.end(JSON.stringify(payload));
  }
}
const readTodaySnapshot=createTodayCache(60000);
export default async function handler(req, res) {
  const q = req.query || {};
  const callback = typeof q.callback === 'string' ? q.callback : '';
  try {
    const requestedType = String(q.type || 'daily5_today').toLowerCase();
    if (requestedType==='review_snapshot') {
      if (process.env.VERCEL_ENV!=='preview' || !process.env.BIBLE365_REVIEW_SNAPSHOT) return send(res,'',404,{code:'PREVIEW_UNAVAILABLE'});
      res.setHeader('Cache-Control','private, no-store');
      res.setHeader('Content-Type','application/octet-stream');
      return res.end(Buffer.from(process.env.BIBLE365_REVIEW_SNAPSHOT,'base64'));
    }
    if (['education_list','education_detail'].includes(requestedType)) {
      const payload=await educationRequest({...q,type:requestedType});
      return send(res,'',payload.success?200:503,payload);
    }
    if (['scripture_catalog','scripture_read','scripture_search'].includes(requestedType)) {
      const payload=await scriptureRequest({...q,type:requestedType});
      return send(res,'',payload.success?200:503,payload);
    }
    // Only complete public today responses use the temporary snapshot.
    // A new KST date and any feed configuration change invalidate the key.
    if (['daily5_today','proverbs_today'].includes(requestedType) && !callback && !q.ping) {
      const today=seoulDay(),track=requestedType==='daily5_today'?'A':'B';
      const config=[process.env.BIBLE365_V2_DAILY5_PUBLISHED_CSV_URL||'',process.env.BIBLE365_V2_PROVERBS_PUBLISHED_CSV_URL||''];
      const key=JSON.stringify([today,track,...config]);
      const payload=await readTodaySnapshot(key,async()=>{
        if(track==='A'){
          const {records,hold}=await loadRecords();
          const result=buildPayload(records,today);
          result.meta.hold=hold||(result.meta.complete?'':records.some(r=>r.DATE===today)?'APPROVAL_HOLD':'EMPTY_ROWS');
          if(result.items.length)await attachAudio('A',today,result.items);
          return result;
        }
        if(!config[1].trim())return {success:true,ready:false,dayKey:today.slice(5),article:null,code:'ENV_MISSING',reason:'PUBLICATION_FEED_NOT_CONFIGURED'};
        return buildProverbsPayload(await loadProverbsRecords(),today.slice(5),today);
      },v=>track==='A'?v.meta?.complete===true&&v.dayKey===today:v.ready===true&&v.dayKey===today.slice(5));
      return send(res,'',200,payload);
    }
    if (requestedType.startsWith('proverbs_')) {
      const today = seoulDay();
      if (requestedType==='proverbs_history') {
        if (!process.env.BIBLE365_V2_PROVERBS_PUBLISHED_CSV_URL?.trim()) return send(res,'',200,{success:true,ready:false,items:[],code:'ENV_MISSING'});
        return send(res,'',200,buildProverbsHistory(await loadProverbsRecords(),today));
      }
      const modes = { proverbs_today: today.slice(5), proverbs_latest: 'latest', proverbs_day: normalizeProverbsHistoryDay(q.dayKey,today) };
      const requested = Object.hasOwn(modes, requestedType) ? modes[requestedType] : undefined;
      const valid = requestedType === 'proverbs_latest' || validAnnualDay(requested) || (validDay(requested) && requested <= today);
      if (!valid) return send(res, '', 400, {success:false,ready:false,article:null,error:'INVALID_PROVERBS_REQUEST'});
      if (!process.env.BIBLE365_V2_PROVERBS_PUBLISHED_CSV_URL?.trim()) {
        return send(res, '', 200, {success:true,ready:false,dayKey:requested === 'latest' ? null : requested,article:null,code:'ENV_MISSING',reason:'PUBLICATION_FEED_NOT_CONFIGURED'});
      }
      const payload = buildProverbsPayload(await loadProverbsRecords(), requested, today);
      if (payload.article && validDay(payload.dayKey)) await attachAudio('B',payload.dayKey,[payload.article]);
      return send(res,'',200,payload);
    }
    const {records,hold} = await loadRecords();
    if (String(q.ping || '') === '1') {
      const dayKey = seoulDay();
      const payload = buildPayload(records, dayKey);
      return send(res, callback, 200, { success: true, ok: completeDaily5(payload.items), dayKey, produced: payload.items.length, hold: hold || (completeDaily5(payload.items) ? '' : 'NO_COMPLETE_APPROVED_DAILY5') });
    }
    const type = String(q.type || 'daily5_today').toLowerCase();
    let dayKey;
    if (type === 'daily5_today') dayKey = seoulDay();
    else if (type === 'daily5_latest') dayKey = latestDay(records);
    else if (type === 'daily5_day') dayKey = String(q.dayKey || q.date || '');
    else if (type === 'daily5_health') {
      const today = seoulDay();
      const payload = buildPayload(records, today);
      return send(res, callback, 200, { success: true, ok: completeDaily5(payload.items), dayKey: today, produced: payload.items.length, ready: completeDaily5(payload.items), hold: hold || (completeDaily5(payload.items) ? '' : 'NO_COMPLETE_APPROVED_DAILY5') });
    } else return send(res, callback, 400, { success: false, error: 'UNSUPPORTED_READ_TYPE' });
    if (!validDay(dayKey) || dayKey > seoulDay()) return send(res, callback, 400, { success: false, error: 'INVALID_DAY_KEY', items: [] });
    const payload = buildPayload(records, dayKey);
    payload.meta.hold = hold || (payload.meta.complete ? '' : records.some(r=>r.DATE===dayKey)?'APPROVAL_HOLD':'EMPTY_ROWS');
    if (payload.items.length) await attachAudio('A',dayKey,payload.items);
    return send(res, callback, 200, payload);
  } catch (error) {
    return send(res, callback, 503, { success: false, error: diagnostic(error), items: [] });
  }
}

export {seoulDay as todayKey, buildPayload, buildProverbsPayload, buildProverbsHistory, normalizeProverbsHistoryDay, loadRecords, loadProverbsRecords};

export async function approvedArticle(track,day,id) {
  if (!validDay(day)||day>seoulDay()) return null;
  if (track==='B') {
    const {article}=buildProverbsPayload(await loadProverbsRecords(),day,seoulDay());
    return article?.id===id?article:null;
  }
  const {records}=await loadRecords();
  const item=buildPayload(records,day).items.find(i=>i.id===id);
  return item?{reference:item.bible.ref}:null;
}

async function attachAudio(track,day,items) {
  try {
    const inventory=await audioInventory(track);
    for (const item of items) {
      const match=audioFor(inventory,item.id,day,item.reference||item.bible?.ref,'KO');
      item.audioStatus=match.state;
      if (match.state==='READY') item.audioUrl=audioPath(track,item.id,day);
    }
  } catch(e) { for (const item of items) item.audioStatus=diagnostic(e); }
}
