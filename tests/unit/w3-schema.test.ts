/** W3: schema/cheat-sheet parity for the deduplicated v4 schema findings. */
import { describe, expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import {
  ALL_TOOL_ARG_KEYS,
  COMMON_TOOL_ARG_KEYS,
  fallbackArgKeysFor,
  TOOL_ARG_KEYS_BY_NAME,
  toolArgSchema,
} from '../../src/farmbench/tools/input-schema-fallbacks.ts';
import { exportToolSchemas } from '../../src/farmbench/tools/registry.ts';
import { TOOL_ARG_ALIASES } from '../../src/farmbench/tools/registry-types.ts';

// @lat: [[unit#Unit test suite#w3-schema]]
const providerSchemas = new Map(
  exportToolSchemas().map((entry) => [entry.name, entry] as const),
);

/**
 * True when a surface carries `key` under either spelling. The provider
 * projection collapses an alias pair to one canonical spelling, so parity is a
 * question about the concept, not one spelling.
 */
function hasArg(
  keys: readonly string[] | Record<string, unknown>,
  key: string,
): boolean {
  const has = Array.isArray(keys)
    ? (candidate: string) => keys.includes(candidate)
    : (candidate: string) => Object.hasOwn(keys, candidate);
  if (has(key)) return true;
  const camel = TOOL_ARG_ALIASES[key];
  if (camel !== undefined && has(camel)) return true;
  return Object.entries(TOOL_ARG_ALIASES).some(
    ([snake, camel]) => camel === key && has(snake),
  );
}

/** Every load-bearing handler arg cited by the touched v4 findings. */
const TOUCHED_TOOL_ARGS: Readonly<Record<string, readonly string[]>> = {
  complete_upkeep: ['action', 'itemId', 'item_id'],
  file_acreage_report: ['crop', 'filedAcres', 'filed_acres', 'yearIndex'],
  set_resume_conditions: ['workOrderId', 'conditions', 'action'],
  get_records_status: ['limit'],
  record_marketing_plan: ['crops', 'targets'],
  manage_greenhouse: ['action', 'fieldId', 'beneficialId', 'beneficial'],
  manage_livestock: [
    'sires',
    'dams',
    'epds',
    'ancestors',
    'maxPairs',
    'deficiencyFlags',
    'clearDeficiencies',
    'certificateId',
    'toPremisesId',
    'unreported',
    'head',
    'headCount',
  ],
  buy_livestock: [
    'species',
    'head',
    'housing',
    'housingId',
    'lactating',
    'lactationDay',
    'daysBred',
  ],
  get_genetics: ['sires', 'dams', 'epds', 'ancestors', 'maxPairs', 'limit'],
  schedule_sync_protocol: ['protocolId', 'semenSku', 'sireId'],
  transfer_embryo: ['donorHerdId', 'recipientHerdId'],
  buy_machine: ['equipmentId', 'equipment_id'],
  spray_field: ['distanceToSensitiveM', 'bufferM'],
  apply_manure: [
    'fieldId',
    'herdId',
    'manureKg',
    'manure_kg',
    'applicationMethod',
    'application_method',
    'hoursToIncorporation',
    'hours_to_incorporation',
    'permanentVegetatedBufferFt',
    'snowCoverCm',
    'groundFrozen',
    'animalUnitCapacity',
    'emergencyDnrVariance',
  ],
  manage_pasture: ['paddockId', 'toPaddockId', 'days', 'tMinC'],
  check_rotation: ['paddockId'],
  graze_paddock: ['paddockId', 'toPaddockId', 'herdId', 'days', 'tMinC'],
  send_to_processing: ['head', 'headCount', 'herdId', 'species'],
  process_livestock: ['herdId', 'headCount', 'product'],
  schedule_health_programme: ['herdId', 'kind', 'task'],
  run_herd_diagnostic: ['herdId', 'kind', 'task', 'operatorSkill'],
  get_herd_health_status: ['herdId'],
  manage_herd_work: ['herdId', 'kind', 'task', 'sessionId'],
  log_herd_movement: ['herdId', 'toPaddockId', 'certificateId', 'action'],
};

describe('v4 schema-arg cluster parity', () => {
  test('required handler args are advertised by every touched tool', () => {
    for (const [tool, keys] of Object.entries(TOUCHED_TOOL_ARGS)) {
      const entry = TOOL_ARG_KEYS_BY_NAME[tool];
      expect(entry, `${tool}:fallback entry`).toBeDefined();
      for (const key of keys) {
        expect(ALL_TOOL_ARG_KEYS, `${tool}:all:${key}`).toContain(key);
        expect(
          COMMON_TOOL_ARG_KEYS.includes(key) ||
            (entry as readonly string[]).includes(key),
          `${tool}:advertised:${key}`,
        ).toBe(true);
        expect(
          hasArg(fallbackArgKeysFor(tool), key),
          `${tool}:fallback:${key}`,
        ).toBe(true);
        const schema = providerSchemas.get(tool);
        if (schema === undefined) continue;
        const properties = (schema.inputSchema['properties'] ?? {}) as Record<
          string,
          unknown
        >;
        expect(hasArg(properties, key), `${tool}:schema:${key}`).toBe(true);
      }
    }
  });

  test('manage_livestock fallback keys exclude the caller skill override', () => {
    expect(fallbackArgKeysFor('manage_livestock')).not.toContain('skill');
    expect(fallbackArgKeysFor('get_herd_health_status')).toContain('skill');
  });

  test('structured and scalar args carry typed schema fragments', () => {
    for (const key of ['crops', 'targets', 'sires', 'dams', 'ancestors']) {
      expect(toolArgSchema(key), key).toMatchObject({ type: 'array' });
    }
    expect(toolArgSchema('conditions')).toMatchObject({ type: 'object' });
    expect(toolArgSchema('deficiencyFlags')).toMatchObject({ type: 'array' });
    expect(toolArgSchema('limit')).toEqual({ type: 'number' });
    expect(toolArgSchema('skill')).toEqual({ type: 'number' });
    expect(toolArgSchema('operatorSkill')).toEqual({ type: 'number' });
    expect(toolArgSchema('clearDeficiencies')).toEqual({ type: 'boolean' });
    expect(toolArgSchema('groundFrozen')).toEqual({ type: 'boolean' });
    expect(toolArgSchema('applicationMethod')).toMatchObject({
      type: 'string',
      maxLength: 65_536,
    });
    expect(toolArgSchema('beneficial')).toMatchObject({
      type: 'string',
      maxLength: 65_536,
    });
  });
});

describe('text prompt schema hints', () => {
  const promptSource = readFileSync(
    fileURLToPath(
      new URL('../../src/farmbench/providers/prompt.ts', import.meta.url),
    ),
    'utf8',
  );
  const cheatSheet = promptSource.slice(
    promptSource.indexOf('const CORE_TOOL_ARGUMENTS'),
    promptSource.indexOf('const MAX_PROMPT_TOOL_NAMES'),
  );
  const expansion = promptSource.slice(
    promptSource.indexOf('const EXPANSION_TOOL_NAMES'),
    promptSource.indexOf('function isCriticalAlert'),
  );

  test('core cheat sheet lists load-bearing args for touched tools', () => {
    const expected: Readonly<Record<string, readonly string[]>> = {
      manage_poultry: ['action', 'herdId', 'eggs', 'batchId'],
      buy_livestock: ['speciesId', 'headCount'],
      sell_product: ['product', 'qty'],
      process_livestock: ['herdId', 'headCount', 'product'],
      send_to_processing: ['species', 'headCount', 'herdId'],
      schedule_health_programme: ['herdId', 'kind', 'task'],
      run_herd_diagnostic: ['herdId', 'operatorSkill'],
      get_herd_health_status: ['herdId'],
      manage_herd_work: ['herdId', 'sessionId'],
      log_herd_movement: ['herdId', 'toPremisesId', 'certificateId'],
      record_marketing_plan: ['crops', 'targets'],
      complete_upkeep: ['itemId'],
      file_acreage_report: ['filedAcres'],
      get_records_status: ['limit'],
      apply_manure: ['manureKg', 'applicationMethod'],
      manage_greenhouse: ['beneficialId'],
      buy_machine: ['equipmentId'],
      spray_field: ['distanceToSensitiveM'],
    };
    for (const [tool, keys] of Object.entries(expected)) {
      const match = new RegExp(`${tool}:\\s*\\[([^\\]]*)\\]`).exec(cheatSheet);
      expect(match, `cheat-sheet:${tool}`).not.toBeNull();
      for (const key of keys) {
        expect(match?.[1], `cheat-sheet:${tool}:${key}`).toContain(`'${key}'`);
      }
    }
  });

  test('expansion names keep the touched strategy tools discoverable', () => {
    for (const tool of [
      'graze_cover_crop',
      'manage_pasture',
      'schedule_health_programme',
      'run_herd_diagnostic',
      'get_herd_health_status',
      'manage_herd_work',
      'log_herd_movement',
      'record_marketing_plan',
      'set_resume_conditions',
      'get_records_status',
    ]) {
      expect(expansion, `expansion:${tool}`).toContain(`'${tool}'`);
    }
  });
});
