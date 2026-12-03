import { useEffect, useMemo, useState } from 'react';
import { ArrowRight, BookOpen, Bookmark, CalendarDays, GraduationCap, Heart, House, MessageCircle, NotebookPen, Search, Settings, User } from 'lucide-react';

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
    <section id="b365-home" aria-label="성경365 홈" lang="ko" className="scroll-mt-4 bg-[#f5f7ef] px-4 py-5 text-[#293d31]">
      <div className="mx-auto max-w-3xl">
        <header className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <h1 className="serif text-2xl font-bold">성경365</h1>
          <div className="flex gap-2">
            <a href="#b365-settings-search" aria-label="검색" className="inline-flex min-h-12 min-w-12 items-center justify-center rounded-xl bg-white focus-visible:outline-2"><Search size={21}/></a>
            <a href="#b365-settings-search" aria-label="언어 및 설정" className="inline-flex min-h-12 min-w-12 items-center justify-center rounded-xl bg-white focus-visible:outline-2"><Settings size={21}/></a>
          </div>
        </header>
        <div className="grid gap-3">
          <a href="#b365-daily5" className="block rounded-2xl bg-[#dfeadd] p-5 focus-visible:outline-2 focus-visible:outline-offset-2">
            <p className="text-sm font-medium text-[#405c47]">오늘의 성경365</p>
            <h2 className="mt-2 text-xl font-bold">일상 속에 비추는 말씀</h2>
            <p className="mt-2 text-sm leading-6">생활 속에서 발견하는 성경 말씀</p>
            <span className="mt-3 flex min-h-12 items-center justify-between gap-2 font-semibold">오늘의 글 읽기 <ArrowRight size={18}/></span>
          </a>
          <a href="#proverbs365" className="block rounded-2xl bg-[#eee7cf] p-5 text-[#4e4229] focus-visible:outline-2 focus-visible:outline-offset-2">
            <p className="text-sm font-medium">오늘의 잠언365</p>
            <h2 className="mt-2 text-xl font-bold">지혜의 등불</h2>
            <p className="mt-2 text-sm leading-6">인물·예화·비유를 통해 배우는 지혜</p>
            <span className="mt-3 flex min-h-12 items-center justify-between gap-2 font-semibold">오늘의 잠언 읽기 <ArrowRight size={18}/></span>
          </a>
        </div>
        <div className="mt-3 grid grid-cols-1 gap-3 min-[360px]:grid-cols-2">
          {[
            {title:'성경 읽기',description:'본문·검색·통독',note:'기존 말씀·검색 · 통독 준비 중',Icon:BookOpen,href:'#content-area'},
            {title:'말씀 상담',description:'상황별 말씀 연결',note:botUrl?'외부 묵상 도우미':'상담 연결 준비 중',Icon:MessageCircle,href:botUrl||null},
            {title:'성경학교',description:'성경 배경·교육·영상',note:'교육 연결 준비 중',Icon:GraduationCap,href:null},
            {title:'묵상 일기',description:'기도·감사·실천',note:'기기 내 메모 · 분류 준비 중',Icon:NotebookPen,href:'#b365-habit'},
            {title:'신앙 성장',description:'읽기·학습 기록',note:'기기 내 읽기 기록 · 학습 준비 중',Icon:CalendarDays,href:'#b365-habit'},
            {title:'나의 말씀',description:'저장·암송·다시 읽기',note:'북마크 · 암송 준비 중',Icon:Bookmark,href:'#b365-habit'}
          ].map(({title,description,note,Icon,href})=>{
            const body=<><Icon size={21} className="text-[#526d5b]"/><h3 className="mt-2 font-bold">{title}</h3><p className="mt-1 text-sm leading-6 text-[#46574b]">{description}</p><p className="mt-2 text-xs leading-5 text-[#46574b]">{note}</p></>;
            return href?<a key={title} href={href} target={href===botUrl?'_blank':undefined} rel={href===botUrl?'noreferrer':undefined} className="min-w-0 break-words rounded-2xl bg-white p-4 focus-visible:outline-2 focus-visible:outline-offset-2">{body}</a>:<div key={title} className="min-w-0 break-words rounded-2xl bg-white p-4">{body}</div>;
          })}
        </div>
        <a href="#b365-language-help" className="mt-3 inline-flex min-h-12 items-center rounded-xl bg-white px-4 text-sm font-semibold">Language / 언어 · Chrome 번역 도움말</a>
      </div>
    </section>
    <nav aria-label="성경365 주요 메뉴" lang="ko" className="fixed inset-x-0 bottom-0 z-50 border-t border-[#d8e1d6] bg-[#f5f7ef] text-[#405847]" style={{paddingBottom:'env(safe-area-inset-bottom, 0px)'}}>
      <div className="mx-auto grid max-w-3xl grid-cols-5">
        {[
          {title:'홈',Icon:House,href:'#b365-home'},
          {title:'성경',Icon:BookOpen,href:'#content-area'},
          {title:'묵상',Icon:Heart,href:'#b365-daily5'},
          {title:'교육',Icon:GraduationCap,href:null},
          {title:'MY',Icon:User,href:'#b365-habit'}
        ].map(({title,Icon,href})=>{
          const body=<><Icon size={20} aria-hidden="true"/><span className="text-xs font-medium">{title}</span></>;
          return href?<a key={title} href={href} className="flex min-h-14 min-w-0 flex-col items-center justify-center gap-1 focus-visible:outline-2">{body}</a>:<span key={title} aria-disabled="true" aria-label="교육 준비 중" className="flex min-h-14 min-w-0 flex-col items-center justify-center gap-1 text-[#626d63]">{body}</span>;
        })}
      </div>
    </nav>
    <details id="b365-language-help" lang="ko" className="mx-auto my-3 max-w-7xl rounded-xl border border-gray-200 px-4 py-3">
      <summary className="cursor-pointer font-semibold">🌐 Language · Chrome 번역 도움말</summary>
      <p className="mt-2 text-sm leading-6">공개 묵상글은 Chrome 메뉴 → 번역에서 원하는 언어를 선택해 읽을 수 있습니다. 자동 번역은 참고용이며 성경 본문은 검증된 번역본을 우선합니다. 상담·개인 기록·관리 화면은 페이지 번역을 사용하지 마세요.</p>
      <p className="mt-2 text-xs leading-5">Chrome 페이지 번역은 화면의 글을 바꾸지만 앱 자체 음성 재생 언어는 바꾸지 않습니다. 번역을 다시 생성하거나 자동으로 저장하지 않습니다.</p>
    </details>
    <Proverbs365Corner />
  </>;
}
