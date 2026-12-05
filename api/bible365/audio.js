import {Readable} from 'node:stream';
import {pipeline} from 'node:stream/promises';
import {diagnostic} from '../../lib/bible365/source.js';
import {audioInventory,audioFor} from '../../lib/bible365/audio.js';
import {approvedArticle} from './engine.js';

export default async function handler(req,res) {
  res.setHeader('Cache-Control','private, no-store');
  const {track,article,day,lang='KO'}=req.query||{};
  if (!['A','B'].includes(track)||typeof article!=='string'||!article||article.length>200||!/^\d{4}-\d{2}-\d{2}$/.test(day||'')||!['KO','EN','JP','CN','DE','ES','HI'].includes(lang)) return res.status(400).json({code:'ARTICLE_REQUIRED'});
  try {
    const document=await approvedArticle(track,day,article);
    if (!document) return res.status(404).json({code:'NO_APPROVED_ARTICLE'});
    const audio=audioFor(await audioInventory(track),article,day,document.reference,lang);
    if (audio.state!=='READY') return res.status(audio.state==='ASSET_MISSING'?404:422).json({code:audio.state});
    const headers={};
    if (/^bytes=\d*-\d*$/.test(req.headers.range||'')) headers.Range=req.headers.range;
    const upstream=await fetch('https://drive.usercontent.google.com/download?export=download&id='+encodeURIComponent(audio.file),{headers,signal:AbortSignal.timeout(25000)});
    if (!upstream.ok) throw Error('UPSTREAM_'+upstream.status);
    const mime=upstream.headers.get('content-type')?.split(';')[0]||'';
    if (!/^audio\/(mpeg|mp3|wav|x-wav|ogg|mp4|aac|webm|flac)$/.test(mime)) return res.status(502).json({code:'AUDIO_MAPPING_ERROR'});
    for (const header of ['content-type','content-length','accept-ranges','content-range']) {
      const value=upstream.headers.get(header); if (value) res.setHeader(header,value);
    }
    res.status(upstream.status);
    await pipeline(Readable.fromWeb(upstream.body),res);
  } catch(e) { if (!res.headersSent) res.status(502).json({code:diagnostic(e)}); }
}
