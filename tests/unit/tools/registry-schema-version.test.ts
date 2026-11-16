/** Tool schema version, dry_run schemas, and docs manifest parity. */
import { describe, expect, test } from 'bun:test';
import { expectTypeOf } from 'expect-type';
import {
  exportToolSchemas,
  providerVisibleTools,
  TOOL_SCHEMA_VERSION,
  toolAcceptsDryRun,
} from '../../../src/farmbench/tools/registry.ts';

/** Exported schemas carry an explicit version and dry_run contract. */
// @lat: [[unit-tools#Tool unit tests#tool schema version and dry_run surface]]
describe('tool schema version and dry_run surface', () => {
  test('every exported schema carries the current schema version', () => {
    for (const schema of exportToolSchemas()) {
      expect(schema.schemaVersion).toBe(TOOL_SCHEMA_VERSION);
    }
  });

  test('dry_run-capable tools declare an explicit dry_run argument schema', () => {
    const schemas = exportToolSchemas();
    const dryRunTools = providerVisibleTools().filter((tool) =>
      toolAcceptsDryRun(tool.name),
    );
    expect(dryRunTools.length).toBeGreaterThan(0);
    for (const tool of dryRunTools) {
      const schema = schemas.find((entry) => entry.name === tool.name);
      expect(schema).toBeDefined();
      // Tools still on the permissive migration path carry the implicit
      // dry_run property; tools with a declared schema must include it.
      expect(schema?.inputSchema).toMatchObject({
        type: 'object',
        properties: {
          dry_run: { type: 'boolean' },
        },
      });
    }
  });

  test('tools without dry_run support never declare a dry_run property', () => {
    const schemas = exportToolSchemas();
    const plainTools = providerVisibleTools().filter(
      (tool) => !toolAcceptsDryRun(tool.name),
    );
    expect(plainTools.length).toBeGreaterThan(0);
    for (const tool of plainTools) {
      const schema = schemas.find((entry) => entry.name === tool.name);
      expect(schema).toBeDefined();
      const properties = schema?.inputSchema['properties'] as
        | Record<string, unknown>
        | undefined;
      expect(properties?.['dry_run']).toBeUndefined();
    }
  });
});

// Compile-time type contracts (checked by `tsc --noEmit`; erased at runtime).
expectTypeOf(TOOL_SCHEMA_VERSION).not.toBeAny();
expectTypeOf(exportToolSchemas).not.toBeAny();
expectTypeOf(providerVisibleTools).not.toBeAny();
expectTypeOf(toolAcceptsDryRun).not.toBeAny();
