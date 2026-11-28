import { expect, test } from 'bun:test';
import { weeklyGoalScale } from '../src/domain/cardio-goals';
test('weekly targets scale across inclusive calendar windows and DST', () => {
  expect(weeklyGoalScale('2026-11-22', '2026-11-28')).toBe(1);
  expect(weeklyGoalScale('2026-10-30', '2026-11-28')).toBe(30 / 7);
  expect(weeklyGoalScale('2026-01-01', '2026-12-31')).toBe(365 / 7);
  expect(weeklyGoalScale('2026-03-07', '2026-03-13')).toBe(1);
});
