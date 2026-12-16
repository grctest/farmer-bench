import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../src/farmbench/catalog/loader.ts';
import {
  lotSourceHerdIds,
  lotWithdrawalProbe,
} from '../src/farmbench/engine/food-safety.ts';
import { recordTreatment } from '../src/farmbench/engine/livestock-health.ts';
import {
  applyCopperPoisoning,
  assessCopperPoisoning,
} from '../src/farmbench/engine/livestock-nutrition.ts';
import {
  LIVESTOCK_SALE_GATE_CODES,
  livestockSaleGate,
} from '../src/farmbench/engine/livestock-sale-gate.ts';
import { buildStartingState } from '../src/farmbench/engine/scenario.ts';
import type {
  FarmState,
  HerdState,
  InventoryLotState,
} from '../src/farmbench/engine/state/types.ts';
import { livestockToolEntries } from '../src/farmbench/tools/livestock/livestock.ts';
import {
  MAX_BOUGHT_HERD_QUARANTINE_DAYS,
  quarantineHerd,
  sellLivestockProduct,
} from '../src/farmbench/tools/livestock/registry-livestock-sales.ts';
import { communityToolEntries } from '../src/farmbench/tools/registry/community.ts';
import type { ToolInvocationContext } from '../src/farmbench/tools/registry-types.ts';

// @lat: [[unit-root#Top-level tests#sale-lineage]]
const catalog = await loadCatalogBundle();
const SEED = 'sale-lineage';
const context: ToolInvocationContext = { catalog, seed: SEED };

function baseState(): FarmState {
  return buildStartingState(catalog);
}

function makeHerd(
  id: string,
  speciesId: string,
  overrides: Partial<HerdState> = {},
): HerdState {
  return { id, speciesId, head: 10, valueCents: 100_000, ...overrides };
}

function milkLot(
  id: string,
  herdId?: string,
  overrides: Partial<InventoryLotState> = {},
): InventoryLotState {
  return {
    id,
    productId: 'milk',
    quantity: 10,
    unit: 'lb',
    valueCents: 420,
    ...(herdId === undefined
      ? {}
      : { origin: { herdId, day: 1, yearIndex: 0 } }),
    residueTestResult: {
      tested: true,
      passed: true,
      reason: 'OK',
      riskPct: 0,
      fineCents: 0,
    },
    ...overrides,
  };
}

function sell(state: FarmState, lots: readonly InventoryLotState[]) {
  return sellLivestockProduct(
    { ...state, inventory: [...state.inventory, ...lots] },
    { product: 'milk', quantity: 5 },
    context,
  );
}

function invoke(
  entries: readonly {
    readonly tool: {
      readonly name: string;
      readonly invoke: (
        state: FarmState,
        args: unknown,
        context?: ToolInvocationContext,
      ) => { readonly code: string };
    };
  }[],
  name: string,
  state: FarmState,
  args: Record<string, unknown>,
) {
  const entry = entries.find((candidate) => candidate.tool.name === name);
  if (entry === undefined) throw new TypeError(`missing tool ${name}`);
  return entry.tool.invoke(state, args, context);
}

describe('T08-01 sale lineage resolution', () => {
  test('source herd ids come from the lot origin, id and processed chain', () => {
    const parent = milkLot('L-PARENT', 'H-A');
    const child: InventoryLotState = {
      id: 'L-CHILD',
      productId: 'processed_cheese',
      quantity: 1,
      unit: 'kg',
      valueCents: 100,
      processedFromLotId: parent.id,
    };
    expect(lotSourceHerdIds(parent)).toEqual(['H-A']);
    expect(lotSourceHerdIds(child, [parent])).toEqual(['H-A']);
    expect(
      lotSourceHerdIds({
        ...milkLot('L-BARE'),
        seedLotId: 'SEED-1',
      }),
    ).toEqual([]);
  });

  test('the per-lot predicate reads only the named herd, not a species match', () => {
    const state = baseState();
    const treated = makeHerd('H-TREATED', 'dairy_cow', {
      treatments: [
        recordTreatment('H-TREATED', 'antibiotic', state.clock.ticks, 100),
      ],
    });
    const clean = makeHerd('H-CLEAN', 'dairy_cow');
    const fromClean = lotWithdrawalProbe(
      [treated, clean],
      milkLot('L-CLEAN', 'H-CLEAN'),
      state.clock.ticks,
    );
    const fromTreated = lotWithdrawalProbe(
      [treated, clean],
      milkLot('L-TREATED', 'H-TREATED'),
      state.clock.ticks,
    );
    expect(fromClean).toEqual({
      lineageComplete: true,
      withdrawalActive: false,
    });
    expect(fromTreated).toEqual({
      lineageComplete: true,
      withdrawalActive: true,
    });
    expect(
      lotWithdrawalProbe([treated], milkLot('L-NONE'), state.clock.ticks),
    ).toEqual({ lineageComplete: false, withdrawalActive: false });
  });

  test('a lot with no herd lineage is refused even when it has another origin', () => {
    const state = baseState();
    const result = sell(state, [
      milkLot('L-NO-HERD', undefined, { seedLotId: 'SEED-9' }),
    ]);
    expect(result.code).toBe('TRACEABILITY_INCOMPLETE');
    expect(LIVESTOCK_SALE_GATE_CODES.TRACEABILITY_INCOMPLETE).toBe(
      'TRACEABILITY_INCOMPLETE',
    );
  });

  test('withdrawal follows the named source herd without a same-species fallback', () => {
    const state = baseState();
    const treated = makeHerd('H-TREATED', 'dairy_cow', {
      treatments: [
        recordTreatment('H-TREATED', 'antibiotic', state.clock.ticks, 100),
      ],
    });
    const clean = makeHerd('H-CLEAN', 'dairy_cow');
    const withBoth: FarmState = { ...state, livestock: [treated, clean] };
    expect(sell(withBoth, [milkLot('L-FROM-CLEAN', 'H-CLEAN')]).code).not.toBe(
      'WITHDRAWAL_ACTIVE',
    );
    expect(
      ['WITHDRAWAL_ACTIVE', 'WITHDRAWAL_BLOCKED'].includes(
        sell(withBoth, [milkLot('L-FROM-TREATED', 'H-TREATED')]).code,
      ),
    ).toBe(true);
  });
});

