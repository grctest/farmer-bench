/** Provider tool-schema parity: mirror of prompt parity for the schema surface. */
import { describe, expect, test } from 'bun:test';
import { expectTypeOf } from 'expect-type';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import {
  compareToolSchemaParity,
  providerToolsForSession,
} from '../../../src/farmbench/providers/session.ts';
import type { ProviderTool } from '../../../src/farmbench/providers/types.ts';
import {
  availableTools,
  createSession,
} from '../../../src/farmbench/runner/dispatcher.ts';
import {
  exportToolSchemas,
  PLACEHOLDER_TOOL_NAMES,
} from '../../../src/farmbench/tools/registry.ts';

/** Tool names stay comparable across adapters; schemas must not drift. */
// @lat: [[unit-providers#Provider unit tests#provider tool-schema parity]]
describe('provider tool-schema parity', () => {
  const tools = (names: readonly string[]): readonly ProviderTool[] =>
    names.map((name) => ({
      name,
      description: `${name} description`,
      inputSchema: { title: `${name}Input`, type: 'object' },
    }));

  test('identical schema sets hold parity', () => {
    const first = tools(['get_observation', 'end_phase']);
    const report = compareToolSchemaParity(
      first,
      tools([...first.map((tool) => tool.name)]),
    );
    expect(report.compared).toBe(2);
    expect(report.matching).toBe(2);
    expect(report.divergent).toEqual([]);
    expect(report.missingTools).toEqual([]);
    expect(report.extraTools).toEqual([]);
    expect(report.parityHeld).toBe(true);
  });

  test('divergent input schemas are flagged by tool name', () => {
    const first = tools(['get_observation']);
    const second: readonly ProviderTool[] = [
      {
        name: 'get_observation',
        description: 'get_observation description',
        inputSchema: {
          title: 'get_observationInput',
          type: 'object',
          properties: { injected: { type: 'string' } },
        },
      },
    ];
    const report = compareToolSchemaParity(first, second);
    expect(report.compared).toBe(1);
    expect(report.matching).toBe(0);
    expect(report.divergent).toEqual(['get_observation']);
    expect(report.parityHeld).toBe(false);
  });

  test('missing and extra tools break parity without counting as compared', () => {
    const report = compareToolSchemaParity(
      tools(['alpha', 'shared']),
      tools(['shared', 'beta']),
    );
    expect(report.compared).toBe(1);
    expect(report.matching).toBe(1);
    expect(report.missingTools).toEqual(['alpha']);
    expect(report.extraTools).toEqual(['beta']);
    expect(report.parityHeld).toBe(false);
  });

  test('session tool surface matches the registry export at baseline', async () => {
    const run = await createRun({ seed: 'schema-parity-session' });
    const session = createSession(run);
    const sessionTools = providerToolsForSession(session);
    // First registry definition wins, matching findTool dispatch semantics.
    const schemasByName = new Map<string, (typeof schemas)[number]>();
    const schemas = exportToolSchemas();
    for (const schema of schemas) {
      if (!schemasByName.has(schema.name))
        schemasByName.set(schema.name, schema);
    }
    const names = availableTools(session).filter(
      (name) => !PLACEHOLDER_TOOL_NAMES.has(name),
    );
    expect(sessionTools.length).toBeGreaterThan(0);
    expect(sessionTools.map((tool) => tool.name).sort()).toEqual(
      [...new Set(names)].sort(),
    );
    for (const tool of sessionTools) {
      const schema = schemasByName.get(tool.name);
      expect(schema).toBeDefined();
      if (schema === undefined) {
        throw new Error(`missing registry schema for ${tool.name}`);
      }
      expect(tool.description).toBe(schema.description);
      expect(tool.inputSchema).toEqual(schema.inputSchema);
    }
    const report = compareToolSchemaParity(sessionTools, [...sessionTools]);
    expect(report.parityHeld).toBe(true);
    expect(report.compared).toBe(sessionTools.length);
  });
});

// Compile-time type contracts (checked by `tsc --noEmit`; erased at runtime).
expectTypeOf(PLACEHOLDER_TOOL_NAMES).not.toBeAny();
expectTypeOf(availableTools).not.toBeAny();
expectTypeOf(compareToolSchemaParity).not.toBeAny();
expectTypeOf(createRun).not.toBeAny();
expectTypeOf(createSession).not.toBeAny();
expectTypeOf(exportToolSchemas).not.toBeAny();
expectTypeOf(providerToolsForSession).not.toBeAny();
