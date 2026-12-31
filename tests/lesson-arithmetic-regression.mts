import assert from 'node:assert/strict';
import { arithmeticError } from '../api/_lessonArithmetic.ts';
for(const correct of ['3 × 312 = 936','56 divided by 7 = 8','3 multiplied by 8 = 24','5 ÷ 4 = 1, remainder 1','5 into 8 = 1 (with remainder 3)','1/2 = 2/4','2/3 < 3/4','-3/4 < -2/3','3/6 = 1/2','Thinking 1/3 > 1/2 (which is wrong).','Ravi claims 2/3 > 3/4. Explain his error.','Common mistake: Students think -7/8 > -3/8 because 7 > 3. But this is incorrect.','25 × 24 = 600','548.36 ÷ 28 ≈ 19.5843'])assert.equal(arithmeticError(correct),null,correct);
for(const wrong of ['Mercury error aside: 3 × 8 = 21','235.68 ÷ 18 = 13.09','5 ÷ 4 = 2, remainder 1','548.36 ÷ 28 = 19.585','2/3 > 3/4','1/0 = 3'])assert.ok(arithmeticError(wrong),wrong);
console.log('PASS: explicit arithmetic and fraction comparisons checked without executing generated code; approximate results distinguished.');
