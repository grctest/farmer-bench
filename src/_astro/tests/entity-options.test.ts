import { describe, expect, test } from 'bun:test';
import type { TurnContext } from '../src/api/types.ts';
import { buildEntityOptions } from '../src/game/entity-options.ts';

// @lat: [[unit-dashboard-web#Web dashboard tests#entity-options]]
function context(overrides: Record<string, unknown> = {}): TurnContext {
  return {
    fields: [{ fieldId: 'F-001' }],
    herds: [{ herdId: 'H-001' }],
    records: [
      { kind: 'contract', id: 'C-001', label: 'Lease' },
      { kind: 'lot', id: 'LOT-001', label: 'Corn' },
    ],
    ...overrides,
  } as unknown as TurnContext;
}

describe('entity options', () => {
  test('maps core entities to both key spellings', () => {
    const options = buildEntityOptions(context());
    expect(options['fieldId']?.map((entry) => entry.value)).toEqual(['F-001']);
    expect(options['field_id']?.map((entry) => entry.value)).toEqual(['F-001']);
    expect(options['herdId']?.map((entry) => entry.value)).toEqual(['H-001']);
  });

  test('maps record kinds to id keys', () => {
    const options = buildEntityOptions(context());
    expect(options['contractId']?.map((entry) => entry.value)).toEqual([
      'C-001',
    ]);
    expect(options['contract_id']?.map((entry) => entry.value)).toEqual([
      'C-001',
    ]);
  });

  test('maps compound lot keys', () => {
    const options = buildEntityOptions(context());
    expect(options['inventoryLotId']?.map((entry) => entry.value)).toEqual([
      'LOT-001',
    ]);
    expect(options['sourceLotId']?.map((entry) => entry.value)).toEqual([
      'LOT-001',
    ]);
  });

  test('returns an empty map without a context', () => {
    expect(buildEntityOptions(undefined)).toEqual({});
  });
});

describe('compound entity aliases', () => {
  test('maps lot, contract, ticket and policy ids to their compound keys', () => {
    const options = buildEntityOptions(context());
    expect(options['inventoryLotId']?.map((entry) => entry.value)).toEqual([
      'LOT-001',
    ]);
    expect(options['sourceLotId']?.map((entry) => entry.value)).toEqual([
      'LOT-001',
    ]);
    expect(options['marketingContractId']?.map((entry) => entry.value)).toEqual(
      ['C-001'],
    );
  });
});

describe('seed lot entity options', () => {
  test('offers seed lot ids from the seed board for both spellings', () => {
    const options = buildEntityOptions(
      context({
        desks: {
          seed: {
            lots: [
              { lotId: 'LOT-SEED-1', productId: 'seed-corn' },
              { lotId: 'LOT-SEED-2', productId: 'seed-soy' },
            ],
          },
        },
      }),
    );
    expect(options['seedLotId']?.map((entry) => entry.value)).toEqual([
      'LOT-SEED-1',
      'LOT-SEED-2',
    ]);
    expect(options['seed_lot_id']?.map((entry) => entry.value)).toEqual([
      'LOT-SEED-1',
      'LOT-SEED-2',
    ]);
    expect(options['seedLotId']?.[0]?.label).toBe('seed-corn (LOT-SEED-1)');
  });

  test('leaves seedLotId unset when the seed board has no lots', () => {
    const options = buildEntityOptions(context());
    expect(options['seedLotId']).toBeUndefined();
  });
});
