import { describe, expect, test } from 'bun:test';
import type { ToolView } from '../src/api/types.ts';
import {
  focusToolSchema,
  missingRequired,
  schemaWords,
} from '../src/lib/tool-schema.ts';

// @lat: [[unit-dashboard-web#Web dashboard tests#tool-schema]]
function tool(overrides: Partial<ToolView> = {}): ToolView {
  return {
    name: 'repair_machine',
    domain: 'machinery',
    action: 'repair',
    description: 'Repair a machine at its engine-calculated cost.',
    phase: 'M/A/E',
    readOnly: false,
    acceptsDryRun: true,
    available: true,
    inputSchema: {
      type: 'object',
      required: ['machine_id'],
      properties: {
        machine_id: { type: 'string' },
        condition_gain: { type: 'integer' },
      },
    },
    inputSchemaGenerated: true,
    ...overrides,
  };
}

function propertyKeys(schema: Record<string, unknown>): string[] {
  const properties = schema['properties'];
  return typeof properties === 'object' && properties !== null
    ? Object.keys(properties)
    : [];
}

describe('tool schema focus', () => {
  test('splits camel case and snake case into words', () => {
    expect(schemaWords('machineId repair_time')).toEqual([
      'machine',
      'repair',
      'time',
    ]);
  });

  test('collapses alias pairs to snake_case', () => {
    const focused = focusToolSchema(
      tool({
        inputSchema: {
          type: 'object',
          properties: {
            herdId: { type: 'string' },
            herd_id: { type: 'string' },
            dry_run: { type: 'boolean' },
          },
        },
      }),
    );
    expect(propertyKeys(focused)).toEqual(['herd_id', 'dry_run']);
  });

  test('keeps a camel key when no snake alias exists', () => {
    const focused = focusToolSchema(
      tool({
        inputSchema: {
          type: 'object',
          properties: { machineId: { type: 'string' } },
        },
      }),
    );
    expect(propertyKeys(focused)).toEqual(['machineId']);
  });
});

describe('missing required fields', () => {
  const schema = {
    type: 'object',
    required: ['machine_id'],
    properties: { machine_id: { type: 'string' } },
  };

  test('reports an absent required value', () => {
    expect(missingRequired(schema, {})).toBe('machine_id is required');
  });

  test('accepts a filled value', () => {
    expect(missingRequired(schema, { machine_id: 'M-1' })).toBeUndefined();
  });

  test('reports an entity with no records', () => {
    expect(
      missingRequired(
        {
          type: 'object',
          required: ['herd_id'],
          properties: { herd_id: { type: 'string' } },
        },
        { herd_id: 'H-1' },
        { herd_id: [] },
      ),
    ).toBe('No herd_id records are available');
  });
});
