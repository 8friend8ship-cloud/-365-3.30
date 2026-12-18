import assert from 'node:assert/strict';
import {buildProverbsHistory,normalizeProverbsHistoryDay,buildProverbsPayload} from '../api/bible365/engine.js';
const today='2026-12-08';
const row=(d,id,active='Y',source='B365_CUSTOM_ORIGINAL_APPROVED_V1')=>({SERIES_ID:id,DATE_KEY:d,TITLE_KO:'title '+id,BOOK_CODE:'PRO',CHAPTER:'29',VERSE_FROM:'7',VERSE_TO:'7',VERSE_REF_KO:'잠언 29:7',VERSE_TEXT_KO:'말씀 요지(직접 인용 아님): test',BODY_KO:'body',QUESTION_KO:'question',ACTION_KO:'action',SOURCE_TYPE:source,ACTIVE:active});
const input=[row('01-01','a'),row('03-06','b'),row('12-07','c'),row('12-08','d'),row('12-09','future'),row('02-01','draft','N'),row('02-02','legacy','Y','LEGACY'),row('02-03','duplicate1'),row('02-03','duplicate2'),row('02-04','same'),row('02-05','same'),{...row('02-06','invalid'),BODY_KO:''},row('02-29','leap')];
let n=0;function check(name,f){f();n++;console.log('PASS',name)}
check('published chronological list only',()=>assert.deepEqual(buildProverbsHistory(input,today).items.map(x=>x.dayKey),['12-08','12-07','03-06','01-01']));
check('metadata only',()=>assert.deepEqual(Object.keys(buildProverbsHistory(input,today).items[0]),['dayKey','id','title','reference']));
check('exact day',()=>assert.equal(buildProverbsPayload(input,'01-01',today).article.id,'a'));
check('full date normalization',()=>assert.equal(normalizeProverbsHistoryDay('2026-12-07',today),'12-07'));
check('historical year normalization',()=>assert.equal(normalizeProverbsHistoryDay('2025-12-31',today),'12-31'));
check('future ISO rejected',()=>assert.equal(normalizeProverbsHistoryDay('2026-12-09',today),null));
check('future annual rejected',()=>assert.equal(normalizeProverbsHistoryDay('12-09',today),null));
check('invalid dates rejected',()=>{for(const x of ['02-30','2026-02-29','bad',undefined,'02-29'])assert.equal(normalizeProverbsHistoryDay(x,today),null)});
check('leap valid',()=>assert.equal(normalizeProverbsHistoryDay('02-29','2028-03-01'),'02-29'));
check('empty list',()=>assert.deepEqual(buildProverbsHistory([],today),{success:true,ready:false,items:[]}));
check('duplicate date held',()=>assert.equal(buildProverbsPayload(input,'02-03',today).ready,false));
check('today latest unchanged',()=>assert.equal(buildProverbsPayload(input,'latest',today).article.id,'d'));
console.log('TOTAL',n);
