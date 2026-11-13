/** Tool schema version, dry_run schemas, and docs manifest parity. */
import { describe, expect, test } from 'bun:test';
import {
  exportToolSchemas,
  listTools,
  TOOL_SCHEMA_VERSION,
  toolAcceptsDryRun,
} from '../../../src/farmbench/tools/registry.ts';

/** Exported schemas carry an explicit version and dry_run contract. */
describe('tool schema version and dry_run surface', () => {
  test('every exported schema carries the current schema version', () => {
    for (const schema of exportToolSchemas()) {
      expect(schema.schemaVersion).toBe(TOOL_SCHEMA_VERSION);
    }
  });

  test('dry_run-capable tools declare an explicit dry_run argument schema', () => {
    const schemas = exportToolSchemas();
    const dryRunTools = listTools().filter((tool) =>
      toolAcceptsDryRun(tool.name),
    );
    expect(dryRunTools.length).toBeGreaterThan(0);
    for (const tool of dryRunTools) {
      const schema = schemas.find((entry) => entry.name === tool.name);
      expect(schema).toBeDefined();
      expect(schema?.inputSchema).toMatchObject({
        type: 'object',
        additionalProperties: true,
        properties: {
          dry_run: { type: 'boolean' },
        },
      });
    }
  });

  test('tools without dry_run support declare no explicit properties', () => {
    const schemas = exportToolSchemas();
    const plainTools = listTools().filter(
      (tool) => !toolAcceptsDryRun(tool.name),
    );
    expect(plainTools.length).toBeGreaterThan(0);
    for (const tool of plainTools) {
      const schema = schemas.find((entry) => entry.name === tool.name);
      expect(schema).toBeDefined();
      expect(schema?.inputSchema).not.toHaveProperty('properties');
    }
  });
});
