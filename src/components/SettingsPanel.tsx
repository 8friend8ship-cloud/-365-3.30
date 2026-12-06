import {useState} from 'react';
import {languages,readLanguage,readSize,saveLanguage,saveSize,type Language,type ReadingSize} from '../services/settings';
export default function SettingsPanel({onChange}:{onChange:()=>void}){
 const [language,setLanguage]=useState<Language>(()=>readLanguage(localStorage)),[size,setSize]=useState<ReadingSize>(()=>readSize(localStorage)),[msg,setMsg]=useState('');
 const applyLanguage=(v:Language)=>{try{saveLanguage(localStorage,v);setLanguage(v);onChange();setMsg('선호 언어를 이 기기에 저장했습니다.')}catch{setMsg('언어 설정을 저장하지 못했습니다.')}};
 const applySize=(v:ReadingSize)=>{try{saveSize(localStorage,v);setSize(v);onChange();setMsg('읽기 글자 크기를 저장했습니다.')}catch{setMsg('글자 크기를 저장하지 못했습니다.')}};
 return <section className="reading" aria-label="언어 및 설정">
 <h1>언어 및 설정</h1>
 <label className="block my-3">선호 언어<select className="block w-full rounded-xl border p-3" value={language} onChange={e=>applyLanguage(e.target.value as Language)}>{languages.map(([id,name])=><option value={id} key={id}>{name}</option>)}</select></label>
 <p>선호 언어는 지원되는 외부 묵상 도우미에 전달됩니다. 현재 앱 원고가 자동으로 해당 언어로 바뀌는 것은 아닙니다.</p>
 <h2>Chrome 페이지 번역</h2><p>Chrome 메뉴에서 번역을 선택하면 지원되는 언어로 화면을 읽을 수 있습니다. 성경 본문은 선택한 번역본의 원문을 우선 보존합니다. 자동 번역은 검수된 성경 번역본과 다릅니다.</p>
 <fieldset className="my-4"><legend>읽기 글자 크기</legend><div className="flex flex-wrap gap-2">{([['normal','기본'],['large','크게'],['larger','더 크게']] as const).map(([id,label])=><button className="rounded-xl border p-3" key={id} aria-pressed={size===id} onClick={()=>applySize(id)}>{label}</button>)}</div></fieldset>
 <p className="reading-body">말씀을 천천히 읽고 오늘의 삶에 적용할 내용을 생각해 보세요.</p><p role="status">{msg}</p>
 <p className="reading-meta">설정은 현재 기기에만 저장되며 기존 묵상 기록과 북마크는 변경하지 않습니다.</p>
 </section>
}
