/** Task 06 — tool boundary: one validation seam, one taxonomy, no escaping throws.
 *
 * The dispatcher, not each handler, decides what valid input is and what a
 * failure looks like. These tests pin: arg-shape and schema validation before
 * handlers run; exception classification; a registry-wide throw sweep (no
 * handler exception may reject a call); the result-code inventory; the alias
 * table; and O(1) index lookups without duplicates.
 */
import { describe, expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';
import { expectTypeOf } from 'expect-type';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import {
  FarmBenchError,
  ToolInputError,
} from '../../../src/farmbench/core/errors.ts';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import {
  createSession,
  invokeTool,
  isFailedEnvelope,
  isSuccessfulEnvelope,
  type ToolEnvelope,
  type ToolFailureData,
} from '../../../src/farmbench/runner/dispatcher.ts';
import {
  findTool,
  isToolAvailableInPhase,
  listTools,
  toolsForPhase,
} from '../../../src/farmbench/tools/registry.ts';
import {
  normalizeToolArgKeys,
  TOOL_ARG_ALIASES,
} from '../../../src/farmbench/tools/registry-types.ts';
import {
  canonicalToolCode,
  classifyToolError,
  isKnownToolCode,
  requireToolResultCode,
  type ToolResultCode,
} from '../../../src/farmbench/tools/tool-codes.ts';

// @lat: [[unit-tools#Tool unit tests#exception classification]]
describe('exception classification', () => {
  test('domain errors keep their stable code', () => {
    const classified = classifyToolError(
      new FarmBenchError('INSUFFICIENT_FUNDS'),
    );
    expect(classified).toEqual({
      code: 'INSUFFICIENT_FUNDS',
      message: 'The farm does not have enough available funds.',
      harness: false,
    });
  });

  test('unexpected RangeError/TypeError are harness faults', () => {
    expect(classifyToolError(new RangeError('bad value'))).toMatchObject({
      code: 'HARNESS_ERROR',
      harness: true,
    });
    expect(classifyToolError(new TypeError('bad type'))).toMatchObject({
      code: 'HARNESS_ERROR',
      harness: true,
    });
    expect(classifyToolError(new ToolInputError('bad input'))).toMatchObject({
      code: 'VALIDATION_ERROR',
      harness: false,
    });
  });

  test('anything else is a harness error with the message preserved', () => {
    const classified = classifyToolError(new Error('boom'));
    expect(classified.code).toBe('HARNESS_ERROR');
    expect(classified.harness).toBe(true);
    expect(classified.message).toBe('boom');
  });

  test('non-Error throws yield string messages without a cast', () => {
    expect(classifyToolError('plain')).toMatchObject({
      code: 'HARNESS_ERROR',
      message: 'plain',
      harness: true,
    });
    expect(classifyToolError(null)).toMatchObject({
      code: 'HARNESS_ERROR',
      message: 'null',
      harness: true,
    });
  });

  test('dynamic codes are validated before crossing the public seam', () => {
    expect(requireToolResultCode('OK')).toBe('OK');
    expect(requireToolResultCode('INSUFFICIENT_FUNDS')).toBe(
      'INSUFFICIENT_FUNDS',
    );
    expect(() => requireToolResultCode('MADE_UP_CODE')).toThrow(
      'Unregistered tool result code: MADE_UP_CODE',
    );
  });

  test('legacy codes map onto the canonical taxonomy', () => {
    expect(canonicalToolCode('UNKNOWN_TOOL')).toBe('NOT_FOUND');
    expect(canonicalToolCode('UNKNOWN_LOT')).toBe('UNKNOWN_LOT');
    expect(canonicalToolCode('INSUFFICIENT_FUNDS')).toBe('INSUFFICIENT_CASH');
  });
});

// @lat: [[unit-tools#Tool unit tests#argument validation at the boundary]]
describe('argument validation at the boundary', () => {
  test('non-object args are rejected without reaching a handler', async () => {
    const run = await createRun({ seed: 'boundary-shape' });
    const session = createSession(run);
    const primitive = await invokeTool(session, 'get_observation', 'nope');
    expect(primitive.code).toBe('VALIDATION_ERROR');
    expect(primitive.ok).toBe(false);
    const array = await invokeTool(session, 'get_observation', ['nope']);
    expect(array.code).toBe('VALIDATION_ERROR');
  }, 120_000);

  test('outcome guards narrow the public envelope', async () => {
    const run = await createRun({ seed: 'boundary-guards' });
    const session = createSession(run);
    const rejected = await invokeTool(session, 'get_observation', 'nope');
    expect(isFailedEnvelope(rejected)).toBe(true);
    expect(isSuccessfulEnvelope(rejected)).toBe(false);
  }, 120_000);

  test('declared schemas reject missing, mistyped, and unknown fields', async () => {
    const run = await createRun({ seed: 'boundary-schema' });
    const session = createSession(run);
    const missing = await invokeTool(session, 'reorder_work_order', {
      id: 'WO-001',
    });
    expect(missing.code).toBe('VALIDATION_ERROR');
    expect(
      (missing.data as { issues: { path: string }[] }).issues.length,
    ).toBeGreaterThan(0);
    const mistyped = await invokeTool(session, 'reorder_work_order', {
      id: 'WO-001',
      priority: 1.5,
    });
    expect(mistyped.code).toBe('VALIDATION_ERROR');
    const unknownField = await invokeTool(session, 'pause_work_order', {
      id: 'WO-001',
      unexpected: true,
    });
    expect(unknownField.code).toBe('VALIDATION_ERROR');
    // Valid shape reaches the handler (which reports an unknown id).
    const valid = await invokeTool(session, 'reorder_work_order', {
      id: 'WO-404',
      priority: 1,
    });
    expect(valid.code).toBe('UNKNOWN_WORK_ORDER');
    // Legacy snake_case spelling survives the closed schema and reaches the
    // handler identically (alias promise preserved during the rollout).
    const snake = await invokeTool(session, 'reorder_work_order', {
      work_order_id: 'WO-404',
      priority: 1,
    });
    expect(snake.code).toBe('UNKNOWN_WORK_ORDER');
  }, 120_000);

  test('schemas are exported from the same definition the dispatcher validates', async () => {
    const { exportToolSchemas } = await import(
      '../../../src/farmbench/tools/registry.ts'
    );
    const schema = exportToolSchemas().find(
      (entry) => entry.name === 'reorder_work_order',
    );
    expect(schema?.inputSchema).toMatchObject({
      type: 'object',
      additionalProperties: false,
      required: ['priority'],
    });
    // Alias spellings stay accepted: anyOf enumerates every legacy id key.
    const anyOf = (schema?.inputSchema as { anyOf?: unknown[] } | undefined)
      ?.anyOf;
    expect(anyOf).toHaveLength(4);
  });
});

// @lat: [[unit-tools#Tool unit tests#registry-wide throw sweep]]
describe('registry-wide throw sweep', () => {
  test('no handler exception rejects a call; every code is registered', async () => {
    const catalog = await loadCatalogBundle();
    const tools = listTools();
    expect(tools.length).toBeGreaterThan(200);
    const malformed: readonly Record<string, unknown>[] = [
      { __unexpected__: true },
      { herdId: 123, quantity: 'x', id: 42, fieldId: [], reason: null },
    ];
    const unregistered: string[] = [];
    for (const tool of tools) {
      for (const payload of malformed) {
        const run = await createRun({
          seed: `boundary-sweep-${tool.name}`,
          catalog,
        });
        const session = createSession(run);
        const result = await invokeTool(session, tool.name, payload);
        if (!isKnownToolCode(result.code)) {
          unregistered.push(`${tool.name}:${result.code}`);
        }
        expect(typeof result.ok).toBe('boolean');
      }
    }
    expect(unregistered).toEqual([]);
  }, 600_000);
});

// @lat: [[unit-tools#Tool unit tests#result-code inventory]]
describe('result-code inventory', () => {
  test('every literal handler code is registered in the taxonomy', () => {
    const files = [
      ...new Bun.Glob('src/farmbench/tools/**/*.ts').scanSync('.'),
    ];
    const codes = new Set<string>();
    for (const file of files) {
      if (file.endsWith('tool-codes.ts')) continue;
      const source = readFileSync(file, 'utf8');
      for (const match of source.matchAll(/code: '([A-Z][A-Z0-9_]+)'/g)) {
        if (match[1] !== undefined) codes.add(match[1]);
      }
    }
    expect(codes.size).toBeGreaterThan(100);
    const unregistered = [...codes].filter((code) => !isKnownToolCode(code));
    expect(unregistered).toEqual([]);
  });
});

// @lat: [[unit-tools#Tool unit tests#alias table and indexes]]
describe('alias table and indexes', () => {
  test('every documented snake_case alias mirrors to its canonical key', () => {
    expect(Object.keys(TOOL_ARG_ALIASES).length).toBeGreaterThan(10);
    for (const [snake, camel] of Object.entries(TOOL_ARG_ALIASES)) {
      const mirrored = normalizeToolArgKeys({ [snake]: 'X-1' }) as Record<
        string,
        unknown
      >;
      expect(mirrored[camel]).toBe('X-1');
      // The original key is preserved, and an explicit camelCase value wins.
      expect(mirrored[snake]).toBe('X-1');
      const precedence = normalizeToolArgKeys({
        [snake]: 'snake',
        [camel]: 'camel',
      }) as Record<string, unknown>;
      expect(precedence[camel]).toBe('camel');
    }
  });

  test('registry names are unique and lookups match the linear scan', () => {
    const tools = listTools();
    const names = tools.map((tool) => tool.name);
    expect(new Set(names).size).toBe(names.length);
    for (const tool of tools) {
      expect(findTool(tool.name)).toBe(tool);
    }
    for (const phase of [
      'morning',
      'afternoon',
      'evening',
      'night',
      'reflection',
    ]) {
      const indexed = toolsForPhase(phase);
      const filtered = tools.filter((tool) =>
        isToolAvailableInPhase(tool, phase),
      );
      expect(indexed.map((tool) => tool.name)).toEqual(
        filtered.map((tool) => tool.name),
      );
    }
  });
});

// Compile-time type contracts (checked by `tsc --noEmit`; erased at runtime).
expectTypeOf(FarmBenchError).not.toBeAny();
expectTypeOf(TOOL_ARG_ALIASES).not.toBeAny();
expectTypeOf(ToolInputError).not.toBeAny();
expectTypeOf(canonicalToolCode).not.toBeAny();
expectTypeOf(classifyToolError).not.toBeAny();
expectTypeOf(createRun).not.toBeAny();
expectTypeOf(createSession).not.toBeAny();
expectTypeOf(findTool).not.toBeAny();
expectTypeOf(invokeTool).not.toBeAny();
expectTypeOf(isKnownToolCode).not.toBeAny();
expectTypeOf(isToolAvailableInPhase).not.toBeAny();
expectTypeOf(listTools).not.toBeAny();
expectTypeOf(loadCatalogBundle).not.toBeAny();
expectTypeOf(normalizeToolArgKeys).not.toBeAny();
expectTypeOf(toolsForPhase).not.toBeAny();
expectTypeOf<ToolResultCode>().not.toBeAny();
expectTypeOf<ToolFailureData>().not.toBeAny();
expectTypeOf<ToolEnvelope>().extract<{ ok: true }>().not.toBeNever();
expectTypeOf<ToolEnvelope>().extract<{ ok: false }>().not.toBeNever();
