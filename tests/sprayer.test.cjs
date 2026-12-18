// node --test tests/
const test = require('node:test');
const assert = require('node:assert/strict');
const S = require('../tools/sprayer.js');

const near = (actual, expected, tol, msg) => assert.ok(Math.abs(actual - expected) <= tol, `${msg}: ${actual} vs ${expected}`);

test('5940 is 60 minutes times 43,560 x 12 / 5,280', () => {
  assert.equal(60 * 43560 * 12 / 5280, S.CONSTANT);
});

test('GPA = GPM x 5940 / (MPH x W)', () => {
  // 0.4 gal/min, 6 mph, 20-inch spacing: 0.4 x 5940 / 120 = 19.8 GPA
  near(S.gallonsPerAcre(0.4, 6, 20), 19.8, 1e-12, 'worked example');
  near(S.gallonsPerAcre(0.3, 5, 30), 11.88, 1e-12, '30-inch spacing');
  assert.ok(Number.isNaN(S.gallonsPerAcre(0.4, 0, 20)), 'zero speed');
  assert.ok(Number.isNaN(S.gallonsPerAcre(-1, 5, 20)), 'negative flow');
});

test('the rearranged forms agree with each other', () => {
  const gpa = 15, mph = 8, w = 20;
  const gpm = S.nozzleFlowNeeded(gpa, mph, w);
  near(gpm, 15 * 8 * 20 / 5940, 1e-12, 'flow needed');
  near(S.gallonsPerAcre(gpm, mph, w), gpa, 1e-12, 'round trip');
  near(S.speedNeeded(gpa, gpm, w), mph, 1e-12, 'speed needed');
});

test('ounces per minute from a catch test convert at 128 fl oz a gallon', () => {
  near(S.ouncesPerMinuteToGpm(51.2), 0.4, 1e-12, '51.2 oz/min');
  near(S.gpmToOuncesPerMinute(0.25), 32, 1e-12, '0.25 gpm');
});

test('metric: L/ha equals 600 x L/min / (km/h x spacing in metres)', () => {
  for (const [lpm, kmh, cm] of [[1.2, 8, 50], [0.8, 12, 50], [2, 6, 25]]) {
    near(S.litresPerHectare(lpm, kmh, cm), 600 * lpm / (kmh * cm / 100), 1e-9, `${lpm} L/min ${kmh} km/h ${cm} cm`);
  }
  near(S.LHA_PER_GPA, 9.35396, 1e-5, 'L/ha per GPA');
  near(S.nozzleFlowNeededMetric(150, 8, 50), 150 * 8 * 0.5 / 600, 1e-9, 'metric flow needed');
});

test('acres per tank and product per tank (FSA2212 steps 10 and 11)', () => {
  // 200-gallon tank at 20 GPA = 10 acres; 1 quart per acre = 10 quarts (AGR-239's example)
  assert.deepEqual(S.tank(200, 20, 1), { areaPerTank: 10, productPerTank: 10 });
  assert.ok(Number.isNaN(S.tank(200, 20).productPerTank));
  assert.ok(Number.isNaN(S.tank(0, 20, 1).areaPerTank));
});

test('swath: passes, overlap and distance across a field', () => {
  const s = S.swath(60, 0, 600, 1320);
  assert.equal(s.passes, 10);
  assert.equal(s.effective, 60);
  assert.equal(s.overlapArea, 0);
  assert.equal(s.distance, 13200);
  const o = S.swath(60, 2, 600, 1320);
  assert.equal(o.effective, 58);
  near(o.overlapShare, 2 / 60, 1e-12, 'overlap share');
  assert.equal(o.passes, 11);                       // 60 + 10 x 58 = 640 ft >= 600 ft; 9 more passes would reach only 582 ft
  assert.equal(o.overlapArea, 10 * 2 * 1320);
  assert.equal(S.swath(60, 0, 40).passes, 1, 'field narrower than the implement');
  assert.equal(S.swath(30, 0, 90).passes, 3, 'exact fit');
  assert.ok(S.swath(30, 30, 90).error, 'overlap as wide as the implement');
});

test('field capacity: mph x feet / 8.25 acres an hour, km/h x m / 10 ha an hour', () => {
  near(S.acresPerHour(5, 33), 20, 1e-12, '5 mph, 33 ft');
  near(S.hectaresPerHour(10, 20), 20, 1e-12, '10 km/h, 20 m');
  // The same job in both unit systems agrees.
  near(S.acresPerHour(5, 33) * S.HA_PER_ACRE, S.hectaresPerHour(5 * S.KM_PER_MI, 33 * 0.3048), 1e-9, 'units agree');
});

test('nozzle catch test: nozzles more than 10% from the boom average (FSA2212)', () => {
  const r = S.nozzleCheck([50, 52, 49, 51, 40, 58]);
  near(r.average, 50, 1e-12, 'average');
  assert.deepEqual(r.outside.map((o) => o.nozzle), [5, 6]);        // 40 is 20% low, 58 is 16% high
  assert.deepEqual(S.nozzleCheck([50, 55, 45]).outside, [], 'exactly 10% is inside');
  assert.ok(S.nozzleCheck([]).error);
});
