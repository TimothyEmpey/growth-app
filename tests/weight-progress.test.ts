import { expect, test } from 'bun:test';
import { weightProgress } from '../src/domain/weight-progress';

test('goal progress follows the selected window baseline for loss and gain', () => {
  expect(weightProgress(200, 180, 160)?.progress).toBe(0.5);
  expect(weightProgress(190, 180, 160)?.progress).toBeCloseTo(1 / 3);
  expect(weightProgress(160, 170, 180)?.progress).toBe(0.5);
  expect(weightProgress(200, 210, 160)?.progress).toBe(0);
  expect(weightProgress(200, 150, 160)?.progress).toBe(1);
  expect(weightProgress(180, 180, 160)?.progress).toBe(0);
  expect(weightProgress(180, 180, 180)?.progress).toBe(1);
  expect(weightProgress(undefined, 180, 160)).toBeNull();
});
