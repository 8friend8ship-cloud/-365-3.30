export function cleanDuplicateText(value) {
  if (typeof value !== 'string' || !value.trim()) return value;
  const norm = s => s.normalize('NFKC').replace(/\s+/gu,' ').trim();
  const protectedText = s => /(?:https?:\/\/|(?:^|\n)\s*(?:근거|자료|성경 기록 사례|역사 자료 사례)\s*[·:])/u.test(s) || /^\s*[“”‘’"'「『]/u.test(s);
  const paragraphs=value.split(/\n[ \t]*\n+/u), seenP=new Set(), seenS=new Set();
  let changed=false;const out=[];
  for(const p of paragraphs){
    const k=norm(p); if(!k){out.push(p);continue;}
    if(k.length>=30&&!protectedText(p)&&seenP.has(k)){changed=true;continue;}
    if(k.length>=30&&!protectedText(p))seenP.add(k);
    if(protectedText(p)){out.push(p);continue;}
    const parts=p.split(/(?<=[.!?。！？])(?=\s)/u);let kept='';
    for(const part of parts){const s=norm(part);if(s.length>=20&&!protectedText(part)&&seenS.has(s)){changed=true;continue;}if(s.length>=20&&!protectedText(part))seenS.add(s);kept+=part;}
    if(kept.trim())out.push(kept.trimStart());
  }
  return changed?out.join('\n\n'):value;
}
