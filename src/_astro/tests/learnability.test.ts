import { describe, expect, test } from 'bun:test';
import {
  coachVisible,
  planUnlockHint,
  planUnlocked,
  questLadder,
} from '../src/game/learnability.ts';
import type { GameObjective } from '../src/game/tutorial.ts';

// @lat: [[unit-dashboard-web#Web dashboard tests#learnability]]
function objective(id: string, done = false): GameObjective {
  return { id, label: id, hint: `do ${id}`, done };
}

describe('quest ladder', () => {
  test('puts the first unfinished quest up front and keeps the rest back', () => {
    const ladder = questLadder([
      objective('a', true),
      objective('b'),
      objective('c'),
      objective('d'),
      objective('e'),
    ]);
    expect(ladder.next?.id).toBe('b');
    expect(ladder.upcoming.map((entry) => entry.id)).toEqual(['c', 'd']);
    expect(ladder.rest.map((entry) => entry.id)).toEqual(['e']);
    expect(ladder.done).toBe(1);
    expect(ladder.total).toBe(5);
  });

  test('has no next quest when everything is done', () => {
    const ladder = questLadder([objective('a', true), objective('b', true)]);
    expect(ladder.next).toBeUndefined();
    expect(ladder.done).toBe(2);
  });
});

describe('plan unlock', () => {
  test('opens on the third day or after three chores', () => {
    expect(planUnlocked({ day: 1, actions: 0 })).toBe(false);
    expect(planUnlocked({ day: 3, actions: 0 })).toBe(true);
    expect(planUnlocked({ day: 1, actions: 3 })).toBe(true);
  });

  test('hints the thresholds while locked and the benefit once open', () => {
    expect(planUnlockHint({ day: 1, actions: 0 })).toContain('day 3');
    expect(planUnlockHint({ day: 1, actions: 0 })).toContain('3 chores');
    expect(planUnlockHint({ day: 4, actions: 0 })).toContain('Batch');
  });
});

describe('coach mark', () => {
  const base = { day: 1, actions: 0, objectivesDone: 0, dismissed: false };

  test('shows on the first days until dismissed or a few chores are done', () => {
    expect(coachVisible(base)).toBe(true);
    expect(coachVisible({ ...base, dismissed: true })).toBe(false);
    expect(coachVisible({ ...base, actions: 6 })).toBe(false);
    expect(coachVisible({ ...base, objectivesDone: 2 })).toBe(false);
    expect(coachVisible({ ...base, day: 3 })).toBe(false);
  });
});
