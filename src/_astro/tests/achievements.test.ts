import { describe, expect, test } from 'bun:test';
import {
  evaluateAchievements,
  newlyEarned,
  toolsFromJournal,
} from '../src/game/achievements.ts';

// @lat: [[unit-dashboard-web#Web dashboard tests#achievements]]
const journal = (calls: string[]) =>
  calls.map((entry, index) => ({
    id: String(index),
    calls: entry,
  }));

describe('achievements', () => {
  test('collects tool names from journal calls and skips bad lines', () => {
    const tools = toolsFromJournal([
      ...journal([
        JSON.stringify([{ name: 'plant_field', args: {} }]),
        JSON.stringify([{ name: 'harvest_field' }, { name: 'sell_spot' }]),
        '{not json',
      ]),
      {},
    ]);
    expect([...tools].sort()).toEqual([
      'harvest_field',
      'plant_field',
      'sell_spot',
    ]);
  });

  test('earns milestones from deeds and the calendar', () => {
    const achievements = evaluateAchievements({
      tools: new Set([
        'plant_field',
        'harvest_field',
        'sell_spot',
        'hire_worker',
        'hire_contractor',
        'manage_livestock',
      ]),
      actions: 12,
      day: 9,
    });
    const earned = new Set(
      achievements.filter((entry) => entry.earned).map((entry) => entry.id),
    );
    for (const id of [
      'first-step',
      'plant',
      'harvest',
      'sale',
      'livestock',
      'hire',
      'contractor',
      'diligent',
      'week',
    ]) {
      expect(earned.has(id)).toBe(true);
    }
    expect(earned.has('hedge')).toBe(false);
  });

  test('a fresh farm has nothing earned', () => {
    const achievements = evaluateAchievements({
      tools: new Set(),
      actions: 0,
      day: 1,
    });
    expect(achievements.every((entry) => !entry.earned)).toBe(true);
  });

  test('newlyEarned reports only first-time unlocks', () => {
    const current = evaluateAchievements({
      tools: new Set(['plant_field']),
      actions: 1,
      day: 1,
    });
    expect(
      newlyEarned(current, new Set(['first-step'])).map((entry) => entry.id),
    ).toEqual(['plant']);
    expect(newlyEarned(current, new Set(['first-step', 'plant']))).toEqual([]);
  });
});
