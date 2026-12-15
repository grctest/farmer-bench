import { describe, expect, test } from 'bun:test';
import { pickRecommendation } from '../src/game/recommendation.ts';
import type { GameSuggestion } from '../src/game/suggestions.ts';
import type { GameObjective } from '../src/game/tutorial.ts';
import type { GameActionView } from '../src/game/types.ts';

// @lat: [[unit-dashboard-web#Web dashboard tests#recommendation]]
function action(overrides: Partial<GameActionView>): GameActionView {
  return {
    id: 'act',
    verb: 'crops',
    label: 'Do a chore',
    description: 'Do the chore.',
    toolName: 'do_chore',
    propertyKeys: [],
    suggestedValues: {},
    available: true,
    targets: [],
    inputs: [],
    ...overrides,
  };
}

function suggestion(id: string, actionId?: string): GameSuggestion {
  return {
    id,
    title: id,
    detail: `why ${id}`,
    label: id,
    reason: `why ${id}`,
    priority: 0,
    ...(actionId === undefined ? {} : { actionId }),
  };
}

describe('recommendation', () => {
  test('takes the first suggestion whose action is available', () => {
    const plant = action({ id: 'plant' });
    const result = pickRecommendation({
      suggestions: [suggestion('missing', 'nope'), suggestion('s', 'plant')],
      actions: [plant],
    });
    expect(result?.action.id).toBe('plant');
    expect(result?.reason).toBe('why s');
  });

  test('skips a suggested action that is not available', () => {
    const locked = action({ id: 'plant', available: false });
    const feed = action({ id: 'feed', verb: 'animals', toolName: 'manage_livestock' });
    const result = pickRecommendation({
      suggestions: [suggestion('s', 'plant')],
      actions: [locked, feed],
    });
    expect(result?.action.id).toBe('feed');
  });

  test('falls back to the next quest action', () => {
    const objective: GameObjective = {
      id: 'plant',
      label: 'Plant a crop',
      hint: 'Choose a field.',
      done: false,
      actionId: 'plant',
    };
    const result = pickRecommendation({
      suggestions: [],
      actions: [action({ id: 'plant' })],
      nextObjective: objective,
    });
    expect(result?.action.id).toBe('plant');
    expect(result?.reason).toContain('Next quest: Plant a crop');
  });

  test('prefers a harvest before an arbitrary action', () => {
    const result = pickRecommendation({
      suggestions: [],
      actions: [
        action({ id: 'odd', toolName: 'zzz_tool' }),
        action({ id: 'harvest', toolName: 'harvest_field' }),
      ],
    });
    expect(result?.action.id).toBe('harvest');
  });

  test('recommends moving the clock when nothing else is available', () => {
    const result = pickRecommendation({
      suggestions: [],
      actions: [
        action({ id: 'advance', verb: 'advance', available: true }),
      ],
    });
    expect(result?.action.id).toBe('advance');
    expect(result?.reason).toContain('move the clock');
  });

  test('returns nothing only when every action is unavailable', () => {
    expect(
      pickRecommendation({
        suggestions: [],
        actions: [action({ id: 'plant', available: false })],
      }),
    ).toBeUndefined();
  });
});
