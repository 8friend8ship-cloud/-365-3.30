import assert from 'node:assert/strict';
import {originalPassage} from '../src/services/verifiedPassages.mjs';
const refs=['야고보서 1:19','골로새서 3:23','빌립보서 2:4','마태복음 6:34','시편 121:1~2','잠언 29:5'];
for (const ref of refs) {const x=originalPassage(ref);assert(x?.items.length);assert(x.items.every(v=>v.text && !v.text.startsWith('말씀 요지')));assert(x.sourceUrl.startsWith('https://ebible.org/kor/'));console.log('PASS',ref);}
assert.equal(originalPassage('시편 121:1-2').items.length,2);
assert.equal(originalPassage('시편 121:1–2').items.length,2);
assert.equal(originalPassage('시편 121:1-3'),null);
assert.equal(originalPassage('시편 121:2-1'),null);
assert.equal(originalPassage('잠언 29:6'),null);
assert.equal(originalPassage('잠언 29:5 garbage'),null);
console.log('TOTAL 12 PASS');
