import { describe, expect, test } from 'bun:test';
import { TOOL_REGISTRY } from '../../../src/farmbench/tools/registry.ts';
import { TOOL_ARG_ALIASES } from '../../../src/farmbench/tools/registry-types.ts';

// @lat: [[unit-tools#Tool unit tests#schema-surface]]
function propertiesOf(
  inputSchema: Record<string, unknown> | undefined,
): Record<string, unknown> {
  const properties = inputSchema?.['properties'];
  return typeof properties === 'object' && properties !== null
    ? (properties as Record<string, unknown>)
    : {};
}

describe('provider tool schema surface', () => {
  test('get_herd_status exposes only its handler arguments', () => {
    const tool = TOOL_REGISTRY.find(
      (entry) => entry.name === 'get_herd_status',
    );
    expect(tool).toBeDefined();
    expect(Object.keys(propertiesOf(tool?.inputSchema)).sort()).toEqual([
      'cursor',
      'detail',
      'herd_id',
      'limit',
    ]);
  });

  test('generated schemas carry one key per alias pair', () => {
    for (const tool of TOOL_REGISTRY) {
      if (tool.inputSchemaGenerated !== true) continue;
      const properties = propertiesOf(tool.inputSchema);
      for (const [snake, camel] of Object.entries(TOOL_ARG_ALIASES)) {
        if (snake in properties && camel in properties) {
          throw new Error(`${tool.name} exposes both ${snake} and ${camel}`);
        }
      }
    }
  });

  test('generated read-only schemas stay small', () => {
    for (const tool of TOOL_REGISTRY) {
      if (tool.inputSchemaGenerated !== true) continue;
      const isRead =
        tool.readOnly === true ||
        /^(get_|list_|inspect_|view_|read_)/.test(tool.name);
      if (!isRead) continue;
      expect(
        Object.keys(propertiesOf(tool.inputSchema)).length,
      ).toBeLessThanOrEqual(16);
    }
  });
});
