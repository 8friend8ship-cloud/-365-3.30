import {useEffect,useState} from 'react';
type Chapter={version:string;book:string;bookCode:string;chapter:number;complete:boolean;verseMax:number};
type Verse={id:string;ref:string;text:string;notice:string;version:string;sourceUrl:string};
type Payload={success:boolean;ready:boolean;items:Verse[];complete?:boolean;code?:string;error?:string;total?:number;page?:number};
async function request(query:Record<string,string>,signal?:AbortSignal){const res=await fetch('/api/bible365/engine?'+new URLSearchParams(query),{signal,cache:'no-store'});return res.json()}
const storageKey='b365_scripture_progress_v1';
const readProgress=():string[]=>{try{const x=JSON.parse(localStorage.getItem(storageKey)||'[]');return Array.isArray(x)?x.filter(y=>typeof y==='string'):[]}catch{return[]}};
export default function ScriptureReader(){
 const [catalog,setCatalog]=useState<Chapter[]>([]),[versions,setVersions]=useState<string[]>([]),[version,setVersion]=useState(''),[book,setBook]=useState(''),[chapter,setChapter]=useState(''),[loading,setLoading]=useState(true),[status,setStatus]=useState(''),[query,setQuery]=useState(''),[submitted,setSubmitted]=useState(''),[mode,setMode]=useState<'read'|'search'>('read'),[page,setPage]=useState(1),[result,setResult]=useState<Payload|null>(null),[progress,setProgress]=useState(readProgress),[retry,setRetry]=useState(0),[saveError,setSaveError]=useState('');
 useEffect(()=>{const c=new AbortController();setLoading(true);request({type:'scripture_catalog'},c.signal).then(x=>{if(!x.success){setStatus('성경 본문 공급을 확인할 수 없습니다.');return}setCatalog(x.items||[]);setVersions(x.versions||[]);setStatus(x.ready?'':'사용권 검수가 완료된 성경 본문을 준비하고 있습니다.');setVersion(x.versions?.[0]||'');}).catch(()=>{if(!c.signal.aborted)setStatus('성경 본문 공급을 확인할 수 없습니다.')}).finally(()=>{if(!c.signal.aborted)setLoading(false)});return()=>c.abort()},[retry]);
 const books=[...new Map(catalog.filter(x=>x.version===version).map(x=>[x.bookCode,x.book])).entries()];
 const chapters=catalog.filter(x=>x.version===version&&x.bookCode===book).sort((a,b)=>a.chapter-b.chapter);
 useEffect(()=>{if(!books.some(([id])=>id===book)){setBook(books[0]?.[0]||'');setChapter('')}},[version,catalog]);
 useEffect(()=>{if(!chapters.some(x=>String(x.chapter)===chapter))setChapter(chapters[0]?String(chapters[0].chapter):'')},[book,version,catalog]);
 useEffect(()=>{const c=new AbortController();setResult(null);if(!version||(!submitted&&mode==='search')||(mode==='read'&&(!book||!chapter)))return;const args:Record<string,string>={type:'scripture_'+mode,version};if(mode==='read'){args.book=book;args.chapter=chapter}else{args.q=submitted;args.page=String(page)}request(args,c.signal).then(x=>{if(!c.signal.aborted)setResult(x)}).catch(()=>{if(!c.signal.aborted)setResult({success:false,ready:false,items:[],error:'SOURCE_UNAVAILABLE'})});return()=>c.abort()},[version,book,chapter,mode,submitted,page,retry]);
 const key=version+'|'+book+'|'+chapter,done=progress.includes(key);
 const toggle=()=>{if(mode!=='read'||!result?.complete)return;try{const next=done?progress.filter(x=>x!==key):[...progress,key];localStorage.setItem(storageKey,JSON.stringify(next));setProgress(next);setSaveError('')}catch{setSaveError('기기 기록을 저장하지 못했습니다.')}};
 const selectClass='w-full rounded-xl border border-[#d8e1d6] bg-white p-3';
 return <section className="reading" lang="ko" translate="yes" aria-label="성경 본문 읽기">
 <h1>성경 읽기</h1><p className="reading-meta">성경 본문 · 구절 검색 · 통독 기록</p>
 <p>이 기기에 기록된 읽기 완료 장: {progress.length}개</p>
 <p className="reading-meta">1910년 공개 성경 자료를 사용합니다. 베드로전서 4장 15절 이후와 5장은 이 판본에 없습니다.</p>
 {loading?<p role="status">성경 자료를 불러오는 중입니다.</p>:status?<><p role="status">{status}</p><button onClick={()=>setRetry(x=>x+1)}>다시 시도</button></>:<>
 <label>번역본<select className={selectClass} value={version} onChange={e=>{setVersion(e.target.value);setBook('');setChapter('');setPage(1)}}>{versions.map(v=><option key={v}>{v}</option>)}</select></label>
 <div className="reading-tools"><button aria-pressed={mode==='read'} onClick={()=>setMode('read')}>장별 읽기</button><button aria-pressed={mode==='search'} onClick={()=>setMode('search')}>본문 검색</button></div>
 {mode==='read'?<div className="grid grid-cols-2 gap-2"><label>성경책<select className={selectClass} value={book} onChange={e=>{setBook(e.target.value);setChapter('')}}>{books.map(([id,name])=><option key={id} value={id}>{name}</option>)}</select></label><label>장<select className={selectClass} value={chapter} onChange={e=>setChapter(e.target.value)}>{chapters.map(x=><option key={x.chapter} value={x.chapter}>{x.chapter}장</option>)}</select></label></div>:<form onSubmit={e=>{e.preventDefault();setSubmitted(query.trim());setPage(1)}}><label>말씀 또는 구절 검색<input className={selectClass} maxLength={100} value={query} onChange={e=>setQuery(e.target.value)} placeholder="검색할 말씀 또는 성경 구절"/></label><button type="submit">검색</button></form>}
 {!result?<p role="status">{mode==='search'&&!submitted?'검색어를 입력하세요.':'본문을 불러오는 중입니다.'}</p>:!result.success?<p role="status">본문을 불러오지 못했습니다. <button onClick={()=>setRetry(x=>x+1)}>다시 시도</button></p>:<>
 {result.code==='PARTIAL_CHAPTER'&&<p role="status">현재 사용권이 확인된 일부 구절만 표시합니다. 장 전체 통독 완료는 기록할 수 없습니다.</p>}
 {!result.items.length&&<p>해당 본문이 없습니다.</p>}{result.items.map(v=><article key={v.id} className="my-4 border-b pb-3"><h2 className="text-base">{v.ref}</h2><p lang="ko" translate="yes">{v.text}</p><small>{v.version} · {v.notice}</small><p><a href={v.sourceUrl} target="_blank" rel="noreferrer">출처</a></p></article>)}
 {mode==='read'&&result.complete&&<button aria-pressed={done} onClick={toggle}>{done?'✓ 이 장 읽음':'이 장 통독 완료'}</button>}
 {mode==='search'&&<div className="reading-tools"><button disabled={page<=1} onClick={()=>setPage(x=>x-1)}>이전</button><span>{page} 페이지 · {result.total||0}건</span><button disabled={page*50>=(result.total||0)} onClick={()=>setPage(x=>x+1)}>다음</button></div>}
 </>}
 </>}
 {saveError&&<p role="alert">{saveError}</p>}
 <p className="reading-meta">통독 기록은 이 기기에만 저장됩니다.</p><a href="#content-area">묵상 글 검색으로 이동</a>
 </section>
}
