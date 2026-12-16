import { describe, expect, test } from 'bun:test';
import { readdirSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { validateToolArgs } from '../../../src/farmbench/runner/tool-validation.ts';
import {
  ALL_TOOL_ARG_KEYS,
  COMMON_TOOL_ARG_KEYS,
  fallbackArgKeysFor,
  TOOL_ARG_KEYS_BY_NAME,
  toolArgSchema,
} from '../../../src/farmbench/tools/input-schema-fallbacks.ts';
import {
  exportToolSchemas,
  findTool,
  toolAcceptsDryRun,
} from '../../../src/farmbench/tools/registry.ts';

// @lat: [[unit-tools#Tool unit tests#schema-handler-parity]]
const providerSchemas = new Map(
  exportToolSchemas().map((entry) => [entry.name, entry] as const),
);

function schemaProperties(name: string): Record<string, unknown> {
  const entry = providerSchemas.get(name);
  if (entry === undefined) throw new Error(`no provider schema for ${name}`);
  return (entry.inputSchema['properties'] ?? {}) as Record<string, unknown>;
}

describe('tool schema / handler argument parity', () => {
  test('objective-critical arguments are expressible on every tool', () => {
    const critical = [
      'field_id',
      'fieldId',
      'shelterKind',
      'heated',
      'hours',
      'mm',
      'depthMm',
      'siteKind',
      'stopRule',
      'transport',
      'weightKg',
      'supersOn',
      'fallPlan',
      'machine_id',
      'operator',
      'coloniesForaging',
    ];
    for (const key of critical) {
      expect(ALL_TOOL_ARG_KEYS, `vocabulary:${key}`).toContain(key);
      expect(COMMON_TOOL_ARG_KEYS, `common:${key}`).toContain(key);
      expect(fallbackArgKeysFor('manage_bees'), `fallback:${key}`).toContain(
        key,
      );
    }
  });

  test('audited tools advertise the arguments their handlers read', () => {
    const cases: readonly (readonly [string, readonly string[]])[] = [
      [
        'manage_storage',
        [
          'airTemperatureC',
          'relativeHumidityPct',
          'airflowHours',
          'exchangeRatePerHour',
          'capacityBuPerHour',
          'fuelLitresPerBu',
          'dryingTempC',
          'exposureHours',
        ],
      ],
      [
        'manage_bees',
        [
          'siteKind',
          'forageTarget',
          'tMaxC',
          'tMinC',
          'windMs',
          'precipMm',
          'blooming',
          'shadePct',
          'floralPurityPct',
          'crystallized',
          'residueViolation',
          'storageBookedLb',
          'supersOn',
          'coloniesForaging',
          'standId',
        ],
      ],
      [
        'manage_livestock',
        [
          'shelterKind',
          'heated',
          'hours',
          'brooderTempC',
          'creepZoneWarmed',
          'coloniesForaging',
        ],
      ],
      ['irrigate_field', ['mm', 'depthMm', 'depth_mm']],
      ['plant_field', ['plantingDay', 'replant']],
      [
        'fertilise_field',
        [
          'fallPlan',
          'applicationDay',
          'nitrogenForm',
          'soilTempC',
          'inhibitorUsed',
          'springPrecipMm',
        ],
      ],
      [
        'sell_product',
        ['weightKg', 'weight', 'transport', 'transportCondition'],
      ],
      [
        'send_to_processing',
        ['weightKg', 'pickupDay', 'transport', 'transportCondition'],
      ],
      [
        'spray_field',
        ['stopRule', 'windMs', 'driftOverride', 'sprayNowOverride'],
      ],
      ['verify_ecosystem_credits', ['loggedActions']],
      ['cancel_ecosystem_enrollment', ['recordId', 'reversalPct']],
    ];
    for (const [tool, keys] of cases) {
      const properties = schemaProperties(tool);
      for (const key of keys) {
        expect(Object.hasOwn(properties, key), `${tool}.${key}`).toBe(true);
      }
    }
  });

  test('complex arguments have typed schema fragments', () => {
    expect(toolArgSchema('heated')).toEqual({ type: 'boolean' });
    expect(toolArgSchema('supersOn')).toEqual({ type: 'boolean' });
    expect(toolArgSchema('coloniesForaging')).toEqual({ type: 'boolean' });
    expect(toolArgSchema('hours')).toEqual({ type: 'number' });
    expect(toolArgSchema('mm')).toEqual({ type: 'number' });
    expect(toolArgSchema('weightKg')).toEqual({ type: 'number' });
    expect(toolArgSchema('siteKind')).toEqual({ type: 'string' });
    expect(toolArgSchema('transport')).toEqual({ type: 'string' });
    expect(toolArgSchema('loggedActions')).toEqual({
      type: 'array',
      items: { type: 'string' },
    });
    expect(toolArgSchema('fallPlan')).toMatchObject({
      type: 'object',
      properties: {
        inhibitorUsed: { type: 'boolean' },
        springPrecipMm: { type: 'number' },
      },
    });
    const stopRule = toolArgSchema('stopRule') as {
      anyOf: Record<string, unknown>[];
    };
    expect(stopRule.anyOf.some((branch) => branch['type'] === 'string')).toBe(
      true,
    );
    expect(
      stopRule.anyOf.some(
        (branch) =>
          (branch['type'] as string | undefined) === 'object' &&
          Object.hasOwn(
            (branch['properties'] ?? {}) as Record<string, unknown>,
            'windKphMax',
          ),
      ),
    ).toBe(true);
  });

  test('dry_run is rejected on tools that do not support it', () => {
    const unsupported = findTool('get_fields');
    const supported = findTool('plant_field');
    if (unsupported === undefined || supported === undefined) {
      throw new Error('missing validation fixture tools');
    }
    expect(toolAcceptsDryRun('get_fields')).toBe(false);
    expect(toolAcceptsDryRun('plant_field')).toBe(true);
    expect(validateToolArgs(unsupported, { dry_run: true }).ok).toBe(false);
    expect(
      validateToolArgs(supported, {
        dry_run: true,
        field_id: 'F-001',
        crop: 'corn',
        seed_units: 1,
      }).ok,
    ).toBe(true);
    expect(Object.hasOwn(schemaProperties('get_fields'), 'dry_run')).toBe(
      false,
    );
    expect(Object.hasOwn(schemaProperties('plant_field'), 'dry_run')).toBe(
      true,
    );
  });

  test('reported-missing tools have ready fallback schema entries', () => {
    const expected: Readonly<Record<string, readonly string[]>> = {
      repair_tile: ['field_id', 'repairCostCents'],
      get_replant_advice: ['fieldId', 'plantingDay'],
      refuel_generator: ['litres', 'grade'],
      get_winter_ration: ['herdId', 'shelterKind'],
      schedule_haul_booking: ['pickupDay', 'weightKg', 'transport'],
    };
    for (const [name, keys] of Object.entries(expected)) {
      const entry = TOOL_ARG_KEYS_BY_NAME[name];
      expect(entry, name).toBeDefined();
      for (const key of keys) {
        expect(entry as readonly string[], `${name}.${key}`).toContain(key);
      }
    }
  });

  test('handler argument reads are covered by the global key vocabulary', () => {
    const toolsRoot = fileURLToPath(
      new URL('../../../src/farmbench/tools/', import.meta.url),
    );
    const files: string[] = [];
    const walk = (dir: string): void => {
      for (const entry of readdirSync(dir, { withFileTypes: true })) {
        const path = `${dir}${entry.name}`;
        if (entry.isDirectory()) walk(path.endsWith('/') ? path : `${path}/`);
        else if (entry.name.endsWith('.ts')) files.push(path);
      }
    };
    walk(toolsRoot);
    const patterns = [
      /\b(?:input|args|record|raw)\s*\[\s*'([A-Za-z_][A-Za-z0-9_]*)'\s*\]/g,
      /\b(?:stringArg|numberArg|requiredStringArg|requiredNumberArg|optionalStringArg|stringArgAny)\s*\(\s*\w+\s*,\s*'([A-Za-z_][A-Za-z0-9_]*)'/g,
    ];
    const vocabulary = new Set(ALL_TOOL_ARG_KEYS);
    const missing = new Set<string>();
    for (const file of files) {
      const source = readFileSync(file, 'utf8');
      for (const pattern of patterns) {
        for (const match of source.matchAll(pattern)) {
          const key = match[1];
          if (key !== undefined && !vocabulary.has(key)) missing.add(key);
        }
      }
    }
    expect([...missing].sort()).toEqual([
      'actingAs',
      'adviceReadId',
      'allowEarly',
      'animalTag',
      'applicationRateMmPerHour',
      'application_rate_mm_per_hour',
      'binId',
      'bufferMRequired',
      'bushels_bu',
      'candidateIndex',
      'clampCondition',
      'clampHoldDays',
      'confirm',
      'consent',
      'consultationId',
      'contractorBookingId',
      'contractorId',
      'days_since_fec',
      'decision',
      'diversion',
      'energyCostCentsPerKwh',
      'evidenceArtifactId',
      'fec_epg',
      'frostProtection',
      'growth_stage_at_application',
      'guardianHerdId',
      'haySoaked',
      'hay_soaked',
      'holdingTempC',
      'interSeed',
      'interseed',
      'lactating',
      'padTemperatureC',
      'padWaterFraction',
      'pad_temperature_c',
      'pad_water_fraction',
      'projectionArtifactId',
      'rateLPerAc',
      'recommendationId',
      'reinstate',
      'replacementLotId',
      'requestId',
      'requestKey',
      'requiredBufferM',
      'reserve',
      'result',
      'sampleId',
      'seedUnit',
      'sell',
      'silageFrozen',
      'silage_frozen',
      'sqFt',
      'strict',
      'strictLabelMode',
      'strict_label_mode',
      'tagId',
      'testKind',
      'traffic_override',
      'use',
      'verified',
      'weekIndex',
      'zoneBufferM',
    ]);
  });
});

describe('generated tool dispatch schema', () => {
  const seed = 'boundary-generated-closed';
  const tool = findTool('get_observation');
  const closedTool = findTool('plant_field');
  if (
    tool === undefined ||
    tool.validationInputSchema === undefined ||
    closedTool === undefined ||
    closedTool.validationInputSchema === undefined
  ) {
    throw new Error('missing generated validation fixture tool');
  }

  test(`P-1 (${seed}) rejects unknown keys at dispatch`, () => {
    const schema = closedTool.validationInputSchema as {
      readonly additionalProperties?: unknown;
    };
    expect(schema.additionalProperties).toBe(false);
    const result = validateToolArgs(closedTool, { not_a_tool_argument: 1 });
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.issues.map((issue) => issue.message)).toContain(
        'must NOT have additional properties',
      );
    }
  });

  test(`P-2 (${seed}) rejects wrong-typed numeric arguments`, () => {
    const result = validateToolArgs(tool, { hours: 'two' });
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.issues.map((issue) => issue.path)).toContain('/hours');
    }
  });

  test(`P-3 (${seed}) accepts snake_case aliases still read by handlers`, () => {
    expect(validateToolArgs(tool, { field_id: 'F-001' }).ok).toBe(true);
    expect(validateToolArgs(tool, { crop_id: 'corn' }).ok).toBe(true);
    expect(validateToolArgs(tool, { depth_mm: 12 }).ok).toBe(true);
  });
});
