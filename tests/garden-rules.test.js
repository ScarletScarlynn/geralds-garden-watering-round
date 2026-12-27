import test from 'node:test';
import assert from 'node:assert/strict';

import {
  createGarden,
  spawnDrop,
  updateGarden,
  catchDrop,
  spillDrop,
  getBedAtPoint,
  isRoundComplete,
  getGardenReport
} from '../src/garden-rules.js';

function makeGarden() {
  return createGarden([
    { id: 'bed-a', x: 10, y: 80, w: 100, h: 40, target: 2 },
    { id: 'bed-b', x: 150, y: 80, w: 90, h: 40, target: 1 }
  ]);
}

test('bed water targets and bloom detection work', () => {
  const garden = makeGarden();
  const bedA = garden.beds[0];

  catchDrop(garden, { id: 1, resolved: false }, bedA);
  assert.equal(bedA.water, 1);
  assert.equal(bedA.bloomed, false);
  assert.equal(garden.bedsBloomed, 0);

  catchDrop(garden, { id: 2, resolved: false }, bedA);
  assert.equal(bedA.water, 2);
  assert.equal(bedA.bloomed, true);
  assert.equal(garden.bedsBloomed, 1);
});

test('drop catching resolves to the bed under the drop', () => {
  const garden = makeGarden();
  const bedA = garden.beds[0];

  const drop = spawnDrop(garden, bedA.x + 20, bedA.y - 20);
  updateGarden(garden, 1000, 200);

  assert.equal(drop.resolved, true);
  assert.equal(garden.drops.length, 0);
  assert.equal(garden.caughtDrops, 1);
  assert.equal(bedA.water, 1);
});

test('spill detection increments incident count and applies penalty', () => {
  const garden = makeGarden();
  const initialScore = garden.score;

  const drop = spawnDrop(garden, 130, 60); // between beds
  updateGarden(garden, 1200, 200);

  assert.equal(drop.resolved, true);
  assert.equal(garden.spilledDrops, 1);
  assert.equal(garden.score, Math.max(0, initialScore - garden.config.spillPenalty));
});

test('round completes when every bed blooms', () => {
  const garden = makeGarden();

  catchDrop(garden, { id: 1, resolved: false }, garden.beds[0]);
  catchDrop(garden, { id: 2, resolved: false }, garden.beds[0]);
  catchDrop(garden, { id: 3, resolved: false }, garden.beds[1]);

  assert.equal(isRoundComplete(garden), true);
  const report = getGardenReport(garden);
  assert.deepEqual(report.beds.map((b) => b.bloomed), [true, true]);
  assert.equal(report.bedsBloomed, 2);
  assert.equal(report.roundComplete, true);
});

test('getBedAtPoint respects bed boundaries', () => {
  const garden = makeGarden();
  const bedA = garden.beds[0];

  assert.equal(getBedAtPoint(garden, bedA.x + 5, bedA.y + 5), bedA);
  assert.equal(getBedAtPoint(garden, bedA.x - 1, bedA.y + 5), null);
  assert.equal(getBedAtPoint(garden, bedA.x + 5, bedA.y - 1), null);
  assert.equal(getBedAtPoint(garden, bedA.x + bedA.w + 1, bedA.y + 5), null);
});
