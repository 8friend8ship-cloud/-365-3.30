// eBible's Korean chapter files omit 10:10, 10:13, 11:6 and join 13:10–11.
// Preserve the archive bytes. Never substitute a neighbouring verse for a gap.
export function alignReading(code,ch,rows) {
  if(code!=='PRO'||![10,11,13].includes(ch))return rows;
  const out={};
  const count=Object.keys(rows).length;
  if(ch===10&&count===30||ch===11&&count===30){
    for(const [key,t] of Object.entries(rows)){
      const v=Number(key);
      const offset=ch===10?Number(v>=10)+Number(v>=12):Number(v>=6);
      out[v+offset]=t;
    }
    return out;
  }
  if(ch===13&&count===24){
    const sep=' 망령되이 얻은 재물은',at=rows[10]?.indexOf(sep);
    if(!(at>0))return {};
    for(const [key,t] of Object.entries(rows)){
      const v=Number(key);
      if(v===10){out[10]=t.slice(0,at);out[11]=t.slice(at+1);}
      else out[v+(v>10?1:0)]=t;
    }
    return out;
  }
  return rows;
}
export function readingMax(code,ch,count){
  return code==='PRO'?({10:32,11:31,13:25}[ch]||count):code==='1PE'&&ch===4?19:code==='EST'&&ch===4?17:count;
}
