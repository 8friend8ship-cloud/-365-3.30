import {useState} from 'react';
import {topics,topicById} from '../services/counselTopics';
export default function CounselGuide({externalUrl}:{externalUrl:string}){
 const [selected,setSelected]=useState(''),[unsafe,setUnsafe]=useState(false),[health,setHealth]=useState(''),[busy,setBusy]=useState(false);
 const t=topicById(selected);
 const check=async()=>{setBusy(true);try{const r=await fetch('/api/bible365/counsel?type=counsel_health',{cache:'no-store'});const v=await r.json();setHealth(v.runtimeBound===true?'서버 연결 확인 필요':'현재 개인 상담 서버는 연결되지 않았습니다.')}catch{setHealth('현재 개인 상담 서버를 확인할 수 없습니다.')}finally{setBusy(false)}};
 return <section className="reading" aria-label="말씀 상담">
 <h1>말씀 상담</h1><p>상황을 선택하고 말씀을 읽기 전 생각해 볼 질문을 확인하세요.</p>
 <p className="reading-meta">일반적인 묵상 안내이며 개인 맞춤 상담이나 전문 치료가 아닙니다. 선택 내용은 서버로 전송하거나 저장하지 않습니다.</p>
 <label className="flex gap-2 my-3"><input type="checkbox" checked={unsafe} onChange={e=>{setUnsafe(e.target.checked);setSelected('')}}/>지금 안전이 위협받거나 즉각적인 도움이 필요합니다.</label>
 {unsafe?<div role="alert" className="rounded-xl border p-4"><h2>안전과 도움을 먼저 확보하세요</h2><p>위험한 상황에서는 묵상보다 안전이 우선입니다. 한국에서는 긴급 상황에 112 또는 119로 연락하고, 자살 위기 상담은 109를 이용할 수 있습니다. 다른 국가에서는 현지 긴급전화나 위기 지원 서비스를 이용하세요. 믿을 수 있는 사람에게 현재 상황을 알려 주세요.</p></div>:<>
 <div className="grid grid-cols-2 gap-2">{topics.map(x=><button key={x.id} className="rounded-xl border p-3 text-sm" aria-pressed={selected===x.id} onClick={()=>setSelected(x.id)}>{x.title}</button>)}</div>
 {t&&<article className="mt-4 rounded-xl border p-4"><h2>{t.title} 묵상 안내</h2><p>함께 읽을 성경 구절: {t.ref}</p><p className="reading-meta">성경 본문의 문맥을 먼저 읽어 보세요.</p><h3>생각할 질문</h3><p>{t.prompt}</p><h3>오늘의 작은 실천</h3><p>{t.action}</p><a href="#b365-scripture">성경 읽기</a></article>}
 </>}
 <p className="reading-meta">개인 질문을 입력하거나 전송하는 기능은 정본 상담 서버가 검증된 뒤 제공됩니다.</p>
 <button disabled={busy} onClick={check}>상담 서버 상태 확인</button>{health&&<p role="status">{health}</p>}
 {externalUrl&&!unsafe&&<p><a href={externalUrl} target="_blank" rel="noreferrer">별도 묵상 도우미 열기</a> · 외부 서비스에는 별도의 개인정보 처리 기준이 적용됩니다.</p>}
 </section>
}
