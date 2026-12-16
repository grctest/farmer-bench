/** Wave A: provider-facing fallback schemas must expose the args handlers accept. */
import { describe, expect, test } from 'bun:test';
import { exportToolSchemas } from '../../../src/farmbench/tools/registry.ts';

// @lat: [[unit-tools#Tool unit tests#wave-a-schema-fallbacks]]
function inputSchemaFor(name: string): Record<string, unknown> {
  const schema = exportToolSchemas().find((entry) => entry.name === name);
  if (schema === undefined) throw new Error(`missing tool schema ${name}`);
  return schema.inputSchema as Record<string, unknown>;
}

function propertiesFor(name: string): Record<string, unknown> {
  return (inputSchemaFor(name)['properties'] ?? {}) as Record<string, unknown>;
}

describe('provider-facing fallback schemas', () => {
  test('buy_livestock exposes species and head to native callers', () => {
    const props = propertiesFor('buy_livestock');
    expect(props['species']).toBeDefined();
    expect(props['speciesId']).toBeDefined();
    expect(props['head']).toBeDefined();
    expect(props['headCount']).toBeDefined();
    expect(inputSchemaFor('buy_livestock')['additionalProperties']).toBe(false);
  });

  test('livestock and apiary mutation schemas expose handler arguments', () => {
    const livestock = propertiesFor('manage_livestock');
    expect(livestock['inventoryLotId']).toBeDefined();
    expect(livestock['quantityKg']).toBeDefined();
    expect(livestock['quantityL']).toBeDefined();
    expect(livestock['unit']).toBeDefined();
    const bees = propertiesFor('manage_bees');
    expect(bees['site']).toBeDefined();
    expect(bees['hiveCount']).toBeDefined();
    expect(bees['offerId']).toBeDefined();
  });

  test('status and reporting tools expose focus and value-added ids', () => {
    expect(propertiesFor('get_profit_levers')['focus']).toBeDefined();
    const status = propertiesFor('get_value_added_status');
    expect(status['lineId']).toBeDefined();
    expect(status['batchId']).toBeDefined();
  });
});