describe('T08-01 provenance at every outlet', () => {
  test('deliver_to_coop passes the resolved lot to the shared sale gate', () => {
    const base = baseState();
    const lot = milkLot('L-COOP');
    const state: FarmState = {
      ...base,
      extendedSystems: {
        ...base.extendedSystems,
        coop: { equityCents: 100_000, membershipShares: 1 },
      },
      inventory: [
        ...base.inventory,
        {
          ...lot,
          id: 'L-COOP-GRAIN',
          productId: 'corn',
          unit: 'bu',
          quantity: 100,
          valueCents: 50_000,
          grade: 'condemned',
        },
      ],
    };
    const result = invoke(communityToolEntries, 'deliver_to_coop', state, {
      lotId: 'L-COOP-GRAIN',
      bushels: 10,
    });
    expect(result.code).toBe('UNSOUND_LOT');
  });

  test('capped copper attribution reaches the sale gate result', () => {
    const state = baseState();
    const herd = makeHerd('H-COPPER', 'sheep', {
      head: 101,
      individuals: Array.from({ length: 101 }, (_, index) => ({
        id: `A-${index}`,
        herdId: 'H-COPPER',
      })),
    });
    const assessment = assessCopperPoisoning({
      speciesId: 'sheep',
      productId: 'mineral-mix',
      quantityKg: 1,
      head: 101,
    });
    const dosed = applyCopperPoisoning(
      herd,
      assessment,
      state.clock,
      state.clock.ticks,
      1,
    );
    expect(dosed.capped).toBe(true);
    expect(dosed.herd.copperAttributionCapped).toBe(true);
    const gate = livestockSaleGate(state, {
      herd: dosed.herd,
      ordinal: state.clock.yearIndex * 365 + state.clock.day,
      currentTick: state.clock.ticks,
    });
    expect(gate.attributionCapped).toBe(true);
  });
});

describe('T08-01 bought-in quarantine deadline', () => {
  test('quarantine_herd bounds the deadline and the sale gate consumes it', () => {
    const state = baseState();
    const herd = makeHerd('H-BOUGHT', 'feedlot');
    const withHerd: FarmState = { ...state, livestock: [herd] };
    const ordinal = state.clock.yearIndex * 365 + state.clock.day;
    const result = quarantineHerd(withHerd, { herdId: 'H-BOUGHT', days: 999 });
    expect(result.code).toBe('OK');
    const data = result.data as {
      days: number;
      quarantineUntilDay: number;
    };
    expect(data.days).toBe(MAX_BOUGHT_HERD_QUARANTINE_DAYS);
    expect(data.quarantineUntilDay).toBe(
      ordinal + MAX_BOUGHT_HERD_QUARANTINE_DAYS,
    );
    const quarantined = result.state.livestock.find(
      (candidate) => candidate.id === 'H-BOUGHT',
    );
    expect(quarantined?.quarantineUntilDay).toBe(data.quarantineUntilDay);
    const blocked = livestockSaleGate(result.state, {
      herd: quarantined ?? herd,
      ordinal,
      currentTick: state.clock.ticks,
    });
    expect(blocked.code).toBe('QUARANTINE_BLOCK');
    expect(blocked.daysRemaining).toBe(MAX_BOUGHT_HERD_QUARANTINE_DAYS);
    const released = livestockSaleGate(result.state, {
      herd: quarantined ?? herd,
      ordinal: data.quarantineUntilDay,
      currentTick: state.clock.ticks,
    });
    expect(released.allowed).toBe(true);
  });

  test('quarantine_herd is provider-invocable and validates its inputs', () => {
    const state = baseState();
    expect(
      livestockToolEntries.some(
        (entry) => entry.tool.name === 'quarantine_herd',
      ),
    ).toBe(true);
    expect(quarantineHerd(state, { herdId: 'MISSING' }).code).toBe(
      'UNKNOWN_ID',
    );
    const herd = state.livestock[0];
    expect(herd).toBeDefined();
    expect(
      quarantineHerd(state, { herdId: herd?.id ?? '', days: -1 }).code,
    ).toBe('VALIDATION_ERROR');
  });
});
