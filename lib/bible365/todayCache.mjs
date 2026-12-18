// Per warm runtime, bounded public snapshot; never cache missing or private results.
export function createTodayCache(ttl=60000,clock=Date.now){
 const saved=new Map(),pending=new Map();
 return async function read(key,load,complete){
  const now=clock(),hit=saved.get(key);
  if(hit&&hit.until>now)return hit.value;
  saved.delete(key);
  if(pending.has(key))return pending.get(key);
  const task=Promise.resolve().then(load).then(value=>{
   if(complete(value)){saved.set(key,{value,until:clock()+ttl});while(saved.size>4)saved.delete(saved.keys().next().value);}
   return value;
  }).finally(()=>pending.delete(key));
  pending.set(key,task);return task;
 };
}
