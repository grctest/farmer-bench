/** Reproduction and genetics fallback schemas admit the handler's identifier spellings. */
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
const REPRODUCTION_TOOLS = [
  'schedule_sync_protocol',
  'transfer_embryo',
] as const;

const REPRODUCTION_ID_KEYS = [
  'protocolId',
  'protocol_id',
  'donorHerdId',
  'recipientHerdId',
  'recipient_id',
] as const;

describe('reproduction fallback argument keys', () => {
  test('per-tool entries carry every protocol and herd identifier spelling', () => {
    for (const name of REPRODUCTION_TOOLS) {
      const entry = TOOL_ARG_KEYS_BY_NAME[name];
      expect(entry, `${name}:entry`).toBeDefined();
      for (const key of [...REPRODUCTION_ID_KEYS, 'herdId']) {
        expect(entry, `${name}:per-tool:${key}`).toContain(key);
        expect(fallbackArgKeysFor(name), `${name}:fallback:${key}`).toContain(
          key,
        );
      }
    }
  });

  test('published closed schemas admit the identifiers and reject unknown keys', () => {
    const schemas = new Map(
      exportToolSchemas().map((entry) => [entry.name, entry] as const),
    );
    for (const name of REPRODUCTION_TOOLS) {
      const schema = schemas.get(name);
      expect(schema, `${name}:schema`).toBeDefined();
      expect(schema?.inputSchema['additionalProperties']).toBe(false);
      const properties = (schema?.inputSchema['properties'] ?? {}) as Record<
        string,
        unknown
      >;
      for (const key of [...REPRODUCTION_ID_KEYS, 'herdId']) {
        expect(Object.hasOwn(properties, key), `${name}:schema:${key}`).toBe(
          true,
        );
      }
      const tool = findTool(name);
      expect(tool, `${name}:tool`).toBeDefined();
      if (tool === undefined) continue;
      for (const key of REPRODUCTION_ID_KEYS) {
        expect(
          validateToolArgs(tool, { [key]: 'herd-1' }).ok,
          `${name}:${key}`,
        ).toBe(true);
      }
      expect(validateToolArgs(tool, { notAnArgument: true }).ok).toBe(false);
    }
  });

  test('identifier keys map to inert string fragments without touching state', () => {
    for (const key of REPRODUCTION_ID_KEYS) {
      expect(toolArgSchema(key), key).toEqual({ type: 'string' });
    }
  });
});
