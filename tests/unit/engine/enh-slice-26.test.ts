/** Slice 26: young-stock residue parity, typed origin, withdrawal-aware lot gate, ticket units. */
import { describe, expect, test } from 'bun:test';
import * as elevator from '../../../src/farmbench/engine/elevator.ts';
import {
  lotConsumptionBlock,
  matchingWithdrawalActive,
  residueTestRequired,
  sharedOutletLotBlock,
  traceabilityComplete,
} from '../../../src/farmbench/engine/food-safety.ts';
import type {
  HerdState,
  InventoryLotState,
} from '../../../src/farmbench/engine/state/types.ts';

// @lat: [[unit-engine#Engine unit tests#enh-slice-26]]
const { buildSettlementTicket, elevatorSettlementCents } = elevator;

const TICK = 400;
const SEEDS = Array.from({ length: 25 }, (_, index) => `slice-26-${index}`);

/** Clock at the fixed test tick. */
function clockAt(ticks = TICK) {
  return { yearIndex: 0, day: 100, phase: 'morning' as const, ticks };
}

/** Egg lot with stable identity and no origin fields. */
function bareLot(
  overrides: Partial<InventoryLotState> = {},
): InventoryLotState {
  return {
    id: 'L-SLICE-26',
    productId: 'eggs',
    quantity: 10,
    unit: 'egg',
    valueCents: 500,
    ...overrides,
  };
}

/** Traceable egg lot (seed lineage) with overridable fields. */
function lot(overrides: Partial<InventoryLotState> = {}): InventoryLotState {
  return bareLot({ seedLotId: 'SEED-SLICE-26', ...overrides });
}

/** Herd carrying one active treatment record. */
function treatedHerd(
  id: string,
  speciesId: string,
  startedTick = 300,
  withdrawalTicks = 200,
): HerdState {
  return {
    id,
    speciesId,
    head: 1,
    valueCents: 1,
    treatments: [
      {
        id: `T-${id}`,
        groupId: id,
        product: 'antibiotic',
        startedTick,
        withdrawalTicks,
      },
    ],
  };
}

describe('F46-1: young-stock piglet shares the swine residue gate', () => {
  test('piglet is a residue-tested product', () => {
    expect(residueTestRequired('piglet')).toBe(true);
  });

  test('a swine withdrawal blocks a piglet lot but not an unrelated species', () => {
    const swine = treatedHerd('H-SWINE', 'swine');
    expect(matchingWithdrawalActive([swine], 'piglet', TICK)).toBe(true);
    expect(
      matchingWithdrawalActive(
        [treatedHerd('H-LAYER', 'layer')],
        'piglet',
        TICK,
      ),
    ).toBe(false);
  });

  test('an expired swine withdrawal does not block piglet', () => {
    expect(
      matchingWithdrawalActive(
        [treatedHerd('H-SWINE', 'swine', 100, 20)],
        'piglet',
        TICK,
      ),
    ).toBe(false);
  });
});

describe('M-37-B: traceability needs a typed origin reference', () => {
  test('a cosmetic origin object is not traceable', () => {
    const cosmetic = bareLot({
      origin: { note: 'x' } as unknown as NonNullable<
        InventoryLotState['origin']
      >,
    });
    expect(traceabilityComplete(cosmetic)).toBe(false);
  });

  test('a persisted herd origin stays traceable', () => {
    expect(
      traceabilityComplete(
        bareLot({ origin: { herdId: 'H-1', day: 10, yearIndex: 0 } }),
      ),
    ).toBe(true);
  });

  test('a legacy bare string origin is still accepted', () => {
    expect(
      traceabilityComplete(
        bareLot({
          origin: 'LEGACY-ORIGIN' as unknown as NonNullable<
            InventoryLotState['origin']
          >,
        }),
      ),
    ).toBe(true);
  });

  test('seed and processed-from lineage remain traceable', () => {
    expect(traceabilityComplete(bareLot({ seedLotId: 'SEED-1' }))).toBe(true);
    expect(
      traceabilityComplete(bareLot({ processedFromLotId: 'L-SOURCE' })),
    ).toBe(true);
  });
});

describe('L-37-D: lot gate can price a resolved withdrawal', () => {
  test('no withdrawal means the residue draw never blocks', () => {
    for (const seed of SEEDS) {
      expect(lotConsumptionBlock(lot(), clockAt(), { seed })).toBeNull();
    }
  });

  test('a resolved withdrawal raises residue risk at the lot gate', () => {
    const blocked = SEEDS.some(
      (seed) =>
        lotConsumptionBlock(lot(), clockAt(), {
          seed,
          withdrawalActive: true,
        })?.code === 'RESIDUE_HOLD_ACTIVE',
    );
    expect(blocked).toBe(true);
  });

  test('the shared outlet gate forwards the withdrawal option', () => {
    const blocked = SEEDS.some(
      (seed) =>
        sharedOutletLotBlock(lot(), clockAt(), 'donation', {
          seed,
          withdrawalActive: true,
        })?.code === 'RESIDUE_HOLD_ACTIVE',
    );
    expect(blocked).toBe(true);
    expect(
      sharedOutletLotBlock(lot(), clockAt(), 'donation', {
        seed: 'slice-26-clean',
      }),
    ).toBeNull();
  });
});

describe('T3/U2: settlement ticket names the lot unit without converting it', () => {
  test('a cwt potato ticket echoes the unit and keeps the plain product', () => {
    const ticket = buildSettlementTicket({
      quantityBu: 550,
      priceCentsPerBu: 1_200,
      unit: 'cwt',
    });
    expect(ticket.unit).toBe('cwt');
    expect(ticket.netCents).toBe(660_000);
  });

  test('a ticket without a unit carries no unit field', () => {
    const ticket = buildSettlementTicket({
      quantityBu: 100,
      priceCentsPerBu: 500,
    });
    expect('unit' in ticket).toBe(false);
    expect(ticket.netCents).toBe(50_000);
  });

  test('a blank unit is refused instead of silently defaulting', () => {
    expect(() =>
      buildSettlementTicket({ quantityBu: 1, priceCentsPerBu: 1, unit: '  ' }),
    ).toThrow(RangeError);
  });
});

describe('F13-1/F14-3: the unreachable lot-to-ticket helper is removed', () => {
  test('elevator.ts no longer exports settlementTicketForLot', () => {
    expect('settlementTicketForLot' in elevator).toBe(false);
  });
});

describe('E30-2: published calculator delegates to the canonical ticket', () => {
  test('object form equals the line-item ticket net', () => {
    const input = {
      quantityBu: 1_000,
      priceCentsPerBu: 500,
      shrinkQuantityBu: 20,
      dryingFeeCents: 8_000,
      gradeDiscountCents: 5_000,
      crackedDockageCents: 1_000,
      mixingDockageCents: 2_000,
      mycotoxinDockageCents: 750,
      inspectionDockageCents: 400,
      queueCostCents: 450,
      handlingCents: 300,
      freightCents: 1_200,
    };
    expect(elevatorSettlementCents(input)).toBe(
      buildSettlementTicket(input).netCents,
    );
  });

  test('numeric legacy overload keeps its historical formula', () => {
    expect(elevatorSettlementCents(100, 500, 980, 300)).toBe(48_720);
  });
});
