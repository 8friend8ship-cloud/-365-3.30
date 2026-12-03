const FRONT_SHEET = process.env.BIBLE365_FRONT_SHEET || '성경365_일일5_Front_Bridge';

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
}async function loadRecords() {
  const id = String(process.env.BIBLE365_SPREADSHEET_ID || '').trim();
  if (!id) throw new Error('BIBLE365_SPREADSHEET_ID_NOT_CONFIGURED');
  const url = `https://docs.google.com/spreadsheets/d/${encodeURIComponent(id)}/gviz/tq?tqx=out:csv&sheet=${encodeURIComponent(FRONT_SHEET)}&t=${Date.now()}`;
  const response = await fetch(url, { cache: 'no-store', redirect: 'follow' });
  if (!response.ok) throw new Error(`GVIZ_HTTP_${response.status}`);
  const rows = parseCsv(await response.text());
  if (rows.length < 1) return [];
  const headers = rows[0].map(v => v.trim());
  return rows.slice(1).map(values => {
    const obj = {};
    headers.forEach((h, i) => { obj[h] = values[i] ?? ''; });
    return obj;
  });
}

function readyRows(records) {
  return records.filter(r => String(r.READY_YN).toUpperCase() === 'Y' && String(r.RUNTIME_STATE) === 'LIVE_READY');
}

function latestDay(records, today = seoulDay()) {
  const days = [...new Set(readyRows(records).map(r => String(r.DATE || '').trim()).filter(day => validDay(day) && day <= today))].sort().reverse();
  return days.find(day => completeDaily5(buildPayload(records, day).items)) || today;
}
function validDay(day){if(typeof day!=="string"||!/^\d{4}-\d{2}-\d{2}$/.test(day))return false;const date=new Date(day+"T00:00:00Z");return Number.isFinite(date.getTime())&&date.toISOString().slice(0,10)===day}
function completeDaily5(items){return Array.isArray(items)&&items.length===5&&new Set(items.map(i=>i.id)).size===5&&items.every(i=>typeof i.id==="string"&&i.id.trim()!==""&&Number.isInteger(i.slot)&&i.slot>=1&&i.slot<=5&&i.bible?.ref?.trim()&&i.bible?.text?.trim()&&i.devotion?.title?.trim()&&i.devotion?.body?.trim())&&new Set(items.map(i=>i.slot)).size===5}
function buildPayload(records, dayKey) {
  const rows = readyRows(records).filter(r => String(r.DATE || '').trim() === dayKey).sort((a, b) => Number(a.SLOT || 0) - Number(b.SLOT || 0));
  const items = rows.map(r => ({
    slot: Number(r.SLOT || 0),
    id: String(r.PACKAGE_ID || ''),
    situation: `${String(r.PERSONA_NAME || '')} · ${String(r.TITLE || '')}`,
    dry: { title: String(r.TITLE || ''), body: String(r.BODY || '') },
    devotion: { title: String(r.TITLE || ''), body: String(r.BODY || '') },
    merged: String(r.BODY || ''),
    audio: {},
    tags: String(r.TAGS || '').split(',').map(v => v.trim()).filter(Boolean),
    status: String(r.RUNTIME_STATE || ''),
    bible: { ref: String(r.BIBLE_REF || ''), text: String(r.BIBLE_TEXT || '') },
    youtube: String(r.YOUTUBE_SCRIPT || ''),
    createdAt: String(r.UPDATED_AT || '')
  }));
  return { success: true, dayKey, items, updatedAt: new Date().toISOString(), meta: { source: 'CANONICAL_SHEET_GVIZ_SERVER_ONLY', target: 5, produced: items.length, publishMode: 'DRAFT_ONLY', complete: completeDaily5(items), audioGeneration: 'DISABLED', contentDay: dayKey } };
}


