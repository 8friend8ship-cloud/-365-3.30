import {cleanDuplicateText} from '../services/textQuality.mjs';
import ScripturePassage from './ScripturePassage';
import {useState} from 'react';
import type {Reading,Track} from '../services/reading';
import {completedDays,isSaved,kstDay,legacyBookmarks,progressList,readJournal,saveJournal,savedList,streak,toggleProgress,toggleSaved,type Journal} from '../services/habits';
const button='rounded-xl border border-[#d8e1d6] bg-white px-4 py-3 text-sm font-medium';
export function PublicReadingActions({article,track,privatePreview}:{article:Reading;track:Track;privatePreview:boolean}){
 const [rev,bump]=useState(0),[error,setError]=useState('');
 if(privatePreview)return null;
 const today=kstDay();let saved=false,done=false;
 try{saved=isSaved(localStorage,track,article.id);done=progressList(localStorage).some(x=>x.track===track&&x.id===article.id&&x.date===today)}catch{}
 const run=(fn:()=>unknown)=>{try{fn();bump(rev+1);setError('')}catch{setError('기기 저장 공간을 확인해 주세요. 변경 사항을 저장하지 못했습니다.')}};
 return <section className="mt-5 space-y-3" aria-label="말씀 저장 및 읽기 기록"><div className="flex flex-wrap gap-2"><button className={button} aria-pressed={saved} onClick={()=>run(()=>toggleSaved(localStorage,track,article,false))}>{saved?'★ 저장됨':'☆ 나의 말씀에 저장'}</button><button className={button} aria-pressed={done} onClick={()=>run(()=>toggleProgress(localStorage,track,article.id,today,false))}>{done?'✓ 오늘 읽음':'오늘 읽기 완료'}</button><a className={button} href="#b365-journal">묵상 일기</a></div>{error&&<p role="alert">{error}</p>}</section>
}
export default function HabitHub({page}:{page:string}){
 const today=kstDay(),[date,setDate]=useState(today),[journal,setJournal]=useState(()=>readJournal(localStorage,today)),[msg,setMsg]=useState(''),[rev,bump]=useState(0),[open,setOpen]=useState(''),[hide,setHide]=useState(false);
 const saved=savedList(localStorage),days=completedDays(localStorage),progress=progressList(localStorage),legacy=legacyBookmarks(localStorage);
 const update=(key:keyof Journal,value:string)=>{const next={...journal,[key]:value};setJournal(next);try{saveJournal(localStorage,date,next);setMsg('이 기기에 저장되었습니다.')}catch{setMsg('저장하지 못했습니다. 기기 저장 공간을 확인해 주세요.')}};
 const routes=[['b365-journal','묵상 일기'],['b365-growth','신앙 성장'],['b365-saved','나의 말씀']];
 return <section className="reading" aria-label="나의 신앙 기록">
 <nav className="reading-tools">{routes.map(([id,label])=><a key={id} className={button} href={'#'+id} aria-current={page===id?'page':undefined}>{label}</a>)}</nav>
 <p className="reading-meta">개인 기록은 이 기기에만 저장되며 서버나 공개 시트로 전송하지 않습니다.</p>
 {page==='b365-journal'?<><h1>묵상 일기</h1><label>기록 날짜 <input type="date" value={date} max={today} onChange={e=>{if(e.target.value){setDate(e.target.value);setJournal(readJournal(localStorage,e.target.value));setMsg('')}}}/></label>
 {([['prayer','기도'],['gratitude','감사'],['action','실천']] as const).map(([key,label])=><label className="block mt-4 font-medium" key={key}>{label}<textarea className="block w-full min-h-24 rounded-xl border p-3 mt-2" value={journal[key]} onChange={e=>update(key,e.target.value)} placeholder={label+' 기록을 남겨 보세요.'}/></label>)}<p role="status">{msg}</p>
 <p className="reading-meta">이전 글별 메모는 삭제하지 않았습니다. 새 날짜별 일기와 별도로 보존됩니다.</p></>:
 page==='b365-growth'?<><h1>신앙 성장</h1><p>연속 읽기 {streak(localStorage,today)}일 · 기록된 날짜 {days.length}일</p><p>글별 읽기 완료 {progress.length}건</p><h2>최근 읽기 기록</h2>{days.length?days.slice(0,30).map(day=><p key={day}>{day} · {progress.filter(x=>x.date===day).length?progress.filter(x=>x.date===day).length+'편':'기존 완료 기록'}</p>):<p>아직 읽기 기록이 없습니다.</p>}<nav className="reading-tools growth-links" aria-label="말씀 읽기"><a className={button} href="#b365-daily5">성경365 읽기</a><a className={button} href="#proverbs365">잠언365 읽기</a></nav></>:
 page==='b365-saved'?<><h1>나의 말씀</h1>{!saved.length&&<p>저장된 공개 원고가 아직 없습니다. 발행된 글에서 저장 버튼을 눌러 주세요.</p>}{saved.map(a=>{const key=a.track+':'+a.id;return <article className="my-3 rounded-xl border p-4" key={key}><h2>{a.title}</h2><p>{a.reference}</p><div className="flex flex-wrap gap-2"><button className={button} onClick={()=>{setOpen(open===key?'':key);setHide(false)}}>{open===key?'닫기':'다시 읽기'}</button><button className={button} onClick={()=>{setOpen(key);setHide(true)}}>암송 연습</button><button className={button} onClick={()=>{try{toggleSaved(localStorage,a.track,a,false);bump(rev+1);setMsg('')}catch{setMsg('삭제하지 못했습니다.')}}}>저장 해제</button></div>{open===key&&<div className="mt-3">{hide?<><p>말씀을 기억해 보세요.</p><button className={button} onClick={()=>setHide(false)}>내용 보기</button></>:<><ScripturePassage reference={a.reference} summary={a.scripture}/><div className="reading-body">{cleanDuplicateText(a.body)}</div></>}</div>}</article>})}{legacy.length>0&&<p className="reading-meta">이전 북마크 ID {legacy.length}개는 보존됩니다. 이전 글은 공개 원고에서 다시 저장해야 본문을 오프라인 열람할 수 있습니다.</p>}<p role="status">{msg}</p></>:
 <><h1>MY</h1><p>기도와 감사, 읽기 기록, 저장한 말씀을 확인하세요.</p></>}
 </section>
}
