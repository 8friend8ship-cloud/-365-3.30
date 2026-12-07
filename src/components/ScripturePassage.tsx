import {originalPassage} from '../services/verifiedPassages.mjs';
export default function ScripturePassage({reference,summary}:{reference:string;summary?:string}){
 const original=originalPassage(reference);
 return <section aria-label="성경 본문과 말씀 요지">
   {original ? <><blockquote translate="no" data-scripture-original="KOROLD" className="whitespace-pre-line">{original.items.map(v=>(original.items.length>1?v.verse+' ':'')+v.text).join('\n')}</blockquote><p className="reading-meta"><a href={original.sourceUrl} target="_blank" rel="noreferrer">1910년 한국어 성경 · 원문 출처</a></p></> : <p className="reading-meta" role="status">검증된 성경 원문을 아직 연결하지 못했습니다.</p>}
   {summary && <div className="mt-3"><p className="reading-meta font-medium">말씀 요지</p><p>{summary.replace(/^말씀 요지\s*(?:\([^)]*\))?\s*:\s*/,'')}</p></div>}
 </section>;
}
