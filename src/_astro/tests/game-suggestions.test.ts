import { describe, expect, test } from 'bun:test';
import type { TurnContext } from '../src/api/types.ts';
import { buildSuggestions } from '../src/game/suggestions.ts';

function tools(...names: string[]): TurnContext['tools'] {
  return names.map((name) => ({
    name,
    available: true,
  })) as unknown as TurnContext['tools'];
}

function context(overrides: Partial<TurnContext>): TurnContext {
  return {
    fields: [],
    herds: [],
    alerts: [],
    deadlines: [],
    tools: [],
    ...overrides,
  } as unknown as TurnContext;
}

describe('guided farm suggestions', () => {
  test('suggests planting an empty field', () => {
    const suggestions = buildSuggestions(
      context({
        fields: [{ fieldId: 'F-001' }],
        tools: tools('plant_field'),
      }),
    );
    expect(suggestions.map((entry) => entry.id)).toContain('plant');
  });

  test('suggests harvesting a mature field', () => {
    const suggestions = buildSuggestions(
      context({
        fields: [{ fieldId: 'F-001', cropId: 'corn', stage: 'mature' }],
        tools: tools('harvest_field'),
      }),
    );
    expect(suggestions.map((entry) => entry.id)).toContain('harvest');
  });

  test('suggests tending a herd', () => {
    const suggestions = buildSuggestions(
      context({
        herds: [{ herdId: 'H-001' }],
        tools: tools('manage_livestock'),
      }),
    );
    expect(suggestions.map((entry) => entry.id)).toContain('feed');
  });

  test('falls back to advancing the phase', () => {
    const suggestions = buildSuggestions(context({}));
    expect(suggestions.at(-1)?.id).toBe('advance');
  });

  test('ignores an alert whose tool is unavailable', () => {
    const suggestions = buildSuggestions(
      context({
        alerts: [{ message: 'Fix the fence', enablingTool: 'fence_check' }],
      }),
    );
    expect(suggestions.map((entry) => entry.reason)).not.toContain(
      'Fix the fence',
    );
  });
});
