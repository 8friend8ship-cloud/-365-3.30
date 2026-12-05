import { useEffect, useState } from 'react';
import { isOwnerPreview, loadReadings, type ReadingSet, type Track } from '../services/reading';
import DailyHabitPanel from './DailyHabitPanel';

export default function ReadingScreen({ track, search = false, habits = false, initialMode = 'today' }: {track: Track; search?: boolean; habits?: boolean; initialMode?: 'today'|'latest'}) {
  const [mode, setMode] = useState(initialMode);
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
        const result = await loadReadings(track, mode, request.signal);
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
  }, [track, mode, attempt]);
  const label = track === 'A' ? '성경365' : '잠언365';
  const items = data?.articles.filter(a => !search || (a.title + ' ' + a.reference + ' ' + a.body).includes(query.trim())) || [];
  const article = items[index];
  const choose = (i: number) => { setIndex(i); window.scrollTo(0, 0); };
  return <section className="reading" aria-label={label + ' 읽기'}>
    <p className="reading-meta">{label} · {isOwnerPreview() ? '비공개 원고' : mode === 'today' ? '오늘의 글' : '최근 발행글'}{data?.date && ' · ' + data.date}</p>
    {search && <label>본문 검색<input type="search" value={query} onChange={e=>{setQuery(e.target.value); setIndex(0)}} placeholder="제목, 본문 또는 성경 구절" /></label>}
    {!isOwnerPreview() && <div className="reading-tools">{(['today','latest'] as const).map(m=><button key={m} aria-pressed={mode===m} onClick={()=>setMode(m)}>{m==='today'?'오늘':'최근 발행글'}</button>)}</div>}
    {error ? <p role="status">글 공급을 확인할 수 없습니다. <small>{error}</small> <button onClick={()=>setAttempt(n=>n+1)}>다시 시도</button></p>
     : !data ? <p role="status">글을 불러오는 중입니다.</p>
     : !article ? <p role="status">{query ? '검색 결과가 없습니다.' : '발행된 글이 아직 없습니다.'} {!query && <><small>{data.code || 'EMPTY_ROWS'}</small> <button onClick={()=>setAttempt(n=>n+1)}>다시 시도</button></>}</p>
     : <>
      {items.length>1 && <nav aria-label="묵상 글 선택" className="reading-tools">{items.map((a,i)=><button key={a.id} aria-label={(i+1)+'번째 글'} aria-pressed={i===index} onClick={()=>choose(i)}>{i+1}</button>)}</nav>}
      <article data-reading-id={article.id}>
        <h1>{article.title}</h1>
        <p className="reference">{article.reference}</p>
        {article.scripture && <blockquote translate="no">{article.scripture}</blockquote>}
        {article.audioUrl ? <audio controls preload="none" aria-label="원고 듣기" src={article.audioUrl} /> :
          <p className="reading-meta">{data.privatePreview || article.audioStatus==='ASSET_MISSING'?'이 원고의 음원은 준비 중입니다.':'음원 연결을 확인할 수 없습니다.'}</p>}
        <div className="reading-body">{article.body}</div>
        {article.question && <><h2>묵상 질문</h2><p>{article.question}</p></>}
        {article.action && <><h2>오늘의 실천</h2><p>{article.action}</p></>}
      </article>
      {habits && <div key={article.id}><DailyHabitPanel data={{id:article.id,reference:article.reference,title:article.title,verse:article.scripture||''}} privatePreview={data.privatePreview} onOpenArchive={()=>{location.hash='b365-recent'}} /></div>}
    </>}
  </section>;
}
