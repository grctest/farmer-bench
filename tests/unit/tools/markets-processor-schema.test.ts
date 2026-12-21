/**
 * SL-07: the provider schemas for the two processor mutations must advertise
 * the arguments their handlers require, not only the generic dispatch surface.
 */
import { describe, expect, test } from 'bun:test';
// Imported before the registry on purpose: `tool-validation` owns the
// registry-dependent initializer, so this order avoids the known circular
// TOOL_REGISTRY TDZ in single-file runs.
import { validateToolArgs } from '../../../src/farmbench/runner/tool-validation.ts';
import { exportToolSchemas, findTool } from '../../../src/farmbench/tools/registry.ts';
import { TOOL_ARG_ALIASES } from '../../../src/farmbench/tools/registry-types.ts';

// @lat: [[unit-tools#Tool unit tests#tool registry inventory]]
const schemas = new Map(
  exportToolSchemas().map((schema) => [schema.name, schema] as const),
);

function properties(name: string): Readonly<Record<string, unknown>> {
  const schema = schemas.get(name);
  if (schema === undefined) throw new Error(`missing schema ${name}`);
  return (schema.inputSchema['properties'] ?? {}) as Record<string, unknown>;
}

/** True when the surface carries the concept under either spelling. */
function advertises(
  keys: Readonly<Record<string, unknown>>,
  key: string,
): boolean {
  if (Object.hasOwn(keys, key)) return true;
  const camel = TOOL_ARG_ALIASES[key];
  if (camel !== undefined && Object.hasOwn(keys, camel)) return true;
  return Object.entries(TOOL_ARG_ALIASES).some(
    ([snake, alias]) => alias === key && Object.hasOwn(keys, snake),
  );
}

describe('SL-07 processor mutation schemas', () => {
  test('sell_product advertises quantity and pickup timing', () => {
    const keys = properties('sell_product');
    for (const key of [
      'product',
      'quantity',
      'qty',
      'channel',
      'pickupDay',
      'pickupYearIndex',
      'schedulePickup',
    ]) {
      expect(advertises(keys, key), key).toBe(true);
    }
    const tool = findTool('sell_product');
    if (tool === undefined) throw new Error('missing sell_product');
    expect(
      validateToolArgs(tool, {
        product: 'meat-chicken',
        quantity: 1,
        channel: 'processor',
        pickupDay: 3,
      }).ok,
    ).toBe(true);
  });

  test('send_to_processing advertises the head count and herd binding', () => {
    const keys = properties('send_to_processing');
    for (const key of ['species', 'headCount', 'herdId']) {
      expect(advertises(keys, key), key).toBe(true);
    }
    const tool = findTool('send_to_processing');
    if (tool === undefined) throw new Error('missing send_to_processing');
    expect(
      validateToolArgs(tool, {
        species: 'broiler',
        herdId: 'H-BROILER',
        headCount: 5,
      }).ok,
    ).toBe(true);
  });
});
