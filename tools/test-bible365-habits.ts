import assert from 'node:assert/strict';
import {kstDay,readJournal,saveJournal,savedList,toggleSaved,toggleProgress,progressList,completedDays,streak,legacyBookmarks} from '../src/services/habits.ts';
const m=new Map<string,string>();const s={getItem:(k:string)=>m.get(k)??null,setItem:(k:string,v:string)=>{m.set(k,v)}};
const a={id:'same',title:'title',reference:'ref',body:'body',scripture:'summary'};
let n=0;function test(fn:()=>void){fn();n++}
test(()=>assert.equal(kstDay(new Date('2026-12-05T15:01:00Z')),'2026-12-06'));
test(()=>assert.deepEqual(readJournal(s,'2026-12-06'),{prayer:'',gratitude:'',action:''}));
test(()=>{saveJournal(s,'2026-12-06',{prayer:'기도',gratitude:'감사',action:'실천'});assert.equal(readJournal(s,'2026-12-06').action,'실천');assert.equal(readJournal(s,'2026-12-05').action,'')});
test(()=>{assert.equal(toggleSaved(s,'A',a,true),false);assert.equal(savedList(s).length,0)});
test(()=>{assert.equal(toggleSaved(s,'A',a,false),true);assert.equal(savedList(s)[0].body,'body')});
test(()=>{assert.equal(toggleSaved(s,'B',a,false),true);assert.equal(savedList(s).length,2)});
test(()=>{assert.equal(toggleSaved(s,'A',a,false),false);assert.equal(savedList(s)[0].track,'B')});
test(()=>{assert.equal(toggleProgress(s,'A','same','2026-12-06',true),false);assert.equal(progressList(s).length,0)});
test(()=>{toggleProgress(s,'A','same','2026-12-06',false);toggleProgress(s,'B','same','2026-12-06',false);assert.equal(progressList(s).length,2);assert.equal(completedDays(s).length,1)});
test(()=>{s.setItem('b365_completed_days',JSON.stringify(['2026-12-05']));assert.equal(streak(s,'2026-12-06'),2)});
test(()=>{s.setItem('b365_bookmarks',JSON.stringify(['legacy']));assert.deepEqual(legacyBookmarks(s),['legacy']);assert.equal(savedList(s).length,1)});
test(()=>{toggleProgress(s,'A','same','2026-12-06',false);assert.equal(progressList(s).length,1)});
console.log('HABIT STORE '+n+'/12 PASS');