const PROVERBS_APPROVED = 'B365_CUSTOM_ORIGINAL_APPROVED_V1';
const PROVERBS_HEADERS = ['SERIES_ID','DATE_KEY','TITLE_KO','BOOK_CODE','CHAPTER','VERSE_FROM','VERSE_TO','VERSE_REF_KO','VERSE_TEXT_KO','BODY_KO','QUESTION_KO','ACTION_KO','SOURCE_TYPE','ACTIVE'];
async function loadProverbsRecords() {
  // Explicit owner-authorized, output-only CSV feed. Never expose the library or raw photo sheets.
  const configured = String(process.env.BIBLE365_PROVERBS_PUBLISHED_CSV_URL || '').trim();
  if (!configured) throw new Error('PROVERBS_PUBLISHED_FEED_NOT_CONFIGURED');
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
  if (!PROVERBS_HEADERS.every(h => headers.filter(x => x === h).length === 1)) throw new Error('PROVERBS_FEED_SCHEMA_MISMATCH');
  return rows.map(values => Object.fromEntries(headers.map((h,i) => [h, values[i] || ''])));
}
function buildProverbsPayload(records, requested, today) {
  const active = records.filter(r => r.ACTIVE === 'Y' && r.SOURCE_TYPE === PROVERBS_APPROVED && validDay(r.DATE_KEY) && r.DATE_KEY <= today);
  const dayKey = requested === 'latest' ? active.map(r => r.DATE_KEY).sort().pop() || today : requested;
  const matched = active.filter(r => r.DATE_KEY === dayKey);
  if (matched.length !== 1) return {success:true, ready:false, dayKey, article:null, reason:matched.length ? 'DUPLICATE_PUBLICATION_DAY' : 'NO_APPROVED_ARTICLE'};
  const r = matched[0];
  const chapter = Number(r.CHAPTER), from = Number(r.VERSE_FROM), to = Number(r.VERSE_TO);
  if (!r.SERIES_ID?.trim() || active.filter(x => x.SERIES_ID === r.SERIES_ID).length !== 1 || r.BOOK_CODE !== 'PRO' || !Number.isInteger(chapter) || chapter<1 || chapter>31 || !Number.isInteger(from) || !Number.isInteger(to) || from<1 || to<from || to>[33,22,35,27,23,35,27,36,18,32,31,28,25,35,33,33,28,24,29,30,31,29,35,34,28,28,27,28,27,33,31][chapter-1] || r.VERSE_REF_KO !== `잠언 ${chapter}:${from}${to===from?'':'-'+to}` || ![r.TITLE_KO,r.VERSE_REF_KO,r.VERSE_TEXT_KO,r.BODY_KO,r.QUESTION_KO,r.ACTION_KO].every(v=>typeof v==='string'&&v.trim()) || !r.VERSE_TEXT_KO.startsWith('말씀 요지(직접 인용 아님):')) return {success:true,ready:false,dayKey,article:null,reason:'INVALID_APPROVED_ARTICLE'};
  return {success:true,ready:true,dayKey,article:{id:r.SERIES_ID,title:r.TITLE_KO,reference:r.VERSE_REF_KO,scripture:r.VERSE_TEXT_KO,body:r.BODY_KO,question:r.QUESTION_KO,action:r.ACTION_KO},audioGeneration:'DISABLED'};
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
}export default async function handler(req, res) {
  const q = req.query || {};
  const callback = typeof q.callback === 'string' ? q.callback : '';
  try {
    const requestedType = String(q.type || 'daily5_today').toLowerCase();
    if (requestedType.startsWith('proverbs_')) {
      const today = seoulDay();
      const requested = requestedType === 'proverbs_today' ? today : requestedType === 'proverbs_latest' ? 'latest' : requestedType === 'proverbs_day' ? String(q.dayKey || '') : '';
      if (!requested || (requested !== 'latest' && (!validDay(requested) || requested > today))) return send(res, '', 400, {success:false,ready:false,article:null,error:'INVALID_PROVERBS_REQUEST'});
      return send(res, '', 200, buildProverbsPayload(await loadProverbsRecords(), requested, today));
    }
    const records = await loadRecords();
    if (String(q.ping || '') === '1') {
      const dayKey = seoulDay();
      const payload = buildPayload(records, dayKey);
      return send(res, callback, 200, { success: true, ok: completeDaily5(payload.items), dayKey, produced: payload.items.length });
    }
    const type = String(q.type || 'daily5_today').toLowerCase();
    let dayKey;
    if (type === 'daily5_today') dayKey = seoulDay();
    else if (type === 'daily5_latest') dayKey = latestDay(records);
    else if (type === 'daily5_day') dayKey = String(q.dayKey || q.date || '');
    else if (type === 'daily5_health') {
      const today = seoulDay();
      const payload = buildPayload(records, today);
      return send(res, callback, 200, { success: true, ok: completeDaily5(payload.items), dayKey: today, produced: payload.items.length, ready: completeDaily5(payload.items) });
    } else return send(res, callback, 400, { success: false, error: 'UNSUPPORTED_READ_TYPE' });
    if (!validDay(dayKey) || dayKey > seoulDay()) return send(res, callback, 400, { success: false, error: 'INVALID_DAY_KEY', items: [] });
    return send(res, callback, 200, buildPayload(records, dayKey));
  } catch (error) {
    return send(res, callback, 503, { success: false, error: String(error?.message || error), items: [] });
  }
}
