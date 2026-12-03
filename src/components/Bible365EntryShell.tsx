import { useEffect, useMemo, useState } from 'react';

const BOT_BASE=String(import.meta.env.VITE_BOTS_FRONT_URL||'').trim().replace(/\/+$/,'');
const LANG_TO_LOCALE:Record<string,string>={KO:'ko-KR',EN:'en-US',JP:'ja-JP',CN:'zh-CN',ES:'es-ES',DE:'de-DE',HI:'hi-IN',HE:'he-IL'};

function currentLocale(){
  const lang=String(localStorage.getItem('app_lang')||'KO').toUpperCase();
  return LANG_TO_LOCALE[lang]||'ko-KR';
}

type ProverbsArticle = {id:string;title:string;reference:string;scripture:string;body:string;question:string;action:string};
type ProverbsResult = {success:boolean;ready:boolean;dayKey:string;article:ProverbsArticle|null;reason?:string};

function Proverbs365Corner() {
  const [mode,setMode] = useState<'today'|'latest'>('today');
  const [reload,setReload] = useState(0);
  const [state,setState] = useState<{loading:boolean;data:ProverbsResult|null;error:boolean}>({loading:true,data:null,error:false});
  useEffect(()=>{
    const controller = new AbortController();
    setState({loading:true,data:null,error:false});
    fetch('/api/bible365/engine?type=proverbs_'+mode,{cache:'no-store',signal:controller.signal})
      .then(async res=>{
        if(!res.ok) throw new Error('Proverbs unavailable');
        const data:ProverbsResult=await res.json();
        if(data.success!==true || typeof data.dayKey!=='string') throw new Error('Proverbs invalid');
        if(data.ready && (!data.article || ![data.article.id,data.article.title,data.article.reference,data.article.scripture,data.article.body,data.article.question,data.article.action].every(v=>typeof v==='string' && v.trim()))) throw new Error('Proverbs incomplete');
        if(!controller.signal.aborted) setState({loading:false,data,error:false});
      })
      .catch(()=>{if(!controller.signal.aborted) setState({loading:false,data:null,error:true})});
    return ()=>controller.abort();
  },[mode,reload]);
  const article=state.data?.ready ? state.data.article : null;
  return <section id="proverbs365" lang="ko" aria-label="잠언365" className="mx-auto my-6 max-w-7xl scroll-mt-20 px-4">
    <div className="rounded-2xl border border-[#dce5d9] bg-white p-5 text-gray-800 shadow-sm sm:p-8">
      <p className="text-xs font-semibold tracking-widest text-[#536f56]">PROVERBS 365 · 예화 속 지혜</p>
      <h2 className="serif mt-2 text-2xl font-bold text-[#344b3c]">잠언365 · 지혜의 등불</h2>
      <p className="mt-2 text-sm leading-6 text-gray-600">잠언 말씀을 인물·역사·자연·사물·비유의 예화로 풀어내는 독립 창작 묵상입니다. 한국어 정본을 기준으로 제공합니다.</p>
      <div className="mt-4 flex flex-wrap gap-2">
        <button type="button" aria-pressed={mode==='today'} onClick={()=>setMode('today')} className="rounded-full border px-4 py-2 text-sm">오늘의 잠언</button>
        <button type="button" aria-pressed={mode==='latest'} onClick={()=>setMode('latest')} className="rounded-full border px-4 py-2 text-sm">최근 발행글</button>
        <button type="button" onClick={()=>setReload(n=>n+1)} className="rounded-full border px-4 py-2 text-sm">새로 확인</button>
      </div>
      <div aria-live="polite" className="mt-5">
        {state.loading ? <p className="text-sm">잠언 묵상 확인 중입니다.</p> : state.error ? <p className="text-sm">잠언365 공급 연결을 확인할 수 없습니다.</p> : !article ? <p className="text-sm">{mode==='today'?'오늘 발행이 확인된 글이 없습니다.':'발행이 확인된 글이 없습니다.'}</p> : <article key={article.id} className="space-y-4">
          <p className="text-xs text-gray-500">{mode==='today'?'오늘의 발행글':'보관 발행글'} · {state.data?.dayKey}</p>
          <h3 className="serif text-xl font-bold leading-snug text-[#344b3c]">{article.title}</h3>
          <div className="rounded-xl bg-[#f2f5ef] p-4" translate="no"><p className="font-semibold">{article.reference}</p><p className="mt-2 text-sm leading-6">{article.scripture}</p></div>
          <p className="whitespace-pre-wrap text-base leading-8">{article.body}</p>
          <div className="border-t pt-4"><h4 className="font-semibold">오늘의 묵상 질문</h4><p className="mt-1 leading-7">{article.question}</p></div>
          <div className="rounded-xl bg-[#f2f5ef] p-4"><h4 className="font-semibold">오늘의 실천</h4><p className="mt-1 leading-7">{article.action}</p></div>
        </article>}
      </div>
    </div>
  </section>;
}

