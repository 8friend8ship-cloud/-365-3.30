import {canonicalTable} from './source.js';

function fileId(row, lang) {
  const column=row['AUDIO_FILE_ID_'+lang] || (row.LANG?.toUpperCase()===lang && row.AUDIO_FILE_ID);
  const value=String(column||'').trim();
  if (/^[\w-]{10,160}$/.test(value)) return value;
  const url=row['AUDIO_URL_'+lang] || (row.LANG?.toUpperCase()===lang && row.AUDIO_URL);
  if (url) {
    try {
      const u=new URL(url);
      if (u.protocol==='https:' && u.hostname==='drive.google.com') {
        const id=u.searchParams.get('id') || u.pathname.match(/\/file\/d\/([\w-]+)/)?.[1];
        if (/^[\w-]{10,160}$/.test(id||'')) return id;
      }
    } catch { /* unmappable asset */ }
  }
  return '';
}

export async function audioInventory(track) {
  if (track==='A') return [await canonicalTable('audioA')];
  return Promise.all(['audioB','deliveryB','packageB'].map(canonicalTable));
}
export function audioFor(tables, id, day, ref, lang) {
  const files=new Set(); let unmapped=false;
  for (const table of tables) for (const row of table) {
    if (row.DATE_KEY!==day || row.VERSE_REF_KO!==ref || /HOLD|REJECT|FAIL|RETIRED/i.test(row.STATUS||'')) continue;
    let payload={};
    if (row.PAYLOAD_JSON) { try { payload=JSON.parse(row.PAYLOAD_JSON); } catch {unmapped=true;continue;} }
    if (!payload || typeof payload!=='object') continue;
    if (![row.SERIES_ID,row.PACKAGE_ID,payload.SERIES_ID,payload.PACKAGE_ID].includes(id)) continue;
    const value=fileId(row,lang)||fileId(payload,lang);
    if (value) files.add(value);
    else if (row['AUDIO_URL_'+lang] || row['AUDIO_FILE_ID_'+lang] || (row.LANG?.toUpperCase()===lang && (row.AUDIO_URL||row.AUDIO_FILE_ID))) unmapped=true;
  }
  if (files.size===1) return {state:'READY',file:[...files][0]};
  return {state:files.size>1||unmapped?'AUDIO_MAPPING_ERROR':'ASSET_MISSING'};
}
export function audioPath(track,id,day,lang='KO') {
  return '/api/bible365/audio?'+new URLSearchParams({track,article:id,day,lang}).toString();
}
