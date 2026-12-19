import {useEffect,useState} from 'react';
import {originalPassage,loadOriginalPassage,type OriginalPassage} from '../services/verifiedPassages.mjs';
export default function ScripturePassage({reference,summary}:{reference:string;summary?:string}){
 const fixed=originalPassage(reference);
 const [loaded,setLoaded]=useState<{reference:string;value:OriginalPassage|null}|null>(null);
 useEffect(()=>{
  if(originalPassage(reference))return;
  let active=true;
  loadOriginalPassage(reference).then(value=>{if(active)setLoaded({reference,value});}).catch(()=>{if(active)setLoaded({reference,value:null});});
  return ()=>{active=false;};
 },[reference]);
 const original=fixed||(loaded?.reference===reference?loaded.value:null);
 const pending=!fixed&&loaded?.reference!==reference;
 const multipleChapters=original&&new Set(original.items.map(v=>v.chapter)).size>1;
 return <section aria-label="성경 본문과 말씀 요지">
   {original ? <><blockquote lang="ko" translate="yes" data-scripture-original="KOROLD" className="whitespace-pre-line">{original.items.map(v=>(multipleChapters?v.chapter+':'+v.verse+' ':original.items.length>1?v.verse+' ':'')+v.text).join('\n')}</blockquote><p className="reading-meta"><a href={original.sourceUrl} target="_blank" rel="noreferrer">1910년 한국어 성경 · 원문 출처</a></p></> : <p className="reading-meta" role="status">{pending?'성경 원문을 불러오는 중입니다.':'검증된 성경 원문을 아직 연결하지 못했습니다.'}</p>}
   {summary && <div className="mt-3"><p className="reading-meta font-medium">말씀 요지</p><p>{summary.replace(/^말씀 요지\s*(?:\([^)]*\))?\s*:\s*/,'')}</p></div>}
 </section>;
}
