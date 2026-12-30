/** Read-tool argument parity: advertised schema admits handler-read arguments. */
import { describe, expect, test } from 'bun:test';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import {
  createSession,
  invokeTool,
} from '../../../src/farmbench/runner/dispatcher.ts';
import { validateToolArgs } from '../../../src/farmbench/runner/tool-validation.ts';
import { fallbackArgKeysFor } from '../../../src/farmbench/tools/input-schema-fallbacks.ts';
import {
  findTool,
  READ_ARG_ALLOWLIST,
  TOOL_REGISTRY,
} from '../../../src/farmbench/tools/registry.ts';
import { TOOL_ARG_ALIASES } from '../../../src/farmbench/tools/registry-types.ts';

// @lat: [[unit-tools#Tool unit tests#schema-handler-parity]]

const isReadTool = (tool: (typeof TOOL_REGISTRY)[number]): boolean =>
  tool.readOnly === true ||
  /^(get_|list_|inspect_|view_|read_|status_?)/i.test(tool.name);

function propertiesFor(name: string): Record<string, unknown> {
  const tool = findTool(name);
  if (tool === undefined) throw new Error(`missing tool ${name}`);
  const properties = tool.inputSchema?.['properties'];
  return typeof properties === 'object' && properties !== null
    ? (properties as Record<string, unknown>)
    : {};
}

function admits(properties: Record<string, unknown>, key: string): boolean {
  if (Object.hasOwn(properties, key)) return true;
  const camel = TOOL_ARG_ALIASES[key];
  if (camel !== undefined && Object.hasOwn(properties, camel)) return true;
  for (const [snake, alias] of Object.entries(TOOL_ARG_ALIASES)) {
    if (alias === key && Object.hasOwn(properties, snake)) return true;
  }
  return false;
}

describe('read tool argument parity', () => {
  test('get_weather_forecast advertises every argument its handler reads', async () => {
    const tool = findTool('get_weather_forecast');
    if (tool === undefined) throw new Error('missing get_weather_forecast');
    expect(tool.inputSchemaGenerated).toBe(true);
    expect(isReadTool(tool)).toBe(true);

    const properties = propertiesFor('get_weather_forecast');
    for (const key of ['days', 'seed', 'fieldId', 'field_id']) {
      expect(admits(properties, key), `advertises ${key}`).toBe(true);
    }

    expect(validateToolArgs(tool, { days: 3 }).ok).toBe(true);
    expect(validateToolArgs(tool, { days: 3, seed: 'parity' }).ok).toBe(true);
    expect(validateToolArgs(tool, { days: 3, field_id: 'F-001' }).ok).toBe(
      true,
    );

    const session = createSession(await createRun({ seed: 'read-arg-parity' }));
    const forecast = await invokeTool(session, 'get_weather_forecast', {
      days: 3,
    });
    expect(forecast.code).toBe('OK');
    expect(forecast.data).toMatchObject({ requestedDays: 3 });
    for (const days of [0, 8]) {
      const rejected = await invokeTool(session, 'get_weather_forecast', {
        days,
      });
      expect(rejected.code).toBe('INVALID_FORECAST_WINDOW');
    }
  }, 120_000);

  test('generated read schemas keep the shared read vocabulary', () => {
    expect(READ_ARG_ALLOWLIST.has('days')).toBe(true);
    expect(READ_ARG_ALLOWLIST.has('seed')).toBe(true);
    for (const tool of TOOL_REGISTRY) {
      if (tool.inputSchemaGenerated !== true || !isReadTool(tool)) continue;
      const properties = propertiesFor(tool.name);
      for (const key of fallbackArgKeysFor(tool.name)) {
        if (key === 'action' || !READ_ARG_ALLOWLIST.has(key)) continue;
        expect(admits(properties, key), `${tool.name}.${key}`).toBe(true);
      }
    }
  });
});