export default function Bible365EntryShell(){
  const [locale,setLocale]=useState(()=>typeof window==='undefined'?'ko-KR':currentLocale());
  useEffect(()=>{
    const timer=window.setInterval(()=>{
      const next=currentLocale();
      setLocale(prev=>prev===next?prev:next);
    },800);
    return()=>window.clearInterval(timer);
  },[]);

  const botUrl=useMemo(()=>BOT_BASE?`${BOT_BASE}/?appId=APP_BIBLE365&locale=${encodeURIComponent(locale)}&source=bible365`:'',[locale]);

  return <>
    <section aria-label="Bible365 landing" className="border-b border-[#e8ece7] bg-gradient-to-br from-[#f7f9f5] via-white to-[#eef5ef] px-4 py-8">
      <div className="mx-auto max-w-7xl">
        <p className="text-xs font-semibold tracking-[0.22em] text-[#5D6D5F]">BIBLE365 · DAILY WISDOM</p>
        <div className="mt-3 flex flex-col gap-5 md:flex-row md:items-end md:justify-between">
          <div className="max-w-3xl">
            <h1 className="serif text-3xl font-bold leading-tight text-[#33433a] md:text-4xl">오늘의 말씀을 읽고, 듣고, 기록하고, 다시 찾을 수 있는 하루 묵상 홈</h1>
            <p className="mt-3 max-w-2xl text-sm leading-6 text-gray-600">저장된 성경·묵상 백데이터를 우선 사용하고, 언어·오디오·전달 상태를 같은 계보에서 확인합니다. 연결되지 않은 기능은 성공으로 숨기지 않습니다.</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <a href="#content-area" className="rounded-full bg-[#5D6D5F] px-4 py-2 text-sm font-semibold text-white hover:bg-[#4a574c]">오늘 말씀 보기</a>
            <a href="#proverbs365" className="rounded-full border border-[#5D6D5F] px-4 py-2 text-sm font-semibold text-[#435247] hover:bg-white">잠언365</a>
            <a href="#b365-language-help" className="rounded-full border border-[#5D6D5F] px-4 py-2 text-sm font-semibold text-[#435247] hover:bg-white">🌐 Language / 언어</a>
            {botUrl?<a href={botUrl} target="_blank" rel="noreferrer" className="rounded-full border border-[#5D6D5F] px-4 py-2 text-sm font-semibold text-[#435247] hover:bg-white">묵상 도우미</a>:<span aria-disabled="true" title="VITE_BOTS_FRONT_URL is not configured" className="rounded-full border border-gray-300 px-4 py-2 text-sm font-semibold text-gray-400">묵상 도우미 연결 대기</span>}
          </div>
        </div>
      </div>
    </section>
    <details id="b365-language-help" lang="ko" className="mx-auto my-3 max-w-7xl rounded-xl border border-gray-200 px-4 py-3">
      <summary className="cursor-pointer font-semibold">🌐 Language · Chrome 번역 도움말</summary>
      <p className="mt-2 text-sm leading-6">공개 묵상글은 Chrome 메뉴 → 번역에서 원하는 언어를 선택해 읽을 수 있습니다. 자동 번역은 참고용이며 성경 본문은 검증된 번역본을 우선합니다. 상담·개인 기록·관리 화면은 페이지 번역을 사용하지 마세요.</p>
      <p className="mt-2 text-xs leading-5">Chrome 페이지 번역은 화면의 글을 바꾸지만 앱 자체 음성 재생 언어는 바꾸지 않습니다. 번역을 다시 생성하거나 자동으로 저장하지 않습니다.</p>
    </details>
    <Proverbs365Corner />
  </>;
}
