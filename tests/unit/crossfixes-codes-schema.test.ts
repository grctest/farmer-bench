/** Acceptance tests for cross-wave result-code registration and provider schemas. */
import { describe, expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';
import { createRun } from '../../src/farmbench/engine/facade.ts';
import {
  createSession,
  invokeTool,
} from '../../src/farmbench/runner/dispatcher.ts';
import { exportToolSchemas } from '../../src/farmbench/tools/registry.ts';
import { toolStatusForCode } from '../../src/farmbench/tools/registry-types.ts';
import {
  isDomainRejectionCode,
  isKnownToolCode,
} from '../../src/farmbench/tools/tool-codes.ts';

// @lat: [[unit#Unit test suite#crossfixes-codes-schema]]
const CROSS_WAVE_CODES = [
  'SOURCE_UNAVAILABLE_DROUGHT',
  'ALREADY_WINTERISED',
  'GRID_DOWN',
  'ALREADY_INSTALLED',
  'INVALID_TOPIC',
  'DUPLICATE_ADVICE_REQUEST',
  'ALREADY_DRY',
  'DUPLICATE_STRUCTURE',
  'NO_GRAIN_TO_UNLOAD',
  'WRONG_COUNTERPARTY',
] as const;

/** Refusals emitted by the ornamentals enterprise, awaiting taxonomy registration. */
const FLOWER_RESULT_CODES = ['UNACCEPTED_GRADE', 'NON_ORNAMENTAL_LOT'] as const;

describe('crossfix result codes', () => {
  test('codes emitted by other waves are registered as domain refusals', () => {
    for (const code of CROSS_WAVE_CODES) {
      expect(isKnownToolCode(code)).toBe(true);
      expect(isDomainRejectionCode(code)).toBe(true);
      expect(toolStatusForCode(code)).toBe('rejected');
    }
  });

  test('every literal code emitted by tools stays on the registered seam', () => {
    const files = [
      ...new Bun.Glob('src/farmbench/tools/**/*.ts').scanSync('.'),
    ];
    const emitted = new Set<string>();
    for (const file of files) {
      if (file.endsWith('tool-codes.ts')) continue;
      for (const match of readFileSync(file, 'utf8').matchAll(
        /code: '([A-Z][A-Z0-9_]+)'/g,
      )) {
        if (match[1] !== undefined) emitted.add(match[1]);
      }
    }
    expect(emitted.size).toBeGreaterThan(100);
    for (const code of FLOWER_RESULT_CODES) {
      expect(emitted.has(code), code).toBe(true);
    }
    expect(
      [...emitted].filter(
        (code) =>
          !isKnownToolCode(code) &&
          !(FLOWER_RESULT_CODES as readonly string[]).includes(code),
      ),
    ).toEqual([]);
  });
});

describe('crossfix provider schemas', () => {
  test('water and beneficial tools publish the handler aliases', () => {
    const schemas = exportToolSchemas();
    const keysFor = (name: string): readonly string[] => {
      const schema = schemas.find((entry) => entry.name === name);
      if (schema === undefined) throw new TypeError(`missing tool ${name}`);
      const properties = (
        schema.inputSchema as {
          readonly properties?: Record<string, unknown>;
        }
      ).properties;
      return Object.keys(properties ?? {});
    };
    expect(keysFor('buy_water_right')).toContain('source_id');
    expect(keysFor('test_well')).toContain('well_id');
    expect(keysFor('convert_field_to_energy')).toContain('technology');
    expect(keysFor('apply_certification')).toContain('certification_id');
    expect(keysFor('log_certification_record')).toContain('record_kind');
  });

  test('high-value mutations reject empty calls with a named path', async () => {
    const run = await createRun({ seed: 'crossfix-schema-required' });
    const session = createSession(run);
    const empty = await invokeTool(session, 'buy_water_right', {});
    expect(empty.code).toBe('VALIDATION_ERROR');
    const issues = (empty.data as { issues: readonly { path: string }[] })
      .issues;
    expect(issues.length).toBeGreaterThan(0);
    const beneficial = await invokeTool(session, 'release_beneficials', {});
    expect(beneficial.code).toBe('VALIDATION_ERROR');
    expect(session.harnessErrors).toHaveLength(0);
  }, 120_000);
});
