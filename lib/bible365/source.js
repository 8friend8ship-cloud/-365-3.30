export function parseCsv(text) {
  const rows = [];
  let row = [], cell = '', quoted = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (ch === '"') {
      if (quoted && text[i + 1] === '"') { cell += '"'; i++; }
      else quoted = !quoted;
    } else if (!quoted && ch === ',') { row.push(cell); cell = ''; }
    else if (!quoted && ch === '\n') { row.push(cell.replace(/\r$/, '')); rows.push(row); row = []; cell = ''; }
    else cell += ch;
  }
  if (quoted) throw Error('PARSE_ERROR');
  if (cell || row.length) { row.push(cell.replace(/\r$/, '')); rows.push(row); }
  return rows.filter(r => r.some(Boolean));
}

const tables = {
  daily: ['BIBLE365_SPREADSHEET_ID','성경365_일일5_Front_Bridge',['DATE','SLOT','PACKAGE_ID','READY_YN','RUNTIME_STATE','BODY']],
  proverbs: ['BIBLE365_LIBRARY_SPREADSHEET_ID','잠언365_Output',['SERIES_ID','DATE_KEY','SOURCE_TYPE','ACTIVE','BODY_KO']],
  audioA: ['BIBLE365_LIBRARY_SPREADSHEET_ID','성경365_Audio_Delivery',['DATE_KEY','PACKAGE_ID','AUDIO_FILE_ID_KO']],
  audioB: ['BIBLE365_LIBRARY_SPREADSHEET_ID','잠언365_Audio',['SERIES_ID','DATE_KEY','LANG','AUDIO_FILE_ID','STATUS']],
  deliveryB: ['BIBLE365_LIBRARY_SPREADSHEET_ID','잠언365_Audio_Delivery',['DATE_KEY','VERSE_REF_KO','PAYLOAD_JSON','STATUS']],
  packageB: ['BIBLE365_LIBRARY_SPREADSHEET_ID','잠언365_존슨_패키지',['DATE_KEY','PACKAGE_ID','AUDIO_FILE_ID_KO']]
};
export async function canonicalTable(name) {
  const [env, tab, required] = tables[name];
  const id = process.env[env]?.trim();
  if (!id) throw Error('ENV_MISSING');
  const url = new URL('https://docs.google.com/spreadsheets/d/'+encodeURIComponent(id)+'/gviz/tq');
  url.search = new URLSearchParams({tqx:'out:csv',sheet:tab,headers:'1'}).toString();
  const res = await fetch(url, {cache:'no-store',signal:AbortSignal.timeout(9000)});
  if (!res.ok) throw Error('UPSTREAM_'+res.status);
  if (!res.headers.get('content-type')?.includes('csv')) throw Error(res.url.includes('accounts.google')?'UPSTREAM_401':'PARSE_ERROR');
  const rows = parseCsv(await res.text());
  const headers = (rows.shift()||[]).map(h=>h.trim().replace(/^\uFEFF/,''));
  if (!required.every(h=>headers.filter(x=>x===h).length===1)) throw Error('PARSE_ERROR');
  return rows.map(row=>Object.fromEntries(headers.map((h,i)=>[h,row[i]||''])));
}

export function diagnostic(err) {
  const msg=String(err?.message || '');
  if (/^(UPSTREAM_\d{3}|ENV_MISSING|PARSE_ERROR|EMPTY_FEED|ASSET_MISSING|AUDIO_MAPPING_ERROR)$/.test(msg)) return msg;
  return /SCHEMA/.test(msg) ? 'PARSE_ERROR' : 'SOURCE_UNAVAILABLE';
}
