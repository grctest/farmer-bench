/**
 * Entity-readiness regressions for the storage -> drying -> sale-grade single
 * gate seam (prompt_results/entity-readiness/seams/
 * storage-drying-sale-grade-single-gate).
 *
 * F1: `settle_specialty_contract` must price a heating/wet lot through the one
 *     settlement-grade authority (`sample`) and must not skip the food-safety
 *     quarantine hold.
 * F2: the prepaid `dry_batch` charge is credited at every drying-fee outlet
 *     (including a co-op delivery) and is consumed once, never re-claimed.
 */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { clockAtTick } from '../../../src/farmbench/engine/clock.ts';
import { COOP_DELIVERY_BUYER_ID } from '../../../src/farmbench/engine/coop.ts';
import { advanceStoredCropQuality } from '../../../src/farmbench/engine/crop-quality.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import { consumeInventoryQuantity } from '../../../src/farmbench/engine/storage-logistics.ts';
import { findTool } from '../../../src/farmbench/tools/registry.ts';
import type {
  ToolInvocationContext,
  ToolInvocationResult,
} from '../../../src/farmbench/tools/registry-types.ts';

const catalog = await loadCatalogBundle();
const context: ToolInvocationContext = { catalog, seed: 'seam05' };

function invoke(
  name: string,
  state: FarmState,
  args: Record<string, unknown> = {},
): ToolInvocationResult {
  const tool = findTool(name);
  if (tool === undefined) throw new Error(`missing tool ${name}`);
  return tool.invoke(state, args, context);
}

const DELIVERY_DAY = 240;

function ethanolContract() {
  return {
    id: 'SPEC-IP-SEAM',
    programmeId: 'ethanol_processor',
    status: 'signed' as const,
    signedYearIndex: 0,
    signedDay: 1,
    deliverySlot: null,
    priceBasis: null,
    deliveryDay: DELIVERY_DAY,
    deliveryYearIndex: 0,
    documents: ['delivery_slot', 'moisture_record', 'test_weight_record'],
    settledLotIds: [],
    premiumCentsPerBu: 25,
  };
}

function cornLot(overrides: Record<string, unknown> = {}) {
  return {
    id: 'L-SEAM',
    productId: 'corn',
    quantity: 1_000,
    unit: 'bu',
    valueCents: 500_000,
    grade: 'US No. 1',
    moisturePct: 14,
    hazardAssay: 'safe',
    specialtyIdentity: { programmeId: 'ethanol_processor' },
    ...overrides,
  } as FarmState['inventory'][number];
}

/** Evening session at the published delivery day with a signed IP contract. */
function specialtyState(lot: FarmState['inventory'][number]): FarmState {
  const base = buildStartingState(catalog);
  return {
    ...base,
    clock: clockAtTick((DELIVERY_DAY - 1) * 4 + 2),
    market: { pricesCents: { corn: 500 } },
    inventory: [lot],
    extendedSystems: {
      ...base.extendedSystems,
      signedSpecialtyContracts: { contracts: [ethanolContract()] },
    },
  } as FarmState;
}

function withCoop(lot: FarmState['inventory'][number]): FarmState {
  const base = buildStartingState(catalog);
  return {
    ...base,
    inventory: [{ ...lot, hazardAssay: 'safe' }],
    scheduled: [
      ...base.scheduled,
      {
        id: 'DELIVERY-COOP-SEAM',
        kind: 'delivery' as const,
        dueDay: base.clock.day,
        dueYearIndex: base.clock.yearIndex,
        amountCents: null,
        productId: 'elevator',
        rankedBuyerId: COOP_DELIVERY_BUYER_ID,
        quantity: 500,
        unit: 'bu',
      },
    ],
    extendedSystems: {
      ...base.extendedSystems,
      coop: { equityCents: 100_000, membershipShares: 1 },
      marketSalePaths: {
        ...(base.extendedSystems?.marketSalePaths ?? {}),
      },
    },
  } as FarmState;
}

