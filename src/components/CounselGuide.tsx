import {useState, type FormEvent} from 'react';
import {topics,topicById} from '../services/counselTopics';
import {classifyReflection,reflectionSteps} from '../services/reflectiveDialogue.mjs';
export default function CounselGuide({externalUrl}:{externalUrl:string}){
 const [selected,setSelected]=useState(''),[unsafe,setUnsafe]=useState(false);
 const [question,setQuestion]=useState(''),[stage,setStage]=useState(0),[notice,setNotice]=useState('');
 const [health,setHealth]=useState(''),[busy,setBusy]=useState(false);
 const t=topicById(selected);
 const choose=(id:string)=>{setSelected(id);setStage(0);setNotice('');setQuestion('')};
 const submit=(e:FormEvent)=>{e.preventDefault();const r=classifyReflection(question,selected);setQuestion('');setStage(0);
  if(r.kind==='safety'){setUnsafe(true);setSelected('');setNotice('');return}
  if(r.kind==='topic'){setSelected(r.topicId);setNotice('');return}
  setSelected('');setNotice('상황을 한 가지 주제로 분류하기 어렵습니다. 아래에서 가까운 주제를 골라 주세요.');
 };
 const check=async()=>{setBusy(true);try{const r=await fetch('/api/bible365/counsel?type=counsel_health',{cache:'no-store'});const v=await r.json();setHealth(v.runtimeBound===true?'서버 연결 확인 필요':'현재 개인 상담 서버는 연결되지 않았습니다.')}catch{setHealth('현재 개인 상담 서버를 확인할 수 없습니다.')}finally{setBusy(false)}};
 return <section className="reading" aria-label="말씀 대화 안내">
 <h1>시온 말씀 대화 안내</h1>
 <p>상황을 살펴보고 말씀과 작은 실천을 함께 정리해 보세요.</p>
 <p className="reading-meta">기기 안의 주제별 규칙을 사용하는 묵상 안내입니다. 질문은 서버로 전송하거나 저장하지 않습니다. 전문 상담과 치료는 별도로 받으세요.</p>
 <label className="flex gap-2 my-3"><input type="checkbox" checked={unsafe} onChange={e=>{setUnsafe(e.target.checked);choose('')}}/>지금 안전이 위협받거나 즉각적인 도움이 필요합니다.</label>
 {unsafe?<div role="alert" className="rounded-xl border p-4"><h2>안전과 도움을 먼저 확보하세요</h2><p>가능하면 안전한 곳으로 이동하고 믿을 수 있는 사람에게 알려 주세요. 한국에서는 긴급 상황에 112 또는 119, 자살 위기 상담에 109를 이용할 수 있습니다. 다른 국가에서는 현지 긴급전화에 연락하세요.</p></div>:<>
 <form onSubmit={submit} className="my-4"><label htmlFor="local-reflection">마음에 걸리는 상황을 적어 보세요</label>
 <textarea id="local-reflection" className="block w-full rounded-xl border p-3 my-2" maxLength={500} autoComplete="off" value={question} onChange={e=>setQuestion(e.target.value)} placeholder="예를 들어 가족과 대화할 때 걱정돼요"/>
 <button type="submit" disabled={!question.trim()} className="rounded-xl border p-3">말씀 안내 보기</button></form>
 {notice&&<p role="status">{notice}</p>}
 <div className="grid grid-cols-2 gap-2">{topics.map(x=><button type="button" key={x.id} className="rounded-xl border p-3 text-sm" aria-pressed={selected===x.id} onClick={()=>choose(x.id)}>{x.title}</button>)}</div>
 {t&&<article aria-live="polite" className="mt-4 rounded-xl border p-4"><h2>{t.title} 말씀 대화</h2>
 <p>함께 읽을 성경 구절: {t.ref}</p><p className="reading-meta">앞뒤 본문의 문맥도 함께 읽어 보세요.</p>
 {stage===0&&<><h3>먼저 살펴볼 질문</h3><p>{t.prompt}</p></>}
 {stage===1&&<><h3>조금 더 살펴보기</h3><p>{reflectionSteps[t.id]}</p></>}
 {stage===2&&<><h3>오늘의 작은 실천</h3><p>{t.action}</p></>}
 <div className="flex gap-2 my-3"><button type="button" className="rounded-xl border p-2" onClick={()=>setStage((stage+1)%3)}>{stage===2?'처음 질문으로':'다음 안내'}</button><a href="#b365-scripture">성경 읽기</a></div>
 </article>}
 </>}
 <button type="button" disabled={busy} onClick={check}>상담 서버 상태 확인</button>{health&&<p role="status">{health}</p>}
 {externalUrl&&!unsafe&&<p><a href={externalUrl} target="_blank" rel="noreferrer">별도 묵상 도우미 열기</a> · 외부 서비스에는 별도의 개인정보 처리 기준이 적용됩니다.</p>}
 </section>
}
