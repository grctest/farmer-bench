/** Fix wave 13: alias identity, winter-ration args and narrowed read surfaces. */
import { describe, expect, test } from 'bun:test';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import {
  createSession,
  invokeTool,
} from '../../../src/farmbench/runner/dispatcher.ts';
import { validateToolArgs } from '../../../src/farmbench/runner/tool-validation.ts';
import { ENV_TOOL_NAME_ALIASES } from '../../../src/farmbench/tools/input-schema-fallbacks.ts';
import {
  exportToolSchemas,
  findTool,
} from '../../../src/farmbench/tools/registry.ts';

function propertiesFor(name: string): Record<string, unknown> {
  const properties = findTool(name)?.inputSchema?.['properties'];
  return typeof properties === 'object' && properties !== null
    ? (properties as Record<string, unknown>)
    : {};
}

// @lat: [[unit-tools#Tool unit tests#tool registry schema export]]
describe('fix wave 13 registry schemas', () => {
  test('environment aliases export their own schema identity', () => {
    const schemas = new Map(
      exportToolSchemas().map((schema) => [schema.name, schema] as const),
    );
    for (const alias of Object.keys(ENV_TOOL_NAME_ALIASES)) {
      const tool = findTool(alias);
      const schema = schemas.get(alias);
      expect(tool, alias).toBeDefined();
      expect(schema, alias).toBeDefined();
      expect(schema?.inputSchema['title'], alias).toBe(`${alias}Input`);
      expect(schema?.inputSchema['description'], alias).toBe(tool?.description);
    }
  });

  test('get_winter_ration advertises and accepts its handler arguments', async () => {
    const tool = findTool('get_winter_ration');
    if (tool === undefined) throw new Error('missing get_winter_ration');
    const properties = propertiesFor('get_winter_ration');
    expect(properties['tMinC']).toBeDefined();
    expect(properties['shelter_kind']).toBeDefined();
    const run = await createRun({ seed: 'winter-ration-args' });
    const herdId = run.state.livestock[0]?.id ?? '';
    expect(validateToolArgs(tool, { herdId, tMinC: -10 }).ok).toBe(true);
    const result = await invokeTool(createSession(run), 'get_winter_ration', {
      herdId,
      tMinC: -10,
    });
    expect(result.code).toBe('OK');
  });

  test('required-arg read tools stay narrowed while keeping required keys', () => {
    const cases = [
      ['get_reputation', ['counterparty_id', 'id']],
      ['inspect_infrastructure_asset', ['asset_id']],
    ] as const;
    for (const [name, required] of cases) {
      const tool = findTool(name);
      if (tool === undefined) throw new Error(`missing ${name}`);
      const properties = propertiesFor(name);
      expect(Object.keys(properties).length, name).toBeLessThanOrEqual(16);
      for (const key of required) {
        expect(properties[key], `${name}.${key}`).toBeDefined();
      }
      expect(tool.inputSchema?.['allOf'], name).toBeDefined();
      expect(validateToolArgs(tool, {}).ok, name).toBe(false);
    }
  });
});