describe('F1 settle_specialty_contract consumes the shared sale-grade gate', () => {
  test('a heating wet lot settles at the sample grade, not its persisted grade', () => {
    const heating = cornLot({
      id: 'L-HEAT',
      grade: 'US No. 1',
      moisturePct: 20,
      wetHoldingHours: 36,
      grainTemperatureC: 35,
      donRiskPct: 0.4,
    });
    const result = invoke(
      'settle_specialty_contract',
      specialtyState(heating),
      {
        lotId: 'L-HEAT',
        quantity: 100,
        contractId: 'SPEC-IP-SEAM',
      },
    );
    expect(result.code).toBe('OK');
    const data = result.data as Record<string, unknown>;
    expect(data['grade']).toBe('sample');

    // The shared gate prices the same lot at the spot outlet at `sample` too.
    const spot = invoke(
      'sell_spot',
      specialtyState({ ...heating, storageStructureId: 'elevator' }),
      { crop: 'corn', lotId: 'L-HEAT', quantity: 100 },
    );
    expect(spot.code).toBe('OK');
    expect((spot.data as Record<string, unknown>)['grade']).toBe('sample');
  });

  test('a dry cool sound lot still settles at its persisted grade', () => {
    const sound = cornLot({
      id: 'L-SOUND',
      grade: 'US No. 1',
      moisturePct: 14,
    });
    const result = invoke('settle_specialty_contract', specialtyState(sound), {
      lotId: 'L-SOUND',
      quantity: 100,
      contractId: 'SPEC-IP-SEAM',
    });
    expect(result.code).toBe('OK');
    expect((result.data as Record<string, unknown>)['grade']).toBe('US No. 1');
  });

  test('a quarantined lot is refused by the food-safety hold', () => {
    const quarantined = cornLot({ id: 'L-QUAR', quarantined: true });
    const result = invoke(
      'settle_specialty_contract',
      specialtyState(quarantined),
      { lotId: 'L-QUAR', quantity: 100, contractId: 'SPEC-IP-SEAM' },
    );
    expect(result.code).toBe('LOT_QUARANTINED');
  });
});

describe('F2 the prepaid drying credit is credited once and consumed', () => {
  test('consumeInventoryQuantity consumes the drying credit proportionally', () => {
    const lot = cornLot({ id: 'L-CREDIT', dryingFeePaidCents: 4_000 });
    const half = consumeInventoryQuantity([lot], 'L-CREDIT', 500);
    expect(
      (half[0] as { dryingFeePaidCents?: number }).dryingFeePaidCents,
    ).toBe(2_000);
    const rest = consumeInventoryQuantity(half, 'L-CREDIT', 500);
    expect(
      rest.find((candidate) => candidate.id === 'L-CREDIT'),
    ).toBeUndefined();
  });

  test('a co-op delivery credits the drying fee already paid by dry_batch', () => {
    const wetWithCredit = cornLot({
      id: 'L-COOP-CREDIT',
      moisturePct: 20,
      dryingFeePaidCents: 50_000,
    });
    const credited = invoke('deliver_to_coop', withCoop(wetWithCredit), {
      lotId: 'L-COOP-CREDIT',
      bushels: 500,
    });
    expect(credited.code).toBe('OK');
    const creditedTicket = (credited.data as Record<string, unknown>)[
      'settlementTicket'
    ] as { lines?: readonly { label: string; amountCents: number }[] };
    const creditedDryingLine =
      creditedTicket.lines?.find((line) => line.label === 'drying_charge') ??
      null;

    const wetNoCredit = cornLot({ id: 'L-COOP-PLAIN', moisturePct: 20 });
    const uncredited = invoke('deliver_to_coop', withCoop(wetNoCredit), {
      lotId: 'L-COOP-PLAIN',
      bushels: 500,
    });
    expect(uncredited.code).toBe('OK');
    const plainTicket = (uncredited.data as Record<string, unknown>)[
      'settlementTicket'
    ] as { lines?: readonly { label: string; amountCents: number }[] };
    const plainDryingLine =
      plainTicket.lines?.find((line) => line.label === 'drying_charge') ?? null;

    expect(plainDryingLine).not.toBeNull();
    // The prepaid charge is credited: no second drying charge is billed.
    expect(creditedDryingLine).toBeNull();
  });
});

describe('F3 the Night storage-quality pass does not rewrite grain temperature', () => {
  test('a bin-entry grain temperature survives the Night grade pass', () => {
    const lot = cornLot({
      id: 'L-F3',
      grade: 'US No. 2',
      moisturePct: 16,
      grainTemperatureC: 31,
      storageQuality: {
        storedYearIndex: 0,
        storedDay: 1,
        handlingClass: 'grain',
      },
    });
    const next = advanceStoredCropQuality([lot], clockAtTick(30 * 4), []);
    const after = next[0] as
      | { grainTemperatureC?: number; grade?: string | null }
      | undefined;
    expect(after).toBeDefined();
    expect(after?.grainTemperatureC).toBe(31);
  });
});
