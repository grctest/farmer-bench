import { describe, expect, test } from 'bun:test';
import {
  actionLabelForTool,
  humanDomain,
  humanToolName,
  toolDisplayName,
} from '../src/game/tool-labels.ts';
import type { GameActionView } from '../src/game/types.ts';

// @lat: [[unit-dashboard-web#Web dashboard tests#tool-labels]]
function action(overrides: Partial<GameActionView>): GameActionView {
  return {
    id: 'act',
    verb: 'market',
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

describe('tool labels', () => {
  test('turns read tools into player verbs', () => {
    expect(humanToolName('get_elevator_slots')).toBe('Check elevator slots');
    expect(humanToolName('list_market_prices')).toBe('Check market prices');
    expect(humanToolName('inspect_soil_test')).toBe('Inspect soil test');
  });

  test('keeps unknown tool words but drops underscores', () => {
    expect(humanToolName('submit_turn')).toBe('Submit turn');
  });

  test('prefers the catalog label when the action exists', () => {
    const actions = [
      action({ id: 'book-delivery', label: 'Book a delivery', toolName: 'get_elevator_slots' }),
    ];
    expect(actionLabelForTool(actions, 'get_elevator_slots')).toBe(
      'Book a delivery',
    );
    expect(toolDisplayName(actions, 'get_elevator_slots')).toBe(
      'Book a delivery',
    );
    expect(toolDisplayName(actions, 'unknown_tool')).toBe('Unknown tool');
    expect(toolDisplayName(actions, undefined)).toBe('Open');
  });

  test('humanises a domain id', () => {
    expect(humanDomain('field_work')).toBe('Field work');
    expect(humanDomain('markets')).toBe('Markets');
  });
});
