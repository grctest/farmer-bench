/** Reproduction provider schemas advertise only handler keys and require their ids. */
import { describe, expect, test } from 'bun:test';
import { validateToolArgs } from '../src/farmbench/runner/tool-validation.ts';
import {
  fallbackArgKeysFor,
  TOOL_ARG_KEYS_BY_NAME,
  toolArgSchema,
} from '../src/farmbench/tools/input-schema-fallbacks.ts';
import {
  exportToolSchemas,
  findTool,
} from '../src/farmbench/tools/registry.ts';

// @lat: [[unit-root#Top-level tests#reproduction-schema]]
const EXPECTED_KEYS: Readonly<Record<string, readonly string[]>> = {
  schedule_sync_protocol: [
    'herdId',
    'herd_id',
    'protocolId',
    'protocol_id',
    'semenSku',
    'semen_sku',
    'sireId',
    'sire_id',
    'nitrogenTankLevelPct',
    'nitrogen_tank_level_pct',
  ],
  transfer_embryo: [
    'donorHerdId',
    'donor_herd_id',
    'donor_id',
    'donorId',
    'recipientHerdId',
    'recipient_herd_id',
    'recipient_id',
    'recipientId',
  ],
};

describe('reproduction provider schemas', () => {
  test('per-tool entries carry exactly the handler argument surface', () => {
    for (const [name, expected] of Object.entries(EXPECTED_KEYS)) {
      const entry = TOOL_ARG_KEYS_BY_NAME[name];
      expect(entry, `${name}:entry`).toBeDefined();
      for (const key of expected) {
        expect(entry, `${name}:per-tool:${key}`).toContain(key);
        expect(fallbackArgKeysFor(name), `${name}:fallback:${key}`).toContain(
          key,
        );
      }
      if (name === 'schedule_sync_protocol') {
        expect(entry, `${name}:no-donor`).not.toContain('donorHerdId');
      }
      expect(entry, `${name}:no-migration-key`).not.toContain('animal_id');
    }
  });

  test('published closed schemas admit handler keys and reject unrelated keys', () => {
    const schemas = new Map(
      exportToolSchemas().map((entry) => [entry.name, entry] as const),
    );
    for (const [name, expected] of Object.entries(EXPECTED_KEYS)) {
      const schema = schemas.get(name);
      expect(schema, `${name}:schema`).toBeDefined();
      expect(schema?.inputSchema['additionalProperties']).toBe(false);
      const properties = (schema?.inputSchema['properties'] ?? {}) as Record<
        string,
        unknown
      >;
      for (const key of expected) {
        expect(Object.hasOwn(properties, key), `${name}:schema:${key}`).toBe(
          true,
        );
      }
      expect(Object.hasOwn(properties, 'animal_id'), `${name}:animal`).toBe(
        false,
      );
      expect(Object.hasOwn(properties, 'protocolId'), `${name}:protocol`).toBe(
        name === 'schedule_sync_protocol',
      );
      const tool = findTool(name);
      expect(tool, `${name}:tool`).toBeDefined();
      if (tool === undefined) continue;
      const validArgs =
        name === 'schedule_sync_protocol'
          ? { herdId: 'H-001', protocolId: 'ovsynch' }
          : { donorHerdId: 'H-001', recipientHerdId: 'H-002' };
      expect(validateToolArgs(tool, validArgs).ok, `${name}:valid`).toBe(true);
      expect(validateToolArgs(tool, {}).ok, `${name}:empty`).toBe(false);
      expect(validateToolArgs(tool, { notAnArgument: true }).ok).toBe(false);
    }
  });

  test('identifier keys map to inert string fragments without touching state', () => {
    for (const key of [
      'protocolId',
      'protocol_id',
      'donorHerdId',
      'recipientHerdId',
      'recipient_id',
      'herdId',
    ]) {
      expect(toolArgSchema(key), key).toMatchObject({
        type: 'string',
        maxLength: 65_536,
      });
    }
  });
});
