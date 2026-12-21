import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createHash} from 'node:crypto';
import {loadOriginalPassage} from '../src/services/verifiedPassages.mjs';
import {chapterKeys} from '../src/services/koroldIndex.mjs';
const root=new URL('../public/scripture/korold/',import.meta.url);
const meta=JSON.parse(fs.readFileSync(new URL('manifest.json',root),'utf8'));
assert.equal(meta.edition,'KOROLD');assert.equal(meta.license,'Public Domain');
assert.equal(meta.archiveSha256,'5d4957ebd5b186d6199e26c697131bc47578d9ff81bfef5aa3f8bb5dcfeddc6c');
let total=0;
for(const [key,entry] of Object.entries(meta.chapterFiles)){
 const bytes=fs.readFileSync(new URL(key+'.json',root));
 assert.equal(createHash('sha256').update(bytes).digest('hex'),entry.sha256);
 const rows=JSON.parse(bytes);assert.equal(Object.keys(rows).length,entry.count);
 assert(Object.entries(rows).every(([v,t],i)=>Number(v)===i+1&&typeof t==='string'&&t.trim()));
 assert(chapterKeys.has(key));total+=entry.count;
}
assert.equal(chapterKeys.size,1188);assert.equal(total,30991);
let calls=0;
const fetcher=async path=>{calls++;assert.match(path,/^\/scripture\/korold\/[A-Z0-9]{3}\/\d+\.json$/);const file=new URL(path.replace('/scripture/korold/',''),root);return {ok:fs.existsSync(file),json:async()=>JSON.parse(fs.readFileSync(file,'utf8'))}};
assert((await loadOriginalPassage('창세기 1:1',fetcher)).items[0].text.includes('태초에'));
assert.equal((await loadOriginalPassage('잠 29:6',fetcher)).items.length,1);
assert.equal((await loadOriginalPassage('창세기 1:31~2:3',fetcher)).items.length,4);
assert.equal((await loadOriginalPassage('요한계시록 22:21',fetcher)).items.length,1);
assert.equal((await loadOriginalPassage('시편 119:1-176',fetcher)).items.length,176);
assert.equal(await loadOriginalPassage('베드로전서 4:14-15',fetcher),null);
assert.equal(await loadOriginalPassage('베드로전서 5:1',fetcher),null);
assert.equal(await loadOriginalPassage('베드로전서 4:14~5:1',fetcher),null);
assert.equal(await loadOriginalPassage('창세기 2:2-1',fetcher),null);
assert.equal(await loadOriginalPassage('없는책 1:1',fetcher),null);
assert.equal(await loadOriginalPassage('창세기 1:1',async()=>({ok:true,json:async()=>({2:'bad'})})),null);
const before=calls;assert.equal((await loadOriginalPassage('잠언 29:5',fetcher)).items.length,1);assert.equal(calls,before);
console.log('OFFICIAL_CORPUS 1188 chapter hashes / 30991 verses / 12 lookup checks PASS');

for(const [ref,start] of [['잠언 10:11','의인의 입은'],['잠언 10:15','부자의 재물'],['잠언 11:9','사특한 자는'],['잠언 13:11','망령되이'],['잠언 13:25','의인은 포식']]){
 const p=await loadOriginalPassage(ref,fetcher);
 assert(p.items[0].text.startsWith(start),ref);
}
for(const ref of ['잠언 10:10','잠언 10:13','잠언 11:6','에스더 4:16','잠언 10:9-11'])assert.equal(await loadOriginalPassage(ref,fetcher),null);
console.log('Proverbs alignment and missing verse checks passed');
