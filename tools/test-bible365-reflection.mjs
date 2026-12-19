import assert from 'node:assert/strict';
import {classifyReflection,reflectionSteps} from '../src/services/reflectiveDialogue.mjs';
for (const [q,id] of [['걱정이 많아요','SIT_ANXIETY'],['가족과 갈등이 있어요','SIT_FAMILY'],['이직을 고민해요','SIT_CAREER'],['생활비가 부족해요','SIT_FINANCE'],['실수해서 후회돼요','SIT_GUILT'],['상실의 슬픔이 커요','SIT_GRIEF'],['외로워요','SIT_LONELY'],['번아웃으로 지쳤어요','SIT_BURNOUT']]){
 assert.deepEqual(classifyReflection(q),{kind:'topic',topicId:id});assert.ok(reflectionSteps[id]);
}
assert.equal(classifyReflection('지금 죽고 싶어요').kind,'safety');
assert.equal(classifyReflection('가족이 폭행하고 있어요').kind,'safety');
assert.equal(classifyReflection('안녕하세요').kind,'clarify');
assert.deepEqual(classifyReflection('그럼 어떻게 해요?','SIT_FAMILY'),{kind:'topic',topicId:'SIT_FAMILY'});
assert.equal(classifyReflection('가족과 돈').kind,'clarify');
assert.equal(JSON.stringify(classifyReflection('개인비밀 가족')).includes('개인비밀'),false);
console.log('Reflection routing: 14 checks passed');
