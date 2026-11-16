/** Tool registry schema export. */
import { describe, expect, test } from 'bun:test';
import { expectTypeOf } from 'expect-type';
import {
  exportToolSchemas,
  providerVisibleTools,
} from '../../../src/farmbench/tools/registry.ts';

/** Registry emits JSON Schema for all registered tools. */
// @lat: [[unit-tools#Tool unit tests#tool registry schema export]]
describe('tool registry schema export', () => {
  test('emits one valid JSON-Schema descriptor per tool with stable identity', () => {
    // Provider-visible tools only: gated placeholders stay registered but are
    // intentionally absent from the provider schema surface.
    const tools = providerVisibleTools();
    const schemas = exportToolSchemas();
    expect(tools.length).toBeGreaterThan(0);
    expect(schemas).toHaveLength(tools.length);

    const names = schemas.map((schema) => schema.name);
    expect(new Set(names).size).toBe(names.length);
    expect([...names].sort()).toEqual(tools.map((tool) => tool.name).sort());

    for (const [index, schema] of schemas.entries()) {
      const tool = tools[index];
      if (tool === undefined) throw new Error('Tool registry index gap');
      expect(schema.name).toBe(tool.name);
      expect(schema.description).toBe(tool.description);
      expect(schema.domain).toBe(tool.domain);
      expect(schema.action).toBe(tool.action);
      expect(schema.phase).toBe(tool.phase);
      expect(schema.inputSchema).toMatchObject({
        title: `${tool.name}Input`,
        type: 'object',
      });
      expect(schema.outputSchema).toMatchObject({
        title: `${tool.name}Output`,
        type: 'object',
      });
      const output = schema.outputSchema as {
        required?: readonly string[];
        properties?: Record<string, unknown>;
      };
      expect(output.required).toContain('ok');
      expect(output.required).toContain('code');
      expect(Object.keys(output.properties ?? {})).toEqual(
        expect.arrayContaining(['ok', 'code', 'stateHash', 'navCents']),
      );
    }
  });

  test('schema export is deterministic and cached across calls', () => {
    const first = exportToolSchemas();
    expect(exportToolSchemas()).toBe(first);
    expect(JSON.stringify(first)).toBe(JSON.stringify(exportToolSchemas()));
  });
});

// Compile-time type contracts (checked by `tsc --noEmit`; erased at runtime).
expectTypeOf(exportToolSchemas).not.toBeAny();
expectTypeOf(providerVisibleTools).not.toBeAny();
