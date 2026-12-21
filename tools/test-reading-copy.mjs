import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {cleanReadingText as clean,readingTrackOK as ok} from '../src/services/readingCopy.mjs';
for (const v of ['이 원고의 음원은 준비 중입니다.','음원 연결을 확인할 수 없습니다.','음원이 준비되어 있지 않습니다.','음원이준비되어있지 않습니다.','오디오 미제공','음원이 없습니다.']) {
  for (const track of ['A','B']) assert.equal(clean('여기.\n'+v+'\n끝.',track),'여기.\n\n끝.');
}
for (const v of ['근거 · 민수기 12:1-13','12월 22일 묵상에서 잠언 30:15-16 말씀을 읽으며 살펴봅니다.','요한복음 1장 3절에서 봅니다.','롬 5:2']) {
  const s=clean('처음.\n\n'+v+'\n\n다음.','A');
  assert.equal(s,'처음.\n\n다음.');assert.equal(clean(s,'A'),s);
}
for (const v of ['잠언 1:1','잠 1:1','잠언30:2~3']) { assert(!ok(v,'A'));assert(ok(v,'B')); }
assert(ok('요한복음 3:16','A'));assert(!ok('요한복음 3:16','B'));
assert.equal(clean('저녁 7:30에 모입니다.','A'),'저녁 7:30에 모입니다.');
assert(!/음원|audioStatus/.test(readFileSync(new URL('../src/components/ReadingScreen.tsx',import.meta.url),'utf8')));
console.log('Reading copy guards passed');
