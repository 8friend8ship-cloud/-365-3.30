// Bounded on-device reflection routing. No network, storage, or raw-text output.
const rules = [
 ['SIT_ANXIETY', ['불안','걱정','두려','초조','긴장','무서']],
 ['SIT_FAMILY', ['가족','부부','부모','자녀','남편','아내','갈등','관계']],
 ['SIT_CAREER', ['직장','진로','이직','퇴사','취업','상사']],
 ['SIT_FINANCE', ['돈','재정','빚','부채','수입','생활비','대출']],
 ['SIT_GUILT', ['실패','죄책감','후회','실수','자책']],
 ['SIT_GRIEF', ['상실','슬픔','이별','장례','그리움']],
 ['SIT_LONELY', ['외로','소외','고립','혼자']],
 ['SIT_BURNOUT', ['봉사','사역','소진','번아웃','피곤','지쳤']]
];
const safety = /자살|자해|죽고\s*싶|살고\s*싶지|목숨을\s*끊|폭행|맞고\s*있|지금\s*위협|즉시\s*위험/;
export const reflectionSteps = {
 SIT_ANXIETY:'걱정 가운데 지금 확인된 사실 하나와 아직 모르는 것 하나는 무엇인가요?',
 SIT_FAMILY:'상대의 말을 듣는 일과 나를 지키는 경계 중 지금 필요한 것은 무엇인가요?',
 SIT_CAREER:'결정 전에 더 알아야 할 사실과 조언을 구할 사람은 누구인가요?',
 SIT_FINANCE:'이번 주 꼭 필요한 지출과 미룰 수 있는 지출은 무엇인가요?',
 SIT_GUILT:'다시 고칠 수 있는 행동과 이미 지나간 결과를 나눠 볼 수 있나요?',
 SIT_GRIEF:'오늘의 슬픔을 견디는 데 필요한 휴식이나 곁은 어떤 모습인가요?',
 SIT_LONELY:'부담 없이 연락할 수 있는 사람이나 머물 수 있는 공동체가 있나요?',
 SIT_BURNOUT:'지금 줄일 수 있는 일과 도움을 요청할 수 있는 일은 무엇인가요?'
};
export function classifyReflection(input, previous = '') {
 const q = typeof input === 'string' ? input.normalize('NFC').trim().slice(0,500) : '';
 if (safety.test(q)) return {kind:'safety'};
 if (!q) return {kind:'clarify'};
 const ranked = rules.map(([id,words]) => ({id, score:words.filter(w=>q.includes(w)).length})).sort((a,b)=>b.score-a.score);
 if (ranked[0].score > 0 && ranked[0].score > ranked[1].score) return {kind:'topic', topicId:ranked[0].id};
 if (ranked[0].score===0 && rules.some(([id])=>id===previous) && /^(그럼|그러면|어떻게|다음|좀 더)/.test(q)) return {kind:'topic',topicId:previous};
 return {kind:'clarify'};
}
