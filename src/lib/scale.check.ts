// Quick sanity check for the maths: `npm run check`.
import assert from 'node:assert/strict';
import {
  scaleFor, feetInchesToM, formatLength, formatHeight, checkHeight,
  roundThing, tallThing, walkTime,
} from './scale.ts';

const s = scaleFor(1.72);
const near = (a: number, b: number, tol = 0.01) =>
  assert.ok(Math.abs(a - b) / b < tol, `${a} not near ${b}`);

near(s.earth, 0.0570); // 5.7 cm
near(s.moon, 0.01555); // 1.6 cm
near(s.sun, 6.226); // 6.2 m
near(s.sunDistance, 669.4); // 669 m
near(s.iss, 0.001826); // 1.8 mm
near(feetInchesToM(5, 8), 1.7272);

assert.equal(formatLength(s.earth, 'metric'), '5.7 cm');
assert.equal(formatLength(s.iss, 'metric'), '1.8 mm');
assert.equal(formatLength(s.sunDistance, 'metric'), '669 m');
assert.equal(formatLength(s.earth, 'imperial'), '2.2 in');
assert.equal(formatHeight(1.7272, 'imperial'), '5 ft 8 in');
assert.equal(formatLength(s.sun, 'metric'), '6.2 m');
assert.equal(tallThing(s.sun), 'a bit taller than a giraffe');
assert.equal(roundThing(s.earth), 'a bit smaller than a tennis ball');
assert.equal(roundThing(s.moon), 'about the size of a marble');
assert.equal(walkTime(s.sunDistance), 'about 8 minutes on foot');
assert.equal(checkHeight(1.72), null);
assert.ok(checkHeight(-1));
assert.ok(checkHeight(12));

for (const [k, v] of Object.entries(s)) console.log(k.padEnd(12), v);
console.log('earth like', roundThing(s.earth), '| moon like', roundThing(s.moon));
console.log('ok');
