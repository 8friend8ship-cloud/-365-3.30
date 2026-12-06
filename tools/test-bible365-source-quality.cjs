const fs=require('fs'),vm=require('vm'),assert=require('node:assert/strict');
const ctx=vm.createContext({console});vm.runInContext(fs.readFileSync(__dirname+'/../apps-script/Bible365_Daily5_Runtime_v20260906.gs','utf8'),ctx);
const day='2026-12-06',stamp=day+' 12:00:00';
ctx.b365d5Today_=()=>day;
const persona=['PERSONA_LISTEN','PERSONA_REALITY','PERSONA_RELATION','PERSONA_ACTION','PERSONA_GROWTH'],bg=['가정','학교','지역','모임','직장'];
function fixture(){let q=[],s=[],t=[],u=[];for(let i=1;i<=5;i++){let base={DATE:day,SLOT:String(i)},ref='QA '+i,verse='말씀 요지: QA '+i,body=('검수용 문장 '+i+' ').repeat(110).slice(0,860)+'\n묵상 질문: question\n오늘의 실천: action',pov=i<=3?'3인칭':'대화',ending=i<=3?'해결':'여운';
q.push({...base,QUEENS_ID:'q'+i,PASSAGE_ID:'p'+i,BIBLE_REF:ref,BIBLE_TEXT:verse,SOURCE_LINEAGE:'fixture:'+i,RIGHTS:'REVIEW_PENDING'});
s.push({...base,SEED_ID:'s'+i,QUEENS_ID:'q'+i,PASSAGE_ID:'p'+i,BIBLE_REF:ref,PERSONA_ID:persona[i-1]});
t.push({...base,T1_ID:'t'+i,SEED_ID:'s'+i,PASSAGE_ID:'p'+i,BIBLE_REF:ref,BIBLE_TEXT:verse,PERSONA_ID:persona[i-1],PERSONA_NAME:'QA',STORYBOARD:JSON.stringify({version:'V1_20261205_5SLOT_MATRIX',proposedSlot:i,fullChars:body.length,background:bg[i-1],pov,ending,question:'question',action:'action',audioContract:'TEXT_MATCH_ONLY'}),PROPOSED_SLOT:String(i),BG_CATEGORY:bg[i-1],POV_TYPE:pov,ENDING_TYPE:ending,HOOK:'hook',EMPATHY:'empathy',PRINCIPLE:'principle',ACTION_24H:'action',QUESTION:'question'});
u.push({...base,T2_ID:'d'+i,T1_ID:'t'+i,SEED_ID:'s'+i,BIBLE_REF:ref,PERSONA_ID:persona[i-1],FRONT_LONG:body,YOUTUBE_SCRIPT:'youtube',SHORT_SOCIAL:'short',AUDIO_TEXT:body,BLOG_NEWSLETTER:'## 제목 '+i+'\n'+body,PUBLISH_ROUTE:'DRAFT_ONLY',STATUS:'DRAFT_HOLD_T2'});}
return [q,s,t,u,[]]}
const meta=(r,change)=>r.STORYBOARD=JSON.stringify({...JSON.parse(r.STORYBOARD),...change});
const p=a=>ctx.b365d5PrepareDraftFront_(day,...a,stamp);
let n=0;function test(name,fn){fn();n++;console.log('PASS '+name)}
test('valid matrix private output',()=>{const r=p(fixture());assert.equal(r.ok,true);assert.equal(r.rows.length,5);assert.ok(r.rows.every(x=>x.READY_YN==='N'))});
test('shorter than 850 blocked',()=>{const a=fixture();a[3][0].FRONT_LONG='x'.repeat(849);assert.equal(p(a).hold,'DRAFT_LENGTH_850_950')});
test('longer than 950 blocked',()=>{const a=fixture();a[3][0].FRONT_LONG='x'.repeat(951);assert.equal(p(a).hold,'DRAFT_LENGTH_850_950')});
test('invalid JSON blocked',()=>{const a=fixture();a[2][0].STORYBOARD='invalid';assert.equal(p(a).hold,'DIVERSITY_JSON')});
test('slot metadata blocked',()=>{const a=fixture();meta(a[2][0],{proposedSlot:2});assert.equal(p(a).hold,'DIVERSITY_SLOT')});
test('fullChars mismatch blocked',()=>{const a=fixture();meta(a[2][0],{fullChars:1});assert.equal(p(a).hold,'DIVERSITY_FULLCHARS')});
test('duplicate background blocked',()=>{const a=fixture();a[2][1].BG_CATEGORY='가정';meta(a[2][1],{background:'가정'});assert.equal(p(a).hold,'DIVERSITY_MATRIX')});
test('POV ratio blocked',()=>{const a=fixture();a[2][1].POV_TYPE='1인칭';meta(a[2][1],{pov:'1인칭'});assert.equal(p(a).hold,'DIVERSITY_MATRIX')});
test('ending ratio blocked',()=>{const a=fixture();a[2][1].ENDING_TYPE='여운';meta(a[2][1],{ending:'여운'});assert.equal(p(a).hold,'DIVERSITY_MATRIX')});
test('missing question blocked',()=>{const a=fixture();a[2][0].QUESTION='missing';meta(a[2][0],{question:'missing'});assert.equal(p(a).hold,'DRAFT_REFLECTION_SECTIONS')});
test('audio text mismatch blocked',()=>{const a=fixture();a[3][0].AUDIO_TEXT='different';assert.equal(p(a).hold,'DRAFT_AUDIO_TEXT_MISMATCH')});
test('fiction disclosure blocked',()=>{const a=fixture();meta(a[2][0],{fictionDeclared:true});assert.equal(p(a).hold,'FICTION_DISCLOSURE_REQUIRED')});
test('noncanonical persona blocked',()=>{const a=fixture();[a[1],a[2],a[3]].forEach(x=>x[0].PERSONA_ID='unknown');assert.equal(p(a).hold,'DIVERSITY_PERSONA')});
test('existing public row blocked',()=>{const a=fixture();a[4]=p(a).rows;a[4][0].READY_YN='Y';assert.equal(p(a).hold,'PRESERVE_EXISTING_FRONT_CONFLICT')});
const passage=(i,over={})=>({PASSAGE_ID:'P'+i,BOOK:'book'+i,REF_DISPLAY:'ref'+i,TEXT_FULL:'context'+i,CORE_THEMES:'theme',ACTIVE:'Y',LIB_STATUS:'APPROVED',BLOCK_REASON:'',SOURCE_SHEET:'canonical',SOURCE_PASSAGE_ID:'P'+i,...over});
const news=[{DB_MAP_ID:'N1',SOURCE_ID:'S1',CORE_TOPIC:'topic',REAL_SCENE:'scene',STATUS:'READY',CLAIMED_CORE_ID:''},{DB_MAP_ID:'N2',SOURCE_ID:'S2',CORE_TOPIC:'topic',REAL_SCENE:'scene',STATUS:'READY',CLAIMED_CORE_ID:'claimed'}];
const writer=[{CORE_ID:'W1',DB_MAP_ID:'N1',TOPIC:'topic',REAL_SCENE:'scene',STATUS:'SEED_READY_RESEARCH_VERIFIED'},{CORE_ID:'W2',DB_MAP_ID:'N1',TOPIC:'topic',REAL_SCENE:'scene',STATUS:'LONGFORM_READY'}];
test('canonical source status and distinct books',()=>{const r=ctx.b365d5SourcePlan_(day,news,writer,[1,2,3,4,5].map(i=>passage(i)));assert.equal(r.readyForEditorial,true);assert.equal(r.newsCandidateCount,1);assert.equal(r.writerSeedCount,1);assert.equal(r.passages.length,5);assert.ok(r.passages.every(x=>x.rights==='REVIEW_PENDING'))});
test('missing active and blocked source rejected',()=>{const r=ctx.b365d5SourcePlan_(day,[],[],[passage(1,{ACTIVE:''}),passage(2,{BLOCK_REASON:'blocked'}),passage(3,{LIB_STATUS:''})]);assert.equal(r.passageCandidateCount,0);assert.equal(r.readyForEditorial,false)});
test('duplicate passage IDs excluded',()=>{const r=ctx.b365d5SourcePlan_(day,[],[],[passage(1),passage(1)]);assert.equal(r.passageCandidateCount,0)});
test('not enough books held',()=>{const r=ctx.b365d5SourcePlan_(day,[],[],[1,2,3,4,5].map(i=>passage(i,{BOOK:'same'})));assert.equal(r.readyForEditorial,false)});
test('no writer approval invented',()=>{const r=ctx.b365d5SourcePlan_(day,news,writer,[]);assert.equal(r.next,'EXISTING_EDITORIAL_WRITER_REQUIRED');assert.equal(r.mode,'PRIVATE_EDITORIAL_INPUT_ONLY')});
console.log('QUALITY_SOURCE '+n+'/19 PASS');
if(process.argv[2]){const live=JSON.parse(fs.readFileSync(process.argv[2],'utf8'));ctx.b365d5Today_=()=>live.day;const a=live.groups;const z=ctx.b365d5PrepareDraftFront_(live.day,...a,stamp);assert.equal(z.ok,true,JSON.stringify(z));assert.equal(z.rows.length,0);const partial=ctx.b365d5PrepareDraftFront_(live.day,...a.slice(0,4),a[4].slice(0,3),stamp);assert.equal(partial.rows.length,2);const plan=ctx.b365d5SourcePlan_(live.day,...live.sources);assert.equal(plan.readyForEditorial,true);console.log(JSON.stringify({liveFixture:'PASS',frontCount:a[4].length,repeatWrites:z.rows.length,partialMissing:partial.rows.length,sourceCandidates:{news:plan.newsCandidateCount,writer:plan.writerSeedCount,passages:plan.passageCandidateCount},selected:plan.passages.map(x=>({id:x.passageId,book:x.book,ref:x.ref})),mode:plan.mode,next:plan.next}));}
