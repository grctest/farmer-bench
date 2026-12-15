import { describe, expect, test } from 'bun:test';
import { actionHint } from '../src/game/hints.ts';

// @lat: [[unit-dashboard-web#Web dashboard tests#hints]]
describe('action hints', () => {
  test('returns a curated hint by action id', () => {
    expect(actionHint({ id: 'plant', toolName: 'plant_field' })).toContain(
      'seedbed',
    );
  });

  test('falls back to the tool name', () => {
    expect(actionHint({ id: 'other', toolName: 'harvest_field' })).toContain(
      'maturity',
    );
  });

  test('labels read-only tools', () => {
    expect(actionHint({ id: 'other', toolName: 'get_herd_status' })).toContain(
      'read-only',
    );
  });

  test('returns nothing for an unknown mutation', () => {
    expect(
      actionHint({ id: 'other', toolName: 'mystery_tool' }),
    ).toBeUndefined();
  });
});
