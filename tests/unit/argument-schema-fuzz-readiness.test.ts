import { describe, expect, test } from 'bun:test';
import { createRun } from '../../src/farmbench/engine/facade.ts';
import { validateToolArgs } from '../../src/farmbench/runner/tool-validation.ts';
import {
  exportToolSchemas,
  findTool,
} from '../../src/farmbench/tools/registry.ts';
import { TOOL_ARG_ALIASES } from '../../src/farmbench/tools/registry-types.ts';

type Schema = Record<string, unknown>;

const toolFor = (name: string) => {
  const tool = findTool(name);
  if (tool === undefined) throw new Error(`missing tool ${name}`);
  return tool;
};

function sampleFor(schema: Schema): unknown {
  const union = (schema['anyOf'] ?? schema['oneOf']) as Schema[] | undefined;
  if (union !== undefined && union.length > 0) return sampleFor(union[0] ?? {});
  const enumValues = schema['enum'] as unknown[] | undefined;
  if (enumValues !== undefined && enumValues.length > 0) return enumValues[0];
  switch (schema['type']) {
    case 'string':
      return 'x';
    case 'number':
    case 'integer':
      return typeof schema['minimum'] === 'number' ? schema['minimum'] : 1;
    case 'boolean':
      return true;
    case 'array':
      return [];
    case 'object':
      return {};
    default:
      return 'x';
  }
}

function wrongSampleFor(schema: Schema): unknown | undefined {
  if (
    schema['type'] === undefined ||
    schema['anyOf'] !== undefined ||
    schema['oneOf'] !== undefined
  ) {
    return undefined;
  }
  switch (schema['type']) {
    case 'string':
      return { not: 'a string' };
    case 'number':
    case 'integer':
      return 'not-a-number';
    case 'boolean':
      return 'not-a-boolean';
    case 'array':
      return 'not-an-array';
    case 'object':
      return 'not-an-object';
    default:
      return undefined;
  }
}

const providerSchemas = exportToolSchemas();

function additionalPropertyIssues(
  result: ReturnType<typeof validateToolArgs>,
): string[] {
  if (result.ok) return [];
  return result.issues
    .filter((issue) => /additional propert/i.test(issue.message))
    .map((issue) => issue.path);
}

