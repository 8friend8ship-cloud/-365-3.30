import {diagnostic} from '../../lib/bible365/source.js';
import {audioInventory} from '../../lib/bible365/audio.js';
import {todayKey,buildPayload,buildProverbsPayload,loadRecords,loadProverbsRecords} from './engine.js';

async function inspect(track, today) {
  try {
    const {records:rows,hold} = track==='A' ? await loadRecords() : {records:await loadProverbsRecords(),hold:''};
    const dayKey = track === 'A' ? today : today.slice(5);
    const todayRows = rows.filter(row => (track === 'A' ? row.DATE : row.DATE_KEY) === dayKey).length;
    if (track === 'B') {
      const result = buildProverbsPayload(rows, dayKey, today);
      return {code:result.code,rows:rows.length,todayRows,ready:Number(result.ready)};
    }
    const ready = buildPayload(rows, today).items.length;
    return {code:hold || (ready?'READY':todayRows?'APPROVAL_HOLD':'EMPTY_ROWS'),rows:rows.length,todayRows,ready};
  } catch(e) {return {code:diagnostic(e)};}
}

export default async function handler(req,res) {
  const today=todayKey();
  const [A,B,audio]=await Promise.all([inspect('A',today),inspect('B',today), (async()=>{
    try {
      const tables=await audioInventory('B');
      const counts=tables.map(t=>t.length);
      return {track:'B',code:counts.some(Boolean)?'ARTICLE_MATCH_REQUIRED':'ASSET_MISSING',audioRows:counts[0],deliveryRows:counts[1],packageRows:counts[2],audioTextIsMedia:false};
    } catch(e){return {track:'B',code:diagnostic(e)};}
  })()]);
  res.setHeader('Cache-Control','private, no-store');res.status(200).json({day:today,tracks:{A,B},audio,previewManuscripts:process.env.VERCEL_ENV==='preview'&&Boolean(process.env.BIBLE365_REVIEW_SNAPSHOT)});
}
