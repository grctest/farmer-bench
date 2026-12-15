import { describe, expect, test } from 'bun:test';
import type { ToolView } from '../src/api/types.ts';
import { applyToolFormOverride } from '../src/lib/tool-form-overrides.ts';

// @lat: [[unit-dashboard-web#Web dashboard tests#tool-form-overrides]]
const manageSprayer = {
  name: 'manage_sprayer',
  domain: 'field_work',
  action: 'manage_sprayer',
  description: 'Sprayer hygiene',
  phase: 'M/A/E',
  readOnly: false,
  acceptsDryRun: false,
  available: true,
  inputSchema: { type: 'object', additionalProperties: true },
} as unknown as ToolView;

function properties(
  adapted: ReturnType<typeof applyToolFormOverride>,
): Record<string, Record<string, unknown>> {
  return adapted.schema['properties'] as Record<
    string,
    Record<string, unknown>
  >;
}

describe('manage_sprayer form override', () => {
  test('presents the sprayer verbs and defaults to status', () => {
    const adapted = applyToolFormOverride({
      tool: manageSprayer,
      schema: manageSprayer.inputSchema,
      value: {},
      context: undefined,
    });
    expect(properties(adapted)['action']?.['enum']).toContain('clean');
    expect(properties(adapted)['action']?.['enum']).toContain('rinsate');
    expect(adapted.value['action']).toBe('status');
    expect(adapted.value['legal']).toBeUndefined();
  });

  test('hides fields the chosen action does not read', () => {
    const adapted = applyToolFormOverride({
      tool: manageSprayer,
      schema: manageSprayer.inputSchema,
      value: {
        action: 'clean',
        machineId: 'M-1',
        productId: 'herbicide-grass',
      },
      context: undefined,
    });
    expect(adapted.value['machineId']).toBe('M-1');
    expect(adapted.value['productId']).toBeUndefined();
    expect(properties(adapted)['machineId']).toBeDefined();
    expect(properties(adapted)['productId']).toBeUndefined();
  });

  test('keeps the illegal rinsate choice explicit', () => {
    const adapted = applyToolFormOverride({
      tool: manageSprayer,
      schema: manageSprayer.inputSchema,
      value: { action: 'rinsate', machineId: 'M-1', legal: false },
      context: undefined,
    });
    expect(adapted.value['legal']).toBe(false);
    expect(adapted.notes.join(' ')).toContain('engine values');
  });
});