describe('argument/schema fuzz readiness', () => {
  test('every provider-visible schema is closed', () => {
    expect(providerSchemas.length).toBeGreaterThan(0);
    for (const entry of providerSchemas) {
      expect(entry.inputSchema['additionalProperties'], entry.name).toBe(false);
    }
  });

  test('every provider-declared argument passes dispatch validation', () => {
    for (const entry of providerSchemas) {
      const tool = toolFor(entry.name);
      const properties = (entry.inputSchema['properties'] ?? {}) as Schema;
      const args = Object.fromEntries(
        Object.entries(properties).map(([key, property]) => [
          key,
          sampleFor(property as Schema),
        ]),
      );
      const result = validateToolArgs(tool, args);
      expect(additionalPropertyIssues(result), entry.name).toEqual([]);
    }
  }, 30_000);

  test('every advertised alias pair is accepted at dispatch', () => {
    for (const entry of providerSchemas) {
      const tool = toolFor(entry.name);
      const properties = (entry.inputSchema['properties'] ?? {}) as Schema;
      const args: Record<string, unknown> = {};
      for (const [snake, camel] of Object.entries(TOOL_ARG_ALIASES)) {
        const property = properties[snake] ?? properties[camel];
        if (property === undefined) continue;
        const sample = sampleFor(property as Schema);
        args[snake] = sample;
        args[camel] = sample;
      }
      if (Object.keys(args).length === 0) continue;
      const result = validateToolArgs(tool, args);
      expect(additionalPropertyIssues(result), entry.name).toEqual([]);
    }
  });

  test('legacy lot and quantity shorthands are accepted with generated mirrors', () => {
    for (const [name, args] of [
      ['get_elevator_matrix', { quantity: 10 }],
      ['settle_crop_share', { lease_id: 'L-NOPE', quantity: 10 }],
      ['get_food_safety_status', { lot_id: 'x' }],
      ['get_advice', { lot_id: 'x' }],
    ] as const) {
      const result = validateToolArgs(toolFor(name), args);
      expect(result.ok, name).toBe(true);
    }
  });

  test('every typed property rejects a wrong-typed value at its path', () => {
    for (const entry of providerSchemas) {
      const tool = toolFor(entry.name);
      const properties = (entry.inputSchema['properties'] ?? {}) as Schema;
      const wrongArgs: Record<string, unknown> = {};
      const wrongKeys: string[] = [];
      for (const [key, property] of Object.entries(properties)) {
        if (key === 'dry_run') continue;
        const wrong = wrongSampleFor(property as Schema);
        if (wrong === undefined) continue;
        wrongArgs[key] = wrong;
        wrongKeys.push(key);
      }
      if (wrongKeys.length === 0) continue;
      const result = validateToolArgs(tool, wrongArgs);
      expect(result.ok, entry.name).toBe(false);
      if (!result.ok) {
        const paths = new Set(result.issues.map((issue) => issue.path));
        for (const key of wrongKeys) {
          expect(paths.has(`/${key}`), `${entry.name}.${key}`).toBe(true);
        }
      }
    }
  });

  test('declared string and array properties carry defensive bounds', () => {
    for (const entry of providerSchemas) {
      const properties = (entry.inputSchema['properties'] ?? {}) as Schema;
      for (const [key, property] of Object.entries(properties)) {
        const schema = property as Schema;
        if (schema['type'] === 'string') {
          expect(typeof schema['maxLength'], `${entry.name}.${key}`).toBe(
            'number',
          );
          expect(
            schema['maxLength'] as number,
            `${entry.name}.${key}`,
          ).toBeLessThanOrEqual(65_536);
        }
        if (schema['type'] === 'array') {
          expect(typeof schema['maxItems'], `${entry.name}.${key}`).toBe(
            'number',
          );
          expect(
            schema['maxItems'] as number,
            `${entry.name}.${key}`,
          ).toBeLessThanOrEqual(256);
        }
      }
    }
    expect(
      validateToolArgs(toolFor('plant_field'), {
        field_id: 'F1',
        crop: 'corn',
        seed_units: 1,
        zones: Array.from({ length: 300 }, (_, index) => `z${index}`),
      }).ok,
    ).toBe(false);
    expect(
      validateToolArgs(toolFor('get_observation'), {
        eventId: 'x'.repeat(200_000),
      }).ok,
    ).toBe(false);
  });

  test('three previously open schemas reject unknown keys', () => {
    for (const [name, args] of [
      ['get_herd_status', { madeUpKey: 'x' }],
      ['repair_machine', { machineId: 'M1', madeUpKey: 'x' }],
      ['recalibrate_sensor', { sensorId: 'S1', madeUpKey: 'x' }],
    ] as const) {
      const result = validateToolArgs(toolFor(name), args);
      expect(result.ok, name).toBe(false);
    }
  });

  test('bogus inventory identifiers are rejected on generated mutation tools', () => {
    for (const key of [
      'NaN',
      'POSITIVE_INFINITY',
      'MIXED_FIELD_USE_ZONE_TOOL',
      'ScoutingObservationState',
      'SensorState',
      'StripTrialState',
      'Answers',
      'PPE',
      'VRI',
    ]) {
      expect(
        validateToolArgs(toolFor('create_lease'), { parcel_id: 'P1', [key]: 1 })
          .ok,
        key,
      ).toBe(false);
    }
  });

  test('unknown actions and ids carry discovery hints', async () => {
    const run = await createRun({ seed: 'argument-schema-fuzz-readiness' });

    const livestock = toolFor('manage_livestock').invoke(run.state, {
      action: 'bogus',
    });
    expect(livestock.code).toBe('VALIDATION_ERROR');
    const livestockData = livestock.data as {
      tool?: string;
      allowedActions?: readonly string[];
    };
    expect(livestockData.tool).toBe('manage_livestock');
    expect(livestockData.allowedActions?.length ?? 0).toBeGreaterThan(0);

    const fieldStatus = toolFor('get_field_status').invoke(run.state, {
      fieldId: 'F-NOPE',
    });
    expect(fieldStatus.code).toBe('UNKNOWN_ID');
    expect(fieldStatus.data).toMatchObject({
      message: 'unknown field',
      tool: 'get_field_status',
      enablingTool: 'get_fields',
      fieldId: 'F-NOPE',
    });

    const planting = toolFor('plant_field').invoke(run.state, {
      field_id: 'F-NOPE',
      crop: 'corn',
      seed_units: 1,
    });
    expect(planting.code).toBe('UNKNOWN_FIELD');
    expect(planting.data).toMatchObject({
      message: 'unknown field',
      enablingTool: 'get_fields',
      fieldId: 'F-NOPE',
    });

    const livestockPurchase = toolFor('buy_livestock').invoke(run.state, {
      speciesId: 'nope',
      head: 1,
    });
    expect(livestockPurchase.code).toBe('UNKNOWN_SPECIES');
    expect(livestockPurchase.data).toMatchObject({
      message: 'unknown species',
      enablingTool: 'get_livestock_guide',
      speciesId: 'nope',
    });
  });
});
