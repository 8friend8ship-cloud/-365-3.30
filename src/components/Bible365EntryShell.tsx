import { useEffect, useMemo, useState } from 'react';
import ReadingScreen from './ReadingScreen';
import HabitHub from './HabitHub';
import ScriptureReader from './ScriptureReader';
import CounselGuide from './CounselGuide';
import BibleSchool from './BibleSchool';
import SettingsPanel from './SettingsPanel';
import {readLocale,readSize} from '../services/settings';
import { isOwnerPreview, closeOwnerPreview } from '../services/reading';
import { ArrowRight, BookOpen, Bookmark, CalendarDays, GraduationCap, Heart, House, MessageCircle, NotebookPen, Search, Settings, User } from 'lucide-react';

const BOT_BASE=String(import.meta.env.VITE_BOTS_FRONT_URL||'').trim().replace(/\/+$/,'');
export default function Bible365EntryShell(){
  const [page,setPage]=useState(()=>location.hash.slice(1)||'b365-home');
  useEffect(()=>{
    const navigate=()=>{setPage(location.hash.slice(1)||'b365-home'); window.scrollTo(0,0)};
    window.addEventListener('hashchange',navigate);
    return ()=>window.removeEventListener('hashchange',navigate);
  },[]);
  const [locale,setLocale]=useState(()=>readLocale(localStorage));
  const [readingSize,setReadingSize]=useState(()=>readSize(localStorage));
  const refreshSettings=()=>{setLocale(readLocale(localStorage));setReadingSize(readSize(localStorage));};
  useEffect(()=>{
    const timer=window.setInterval(()=>{
      refreshSettings();
    },800);
    return()=>window.clearInterval(timer);
  },[]);

  const botUrl=useMemo(()=>BOT_BASE?`${BOT_BASE}/?appId=APP_BIBLE365&locale=${encodeURIComponent(locale)}&source=bible365`:'',[locale]);

  return <div className="b365-layout" lang="ko" translate="yes" data-reading-size={readingSize}>
    {page==='b365-home' ? <section id="b365-home" aria-label="성경365 홈" lang="ko" className="scroll-mt-4 bg-[#f5f7ef] px-4 py-5 text-[#293d31]">
      <div className="mx-auto max-w-3xl">
        <header className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <h1 className="serif text-2xl font-bold">성경365</h1>
          <div className="flex gap-2">
            <a href="#content-area" aria-label="검색" className="inline-flex min-h-12 min-w-12 items-center justify-center rounded-xl bg-white focus-visible:outline-2"><Search size={21}/></a>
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
            {title:'성경 읽기',description:'본문·검색·통독',note:'사용권 검수 본문',Icon:BookOpen,href:'#b365-scripture'},
            {title:'말씀 상담',description:'상황별 말씀 연결',note:'상황 선택형 묵상 안내',Icon:MessageCircle,href:'#counsel'},
            {title:'성경학교',description:'성경 배경·교육·영상',note:'강의와 학습 기록',Icon:GraduationCap,href:'#education'},
            {title:'묵상 일기',description:'기도·감사·실천',note:'기도·감사·실천 기록',Icon:NotebookPen,href:'#b365-journal'},
            {title:'신앙 성장',description:'읽기·학습 기록',note:'기기 내 읽기 기록',Icon:CalendarDays,href:'#b365-growth'},
            {title:'나의 말씀',description:'저장·암송·다시 읽기',note:'저장·암송·다시 읽기',Icon:Bookmark,href:'#b365-saved'}
          ].map(({title,description,note,Icon,href})=>{
            const body=<><div className="feature-heading"><Icon size={20} className="text-[#526d5b]"/><h3 className="font-bold">{title}</h3></div><p className="feature-description text-sm text-[#46574b]">{description}</p></>;
            return href?<a key={title} href={href} target={href===botUrl?'_blank':undefined} rel={href===botUrl?'noreferrer':undefined} className="min-w-0 break-words rounded-2xl bg-white p-4 focus-visible:outline-2 focus-visible:outline-offset-2">{body}</a>:<div key={title} className="min-w-0 break-words rounded-2xl bg-white p-4">{body}</div>;
          })}
        </div>
      </div>
    </section> : <main className="b365-detail">
      <a className="back-home" href="#b365-home">← 홈으로</a>
      {page==='b365-settings-search'||page==='b365-language-help' ? <><SettingsPanel onChange={refreshSettings}/>{isOwnerPreview()&&<button onClick={()=>{closeOwnerPreview();location.hash='b365-home'}}>비공개 미리보기 닫기</button>}</> : page==='counsel' ? <CounselGuide externalUrl={botUrl}/> : page==='education' ? <BibleSchool/> : page==='b365-scripture' ? <ScriptureReader/> : ['b365-journal','b365-growth','b365-saved','b365-my','b365-habit'].includes(page) ? <div key={page}><HabitHub page={page==='b365-habit'?'b365-my':page}/></div> : ['b365-daily5','proverbs365','content-area','b365-recent'].includes(page) ?
        <div key={page}><ReadingScreen track={page==='proverbs365'?'B':'A'} search={page==='content-area'} initialMode={page==='b365-recent'?'latest':'today'} /></div> :
        <section className="reading"><h1>{page==='education'?'성경학교':page==='counsel'?'말씀 상담':page==='b365-settings-search'?'언어 및 설정':page==='b365-language-help'?'언어 도움말':'페이지를 찾을 수 없습니다'}</h1>
          {page==='education' && <p>교육 자료를 준비하고 있습니다.</p>}
          {page==='counsel' && <p>상담 연결을 준비하고 있습니다.</p>}
          {['b365-language-help','b365-settings-search'].includes(page) && <p><strong>언어 · Chrome 번역 도움말</strong><br/>Chrome 메뉴에서 번역을 선택하세요.</p>}
          {page==='b365-settings-search' && isOwnerPreview() && <button onClick={()=>{closeOwnerPreview(); location.hash='b365-home'}}>비공개 미리보기 닫기</button>}
        </section>}
    </main>}
    <nav aria-label="성경365 주요 메뉴" lang="ko" className="fixed inset-x-0 bottom-0 z-50 border-t border-[#d8e1d6] bg-[#f5f7ef] text-[#405847]" style={{paddingBottom:'env(safe-area-inset-bottom, 0px)'}}>
      <div className="mx-auto grid max-w-3xl grid-cols-5">
        {[
          {title:'홈',Icon:House,href:'#b365-home'},
          {title:'성경',Icon:BookOpen,href:'#b365-scripture'},
          {title:'묵상',Icon:Heart,href:'#b365-daily5'},
          {title:'교육',Icon:GraduationCap,href:'#education'},
          {title:'MY',Icon:User,href:'#b365-my'}
        ].map(({title,Icon,href})=>{
          const body=<><Icon size={20} aria-hidden="true"/><span className="text-xs font-medium">{title}</span></>;
          return href?<a key={title} href={href} className="flex min-h-14 min-w-0 flex-col items-center justify-center gap-1 focus-visible:outline-2">{body}</a>:<span key={title} aria-disabled="true" aria-label="교육 준비 중" className="flex min-h-14 min-w-0 flex-col items-center justify-center gap-1 text-[#626d63]">{body}</span>;
        })}
      </div>
    </nav>
  </div>;
}
