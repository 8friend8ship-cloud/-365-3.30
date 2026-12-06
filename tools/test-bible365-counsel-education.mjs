import assert from 'node:assert/strict';
import {educationRows,educationPayload,educationRequest} from '../lib/bible365/education.js';
import counsel from '../api/bible365/counsel.js';
const h=['COURSE_ID','COURSE_TITLE','LESSON_ID','LESSON_TITLE','ORDER','BODY','QUESTION','SOURCE_URL','RIGHTS_CLASS','APPROVAL_ID','R1_STATUS','R2_STATUS','R3_STATUS','ACTIVE','VIDEO_URL'];
const row=(n,over={})=>{const r={COURSE_ID:'QA',COURSE_TITLE:'검수 과정',LESSON_ID:'L'+n,LESSON_TITLE:'검수 강의 '+n,ORDER:String(n),BODY:'시험 본문',QUESTION:'시험 질문',SOURCE_URL:'https://example.org/source',RIGHTS_CLASS:'ORIGINAL_APPROVED',APPROVAL_ID:'QA_TEST',R1_STATUS:'PASS',R2_STATUS:'PASS',R3_STATUS:'PASS',ACTIVE:'Y',VIDEO_URL:'https://example.org/video',...over};return h.map(k=>r[k]).join(',')};
const csv=(...r)=>[h.join(','),...r].join('\n');
let count=0;function check(name,fn){fn();count++;console.log('PASS '+name)}
const a=educationRows(csv(row(2),row(1)));
check('sorted approved lessons',()=>assert.deepEqual(a.map(x=>x.id),['L1','L2']));
check('missing approval blocked',()=>assert.equal(educationRows(csv(row(1,{APPROVAL_ID:''}))).length,0));
check('rights blocked',()=>assert.equal(educationRows(csv(row(1,{RIGHTS_CLASS:'UNKNOWN'}))).length,0));
check('review blocked',()=>assert.equal(educationRows(csv(row(1,{R2_STATUS:'HOLD'}))).length,0));
check('inactive blocked',()=>assert.equal(educationRows(csv(row(1,{ACTIVE:'N'}))).length,0));
check('bad source blocked',()=>assert.throws(()=>educationRows(csv(row(1,{SOURCE_URL:'javascript:alert(1)'})))));
check('bad video blocked',()=>assert.throws(()=>educationRows(csv(row(1,{VIDEO_URL:'http://example.org'})))));
check('duplicate blocked',()=>assert.throws(()=>educationRows(csv(row(1),row(1)))));
check('order collision blocked',()=>assert.throws(()=>educationRows(csv(row(1),row(2,{ORDER:'1'})))));
check('list excludes body',()=>assert.equal(educationPayload(a,{type:'education_list'}).items[0].body,undefined));
check('exact detail',()=>assert.equal(educationPayload(a,{type:'education_detail',courseId:'QA',lessonId:'L1'}).lesson.body,'시험 본문'));
check('unknown lesson',()=>assert.equal(educationPayload(a,{type:'education_detail',courseId:'OTHER',lessonId:'L1'}).lesson,null));
delete process.env.BIBLE365_EDUCATION_APPROVED_CSV_URL;
const hold=await educationRequest({type:'education_list'});check('missing feed held',()=>assert.equal(hold.code,'APPROVAL_HOLD'));
async function call(req){let body='',headers={};const res={statusCode:0,setHeader(k,v){headers[k]=v},end(v){body=v}};await counsel(req,res);return {status:res.statusCode,body:JSON.parse(body),headers}}
const health=await call({method:'GET',query:{type:'counsel_health'}});check('health truthful',()=>{assert.equal(health.status,200);assert.equal(health.body.runtimeBound,false);assert.equal(health.body.ready,false)});
const post=await call({method:'POST',query:{type:'counsel_enqueue'},body:{question:'PRIVATE_FIXTURE'}});check('personal intake blocked',()=>{assert.equal(post.status,503);assert.ok(!JSON.stringify(post).includes('PRIVATE_FIXTURE'))});
console.log('P4_CONTRACT '+count+'/15 PASS');
