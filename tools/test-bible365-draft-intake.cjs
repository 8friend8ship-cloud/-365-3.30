const fs=require('fs'),vm=require('vm'),assert=require('node:assert/strict');
const src=fs.readFileSync(__dirname+'/../apps-script/Bible365_Daily5_Runtime_v20260906.gs','utf8');
const legacy=fs.readFileSync(__dirname+'/../apps-script/Bible365_Daily5_QueensSeed_StoryPipeline_v20260830.gs','utf8');
const day='2026-12-06', stamp='2026-12-06 09:45:00';
const ctx=vm.createContext({console});vm.runInContext(src+'\n'+legacy,ctx);
ctx.b365d5Today_=()=>day;
function fixture(){let q=[],s=[],t1=[],t2=[];for(let i=1;i<=5;i++){let base={DATE:day,SLOT:String(i)},ref='시편 '+i+':1',verse='말씀 요지: 테스트용 요지 '+i,body=('테스트 본문 '+i+' ').repeat(110).slice(0,850)+'\n묵상 질문: question\n오늘의 실천: action',personas=['PERSONA_LISTEN','PERSONA_REALITY','PERSONA_RELATION','PERSONA_ACTION','PERSONA_GROWTH'],pid=personas[i-1],bg=['가정','학교','지역','모임','직장'][i-1],pov=i<=3?'3인칭':'대화',ending=i<=3?'해결':'여운';q.push({...base,QUEENS_ID:'q'+i,PASSAGE_ID:'p'+i,BIBLE_REF:ref,BIBLE_TEXT:verse,SOURCE_LINEAGE:'fixture:'+i,RIGHTS:'REVIEW_PENDING'});s.push({...base,SEED_ID:'s'+i,QUEENS_ID:'q'+i,PASSAGE_ID:'p'+i,BIBLE_REF:ref,PERSONA_ID:pid});t1.push({...base,T1_ID:'t'+i,SEED_ID:'s'+i,PASSAGE_ID:'p'+i,BIBLE_REF:ref,BIBLE_TEXT:verse,PERSONA_ID:pid,PERSONA_NAME:'name'+i,STORYBOARD:JSON.stringify({version:'V1_20261205_5SLOT_MATRIX',proposedSlot:i,fullChars:body.length,background:bg,pov,ending,question:'question',action:'action',audioContract:'TEXT_MATCH_ONLY'}),PROPOSED_SLOT:String(i),BG_CATEGORY:bg,POV_TYPE:pov,ENDING_TYPE:ending,HOOK:'hook',EMPATHY:'empathy',PRINCIPLE:'principle',ACTION_24H:'action',QUESTION:'question'});t2.push({...base,T2_ID:'d'+i,T1_ID:'t'+i,SEED_ID:'s'+i,BIBLE_REF:ref,PERSONA_ID:pid,FRONT_LONG:body,YOUTUBE_SCRIPT:'youtube',SHORT_SOCIAL:'short',AUDIO_TEXT:body,BLOG_NEWSLETTER:'## 제목 '+i+'\n'+body,PUBLISH_ROUTE:'DRAFT_ONLY',STATUS:'DRAFT_HOLD_T2'});}return [q,s,t1,t2,[]]}
let pass=0;function test(name,f){f();pass++;console.log('PASS '+name)}
function prepare(a){return ctx.b365d5PrepareDraftFront_(day,...a,stamp)}
test('five candidates remain private',()=>{let a=fixture(),r=prepare(a);assert.equal(r.rows.length,5);assert.ok(r.rows.every(x=>x.READY_YN==='N'&&x.RUNTIME_STATE==='DRAFT_HOLD_PRIVATE'&&!x.APPROVAL_ID))});
test('idempotent readback',()=>{let a=fixture();a[4]=prepare(a).rows;assert.equal(prepare(a).rows.length,0);assert.equal(prepare(a).ok,true)});
test('partial resume only missing',()=>{let a=fixture();a[4]=prepare(a).rows.slice(0,3);assert.equal(prepare(a).rows.length,2)});
test('existing mismatch not overwritten',()=>{let a=fixture();a[4]=prepare(a).rows;a[4][0].BODY='other';assert.equal(prepare(a).hold,'PRESERVE_EXISTING_FRONT_CONFLICT')});
test('duplicate slot rejected',()=>{let a=fixture();a[0][1].SLOT='1';assert.equal(prepare(a).hold,'DRAFT_DUPLICATE_OR_INVALID')});
test('bad chain rejected',()=>{let a=fixture();a[1][0].QUEENS_ID='different';assert.equal(prepare(a).hold,'DRAFT_CHAIN_MISMATCH')});
test('incomplete upstream held',()=>{let a=fixture();a[3].pop();assert.equal(prepare(a).hold,'DRAFT_INPUT_COUNT')});
test('wrong date rejected',()=>{let a=fixture();a[0][0].DATE='2026-12-05';assert.equal(prepare(a).hold,'DRAFT_DUPLICATE_OR_INVALID')});
test('wrong publish route rejected',()=>{let a=fixture();a[3][0].PUBLISH_ROUTE='LIVE';assert.equal(prepare(a).hold,'DRAFT_ROUTE_REQUIRED')});
test('short body rejected',()=>{let a=fixture();a[3][0].FRONT_LONG='short';assert.equal(prepare(a).hold,'DRAFT_SHORT_OR_DUPLICATE_BODY')});
test('missing summary rejected',()=>{let a=fixture();a[0][0].BIBLE_TEXT='raw';a[2][0].BIBLE_TEXT='raw';assert.equal(prepare(a).hold,'DRAFT_SUMMARY_REQUIRED')});
test('missing explicit title rejected',()=>{let a=fixture();a[3][0].BLOG_NEWSLETTER='no heading';assert.equal(prepare(a).hold,'DRAFT_TITLE_REQUIRED_OR_DUPLICATE')});
test('legacy entrypoints disabled',()=>{assert.throws(()=>ctx.b365Daily5LegacyTick_DISABLED_(),/LEGACY_WRITER_DISABLED/);assert.throws(()=>ctx.b365Daily5LegacyInstaller_DISABLED_(),/LEGACY_INSTALLER_DISABLED/)});
test('approved output guard unchanged',()=>{assert.equal(ctx.b365d5PrepareApprovedDay_(day,[],[],[],[]).hold,'APPROVED_INPUT_COUNT')});
console.log('TOTAL '+pass+'/14 PASS');
