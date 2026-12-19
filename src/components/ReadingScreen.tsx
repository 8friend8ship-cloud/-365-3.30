import {cleanDuplicateText} from '../services/textQuality.mjs';
import ScripturePassage from './ScripturePassage';
import { useEffect, useState } from 'react';
import { isOwnerPreview, loadReadings, loadProverbsHistory, type HistoryEntry, type ReadingSet, type Track } from '../services/reading';
import { PublicReadingActions } from './HabitHub';

const kstToday = () => {
  const parts = Object.fromEntries(new Intl.DateTimeFormat('en-US', {
    timeZone: 'Asia/Seoul', year: 'numeric', month: '2-digit', day: '2-digit',
  }).formatToParts(new Date()).map(p => [p.type, p.value]));
  return parts.year + '-' + parts.month + '-' + parts.day;
};
const shiftDay = (day: string, amount: number) => {
  const date = new Date(day + 'T00:00:00Z');
  date.setUTCDate(date.getUTCDate() + amount);
  return date.toISOString().slice(0, 10);
};

export default function ReadingScreen({ track, search = false, initialMode = 'today' }: {track: Track; search?: boolean; initialMode?: 'today'|'latest'}) {
  const [mode, setMode] = useState<'today'|'latest'|'day'>(initialMode);
  const [historyOpen,setHistoryOpen]=useState(false);
  const [historyEntries,setHistoryEntries]=useState<HistoryEntry[]>([]);
  const [historyState,setHistoryState]=useState<'loading'|'ready'|'error'>('loading');
  const [selectedDay,setSelectedDay]=useState('');
  const [historyDate,setHistoryDate]=useState(kstToday);
  const [month,setMonth]=useState('');
  useEffect(()=>{
    if(track!=='B'||!historyOpen||isOwnerPreview())return;
    const c=new AbortController();setHistoryState('loading');
    loadProverbsHistory(c.signal).then(x=>{if(c.signal.aborted)return;setHistoryEntries(x);setHistoryState('ready')}).catch(()=>{if(!c.signal.aborted)setHistoryState('error')});
    return ()=>c.abort();
  },[track,historyOpen]);
  const [query, setQuery] = useState('');
  const [index, setIndex] = useState(0);
  const [attempt, setAttempt] = useState(0);
  const [data, setData] = useState<ReadingSet | null>(null);
  const [error, setError] = useState('');
  useEffect(() => {
    let closed = false;
    let controller: AbortController | null = null;
    let lastCheck = 0;
    let lastDay = '';
    setData(null); setError(''); setIndex(0);
    const refresh = async (initial = false) => {
      if (closed || controller || (!initial && document.hidden)) return;
      lastCheck = Date.now();
      const request = new AbortController();
      controller = request;
      try {
        const result = await loadReadings(track, mode, request.signal, selectedDay);
        if (closed || request.signal.aborted) return;
        if (lastDay !== result.date) setIndex(0);
        else setIndex(i => Math.min(i, Math.max(0, result.articles.length - 1)));
        lastDay = result.date;
        setData(result); setError('');
      } catch (e) {
        if (closed || request.signal.aborted) return;
        setData(null);
        const message = e instanceof Error ? e.message : '';
        setError(['ENV_MISSING','PARSE_ERROR','UPSTREAM_401','UPSTREAM_404'].includes(message)?message:'SOURCE_UNAVAILABLE');
      } finally { if (controller === request) controller = null; }
    };
    const resume = () => {
      if (!document.hidden && Date.now() - lastCheck >= 60000) void refresh();
    };
    void refresh(true);
    const owner = isOwnerPreview();
    const timer = owner ? undefined : window.setInterval(resume, 300000);
    if (!owner) {
      window.addEventListener('focus', resume);
      document.addEventListener('visibilitychange', resume);
    }
    return () => {
      closed = true; controller?.abort();
      if (timer !== undefined) window.clearInterval(timer);
      window.removeEventListener('focus', resume);
      document.removeEventListener('visibilitychange', resume);
    };
  }, [track, mode, attempt, selectedDay]);
  const label = track === 'A' ? '성경365' : '잠언365';
  const items = data?.articles.filter(a => !search || (a.title + ' ' + a.reference + ' ' + a.body).includes(query.trim())) || [];
  const article = items[index];
  const choose = (i: number) => { setIndex(i); window.scrollTo(0, 0); };
  return <section className="reading" aria-label={label + ' 읽기'}>
    <p className="reading-meta">{label} · {isOwnerPreview() ? '비공개 원고' : mode === 'today' ? '오늘의 글' : mode === 'day' ? '지난 말씀' : '최근 발행글'}{data?.date && ' · ' + data.date}</p>
    {search && <label>본문 검색<input type="search" value={query} onChange={e=>{setQuery(e.target.value); setIndex(0)}} placeholder="제목, 본문 또는 성경 구절" /></label>}
    {!isOwnerPreview() && <div className="reading-tools">{(['today','latest'] as const).map(m=><button key={m} aria-pressed={mode===m} onClick={()=>{setHistoryOpen(false);setMode(m)}}>{m==='today'?'오늘':'최근 발행글'}</button>)}<button aria-expanded={historyOpen} onClick={()=>{if(track==='A'&&!historyOpen)setHistoryDate(mode==='day'?selectedDay:kstToday());setHistoryOpen(v=>!v)}}>지난 말씀</button></div>}
    {track==='A'&&historyOpen&&!isOwnerPreview()&&<section aria-label="성경365 날짜별 말씀" className="my-4 rounded-xl border p-3">
      <h2 className="text-base font-semibold">날짜별 지난 말씀</h2>
      <form onSubmit={e=>{e.preventDefault();if(historyDate>='2026-01-01'&&historyDate<=kstToday()){setSelectedDay(historyDate);setMode('day');setHistoryOpen(false)}}}>
        <label>날짜 선택<input className="block w-full rounded-lg border p-2" type="date" min="2026-01-01" max={kstToday()} required value={historyDate} onChange={e=>setHistoryDate(e.target.value)}/></label>
        <button className="mt-2 rounded-lg border px-3 py-2" type="submit" disabled={!historyDate||historyDate<'2026-01-01'||historyDate>kstToday()}>선택한 날짜 읽기</button>
      </form>
    </section>}
    {track==='B'&&historyOpen&&!isOwnerPreview()&&<section aria-label="잠언365 날짜별 발행 목록" className="my-4 rounded-xl border p-3">
      <h2 className="text-base font-semibold">날짜별 지난 말씀</h2>
      <label>월 선택<select className="w-full rounded-lg border p-2" value={month} onChange={e=>setMonth(e.target.value)}><option value="">전체 월</option>{Array.from({length:12},(_,i)=>String(i+1).padStart(2,'0')).map(m=><option key={m} value={m}>{Number(m)}월</option>)}</select></label>
      {historyState==='loading'?<p role="status">목록을 불러오는 중입니다.</p>:historyState==='error'?<p role="status">목록을 불러오지 못했습니다. 다시 열어 주세요.</p>:<>
        <p className="reading-meta">공개된 원고 {historyEntries.length}편</p>
        {historyEntries.filter(x=>!month||x.dayKey.startsWith(month+'-')).length===0&&<p>선택한 월의 공개 원고가 없습니다.</p>}
        <div className="grid gap-2">{historyEntries.filter(x=>!month||x.dayKey.startsWith(month+'-')).map(x=><button className="rounded-lg border p-2 text-left" key={x.dayKey} aria-pressed={mode==='day'&&selectedDay===x.dayKey} onClick={()=>{setSelectedDay(x.dayKey);setMode('day');setHistoryOpen(false)}}>{Number(x.dayKey.slice(0,2))}월 {Number(x.dayKey.slice(3))}일 · {x.title}<span className="block text-sm">{x.reference}</span></button>)}</div>
      </>}
    </section>}
    {track==='B'&&mode==='day'&&historyEntries.length>0&&<nav className="reading-tools" aria-label="지난 말씀 이동">
      <button disabled={!historyEntries[historyEntries.findIndex(x=>x.dayKey===selectedDay)+1]} onClick={()=>{const next=historyEntries[historyEntries.findIndex(x=>x.dayKey===selectedDay)+1];if(next)setSelectedDay(next.dayKey)}}>이전 글</button>
      <button disabled={historyEntries.findIndex(x=>x.dayKey===selectedDay)<=0} onClick={()=>{const next=historyEntries[historyEntries.findIndex(x=>x.dayKey===selectedDay)-1];if(next)setSelectedDay(next.dayKey)}}>다음 글</button>
    </nav>}
    {track==='A'&&mode==='day'&&selectedDay&&!isOwnerPreview()&&<nav className="reading-tools" aria-label="성경365 날짜 이동">
      <button disabled={selectedDay<='2026-01-01'} onClick={()=>setSelectedDay(d=>shiftDay(d,-1))}>이전 날짜</button>
      <button disabled={selectedDay>=kstToday()} onClick={()=>setSelectedDay(d=>shiftDay(d,1))}>다음 날짜</button>
    </nav>}
    {error ? <p role="status">글을 불러오지 못했습니다. 잠시 후 다시 시도해 주세요. <button onClick={()=>setAttempt(n=>n+1)}>다시 시도</button></p>
     : !data ? <p role="status">글을 불러오는 중입니다.</p>
     : !article ? <p role="status">{data.code === 'ENV_MISSING' ? '발행된 글을 연결하고 있습니다.' : query ? '검색 결과가 없습니다.' : mode === 'today' ? '오늘 공개된 글이 아직 없습니다.' : mode==='day' ? '해당 날짜에 공개된 글이 없습니다.' : '최근 공개된 글이 없습니다.'} {!query && <button onClick={()=>setAttempt(n=>n+1)}>다시 시도</button>}</p>
     : <>
      {items.length>1 && <nav aria-label="묵상 글 선택" className="reading-tools">{items.map((a,i)=><button key={a.id} aria-label={(i+1)+'번째 글'} aria-pressed={i===index} onClick={()=>choose(i)}>{i+1}</button>)}</nav>}
      <article data-reading-id={article.id}>
        <h1>{article.title}</h1>
        <p className="reference">{article.reference}</p>
        <ScripturePassage reference={article.reference} summary={article.scripture}/>
        {article.audioUrl ? <audio controls preload="none" aria-label="원고 듣기" src={article.audioUrl} /> :
          <p className="reading-meta">{data.privatePreview || article.audioStatus==='ASSET_MISSING'?'이 원고의 음원은 준비 중입니다.':'음원 연결을 확인할 수 없습니다.'}</p>}
        <div className="reading-body">{cleanDuplicateText(article.body)}</div>
        {article.question && <><h2>묵상 질문</h2><p>{article.question}</p></>}
        {article.action && <><h2>오늘의 실천</h2><p>{article.action}</p></>}
      </article>
      <div key={track+':'+article.id}><PublicReadingActions article={article} track={track} privatePreview={data.privatePreview}/></div>
    </>}
  </section>;
}
