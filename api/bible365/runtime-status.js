import {diagnostic} from '../../lib/bible365/source.js';
import {audioInventory} from '../../lib/bible365/audio.js';
import {todayKey,buildPayload,buildProverbsPayload,loadRecords,loadProverbsRecords} from './engine.js';

async function inspect(track, today) {
  try {
    const {records:rows,hold} = track==='A' ? await loadRecords() : {records:await loadProverbsRecords(),hold:''};
    const todayRows=rows.filter(r=>(r.DATE||r.DATE_KEY)===today);
    const ready=track==='A'?buildPayload(rows,today).items.length:Number(buildProverbsPayload(rows,today,today).ready);
    return {code:hold || (ready?'READY':todayRows.length?'APPROVAL_HOLD':'EMPTY_ROWS'),rows:rows.length,todayRows:todayRows.length,ready};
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
