/** Acceptance tests for perennial block sale, harvest, salvage and field-gate fixes. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../src/farmbench/catalog/loader.ts';
import { accountBalanceCents } from '../../src/farmbench/engine/ledger.ts';
import {
  establishBlock,
  harvestBlock,
  recordBlockYield,
  removeBlock,
  sellPerennialFruitLot,
} from '../../src/farmbench/engine/perennial-blocks.ts';
import { buildStartingState } from '../../src/farmbench/engine/scenario.ts';
import type { FarmState } from '../../src/farmbench/engine/state/types.ts';

// @lat: [[unit#Unit test suite#asset-fixes-perennial]]
const catalog = await loadCatalogBundle();
const FIELD_ID = 'F-001';

/** Bare, funded field with a bearing apple block and its NAV structure. */
function blockState(resaleValueCents = 1_800_000): FarmState {
  const base = buildStartingState(catalog);
  const field = base.fields.find((candidate) => candidate.id === FIELD_ID);
  if (field === undefined) throw new TypeError('missing field');
  const { cropStand: _cropStand, ...bareField } = field;
  void _cropStand;
  return {
    ...base,
    fields: base.fields.map((candidate) =>
      candidate.id === FIELD_ID
        ? {
            ...bareField,
            perennialBlock: {
              cropId: 'apple' as const,
              trainingSystem: 'open_center' as const,
              establishedYearIndex: base.clock.yearIndex - 3,
              establishedDay: 1,
              cropLoadPct: 65,
              yieldHistory: [],
            },
          }
        : candidate,
    ),
    structures: [
      ...base.structures.filter(
        (structure) => structure.id !== `PERENNIAL-${FIELD_ID}`,
      ),
      {
        id: `PERENNIAL-${FIELD_ID}`,
        name: 'Apple orchard block',
        capacity: 1,
        capacityUnit: 'ac',
        condition: 80,
        resaleValueCents,
        fullResaleValueCents: 1_800_000,
      },
    ],
  };
}

describe('asset fixes: perennial fruit settlement', () => {
  test('P-01 an unquoted fruit lot settles for its recorded book value once', () => {
    const state = {
      ...buildStartingState(catalog),
      inventory: [
        {
          id: 'FRUIT-F-001-0',
          productId: 'apple',
          quantity: 1_000,
          unit: 'lb',
          valueCents: 45_000,
          grade: 'US No. 1',
        },
      ],
    };
    const before = state.finance.cashCents;
    const sold = sellPerennialFruitLot(state, 'FRUIT-F-001-0', state.clock);
    expect(sold.ok).toBe(true);
    if (!sold.ok) return;
    expect(sold.data.revenueCents).toBe(45_000);
    expect(sold.state.finance.cashCents).toBe(before + 45_000);
    expect(accountBalanceCents(sold.state.ledger, 'crop_sales')).toBe(45_000);
    expect(sold.state.inventory.some((lot) => lot.id === 'FRUIT-F-001-0')).toBe(
      false,
    );
    const replay = sellPerennialFruitLot(
      sold.state,
      'FRUIT-F-001-0',
      state.clock,
    );
    expect(replay.ok).toBe(false);
    if (!replay.ok) expect(replay.code).toBe('NO_SUCH_LOT');
  });
});

describe('asset fixes: perennial harvest and removal', () => {
  test('P-02 an advisory record does not consume the year’s harvest', () => {
    const state = blockState();
    const observed = recordBlockYield(state, FIELD_ID, 0.7, state.clock, true);
    expect(observed).not.toBe(state);
    const duplicate = recordBlockYield(
      observed,
      FIELD_ID,
      0.8,
      state.clock,
      true,
    );
    expect(duplicate).toBe(observed);
    const harvested = harvestBlock(observed, FIELD_ID, state.clock);
    expect(harvested.ok).toBe(true);
    if (!harvested.ok) return;
    expect(harvested.data['grade']).toBeDefined();
    const second = harvestBlock(harvested.state, FIELD_ID, state.clock);
    expect(second.ok).toBe(false);
    if (!second.ok) expect(second.code).toBe('ALREADY_HARVESTED');
  });

  test('P-03 a re-established block cannot duplicate a fruit lot id', () => {
    const state = blockState();
    const collided = {
      ...state,
      inventory: [
        {
          id: `FRUIT-${FIELD_ID}-${state.clock.yearIndex}`,
          productId: 'apple',
          quantity: 1,
          unit: 'lb',
          valueCents: 1,
        },
      ],
    };
    const harvested = harvestBlock(collided, FIELD_ID, state.clock);
    expect(harvested.ok).toBe(false);
    if (!harvested.ok) expect(harvested.code).toBe('DUPLICATE_LOT');
  });

  test('P-04 removal credits the carried structure resale, not original cost', () => {
    const state = blockState(1_200_000);
    const before = state.finance.cashCents;
    const removed = removeBlock(state, FIELD_ID, state.clock);
    expect(removed.ok).toBe(true);
    if (!removed.ok) return;
    expect(removed.data['salvageValueCents']).toBe(1_200_000);
    expect(removed.data['salvageBasis']).toBe('structure-resale');
    expect(removed.state.finance.cashCents).toBe(before + 1_200_000);
    expect(
      removed.state.structures.some(
        (structure) => structure.id === `PERENNIAL-${FIELD_ID}`,
      ),
    ).toBe(false);
  });

  test('P-05 establishment refuses an occupied field without posting cash', () => {
    const base = buildStartingState(catalog);
    const occupied: FarmState = {
      ...base,
      fields: base.fields.map((field) =>
        field.id === FIELD_ID
          ? {
              ...field,
              acres: 1,
              cropStand: {
                cropId: 'corn',
                baseTempC: 10,
                gddTarget: 1_200,
                plantingDay: 1,
                plantingYear: 0,
                stage: 'emergence',
                gddAccrued: 0,
                dailyQuality: 1,
                cumulativeQuality: 1,
                qualityAccumulator: null,
                qualityHistory: [],
                populationFactor: 1,
                seedQuality: 1,
                soilClassMultiplier: 1,
                plantingFitness: 1,
                yieldPotentialPerAcre: 1,
                yieldUnit: 'bu',
              } as unknown as NonNullable<
                FarmState['fields'][number]['cropStand']
              >,
            }
          : field,
      ),
    };
    const result = establishBlock(
      occupied,
      FIELD_ID,
      'apple',
      'open_center',
      occupied.clock,
    );
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.code).toBe('FIELD_OCCUPIED');
  });
});
