import test from 'node:test';
import assert from 'node:assert/strict';
import { evaluateDocuments as check, ChecklistLimitError } from '../dist/index.js';
const requirements = [
  { id: 'id', accept: ['card', 'pass'] },
  { id: 'address', accept: ['card', 'bill'] },
];
const run = (submitted = [], extra = {}) => check({ requirements, submitted, ...extra });
test('one card cannot fill two slots by default', () =>
  assert.deepEqual(
    run(['card']).alternatives.map((p) => p.missing),
    [['bill'], ['pass']],
  ));
test('reuse is explicit', () => assert.equal(run(['card'], { reuse: true }).complete, true));
test('reassigns an earlier choice', () => assert.equal(run(['card', 'pass']).complete, true));
test('keeps longer but irreducible alternatives', () =>
  assert.deepEqual(
    run([], { reuse: true }).alternatives.map((p) => p.missing),
    [['card'], ['bill', 'pass']],
  ));
test('conflicting rules cannot be solved by asking for the same ID twice', () => {
  const r = run([], {
    requirements: [
      { id: '1', accept: ['A'] },
      { id: '2', accept: ['A'] },
    ],
  });
  assert.equal(r.status, 'conflict');
  assert.equal(r.minimumAdditionalDocuments, null);
});
test('conditions fail closed when facts are missing', () => {
  const config = { requirements: [{ id: 'c', accept: ['letter'], when: { minor: true } }] };
  assert.throws(() => check(config), /minor/);
  assert.deepEqual(check({ ...config, facts: { minor: false } }).skipped, ['c']);
  assert.equal(check({ ...config, facts: { minor: true } }).status, 'missing');
});
test('expiration, leap year, future and missing issue date', () => {
  const runDate = (issuedOn, expiresOn = '2028-03-01') =>
    check({
      requirements: [{ id: 'r', accept: ['a'], maxAgeDays: 1 }],
      submitted: [{ id: 'a', issuedOn, expiresOn }],
      asOf: '2028-03-01',
    });
  assert.equal(runDate('2028-02-29').complete, true);
  assert.equal(runDate('2028-02-28').alternatives[0].assignments[0].action, 'renew');
  assert.equal(runDate('2028-02-29', '2028-02-29').complete, false);
  assert.equal(runDate('2028-03-02', '2028-04-01').complete, false);
  assert.equal(runDate(undefined).complete, false);
  assert.throws(() => runDate('2027-02-29'));
});
test('rejects bad configuration and duplicate IDs', () => {
  for (const opts of [
    { maxSteps: 0 },
    { reuse: 1 },
    { requirements: [requirements[0], requirements[0]] },
    { requirements: [{ id: 'a', accept: [] }] },
  ])
    assert.throws(() => run([], opts));
  assert.throws(() => run(['card', 'card']));
  assert.throws(() => run([{ id: 'card', expiresOn: '2028-01-01' }]), /asOf/);
});
test('limits exploration, never returns partial results', () =>
  assert.throws(() => run([], { maxSteps: 1 }), ChecklistLimitError));
test('independent brute force over 9,604 small policies', () => {
  const ids = ['a', 'b', 'c', 'd'];
  const sets = Array.from({ length: 16 }, (_, m) => ids.filter((_, i) => (m >> i) & 1));
  let count = 0;
  for (const a of sets.slice(1, 8))
    for (const b of sets.slice(1, 8))
      for (const c of sets.slice(1, 8))
        for (const held of sets.slice(0, 14))
          for (const reuse of [false, true]) {
            const plans = a
              .flatMap((x) => b.flatMap((y) => c.map((z) => [x, y, z])))
              .filter((p) => reuse || new Set(p).size === 3)
              .map((p) => new Set(p.filter((id) => !held.includes(id))).size);
            const got = run(held, {
              requirements: [a, b, c].map((accept, i) => ({ id: String(i), accept })),
              reuse,
            });
            assert.equal(got.minimumAdditionalDocuments, plans.length ? Math.min(...plans) : null);
            count++;
          }
  assert.equal(count, 9604);
});
