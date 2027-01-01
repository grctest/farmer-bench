import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { sccPriceAdjustmentCentsPerCwt } from '../../../src/farmbench/engine/calibrated-livestock.ts';
import { createRun, endPhase } from '../../../src/farmbench/engine/facade.ts';
import { buildSalesObservationSlices } from '../../../src/farmbench/engine/observe-views.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import type {
  FarmState,
  HerdState,
} from '../../../src/farmbench/engine/state/types.ts';
import {
  createSession,
  invokeTool,
} from '../../../src/farmbench/runner/dispatcher.ts';
import { validateToolArgs } from '../../../src/farmbench/runner/tool-validation.ts';
import { findTool } from '../../../src/farmbench/tools/registry.ts';

// @lat: [[unit#Unit test suite#agent-sales-readiness-v2-milk-scc]]
const catalog = await loadCatalogBundle();

async function freshSession(seed = '1') {
  const run = await createRun({ seed });
  return createSession(run);
}

function dairyHerd(state: FarmState): HerdState {
  const herd = state.livestock.find((h) => h.speciesId === 'dairy_cow');
  if (herd === undefined) throw new Error('missing dairy herd');
  return herd;
}

/** Adds a used milking parlor machine to a state, the collect prerequisite. */
function withParlor(state: FarmState, machineId = 'M-PARLOR'): FarmState {
  const template = state.machinery.machines[0];
  if (template === undefined) throw new Error('missing machine template');
  return {
    ...state,
    machinery: {
      machines: [
        ...state.machinery.machines,
        {
          ...template,
          machineId,
          equipmentId: 'milking_parlor',
          condition: 95,
          laidUp: false,
        },
      ],
    },
  };
}

function withoutArrivalStandstill(herd: HerdState): HerdState {
  const { purchaseOnFile: _drop, ...rest } = herd as HerdState & {
    readonly purchaseOnFile?: unknown;
  };
  return { ...rest, movements: [] };
}

describe('sales readiness v2 — milk components, SCC and cold chain', () => {
  test('F-01 calving a bred herd survives the Night canonical-JSON invariant', async () => {
    const session = await freshSession();
    await invokeTool(session, 'buy_livestock', {
      species: 'dairy_cow',
      head: 6,
      daysBred: 280,
    });
    expect(() => {
      for (let i = 0; i < 12; i += 1) {
        session.run = endPhase(session.run);
      }
    }).not.toThrow();
    const herd = dairyHerd(session.run.state);
    expect(herd.head).toBeGreaterThan(6);
    expect(herd.lactationDay ?? 0).toBeLessThan(5);
  });

  test('F-02 an active withdrawal does not re-seed mastitis from missed milkings', async () => {
    const session = await freshSession();
    await invokeTool(session, 'buy_livestock', {
      species: 'dairy_cow',
      head: 6,
      lactating: true,
      lactationDay: 100,
    });
    const herd = dairyHerd(session.run.state);
    session.run = {
      ...session.run,
      state: {
        ...session.run.state,
        livestock: session.run.state.livestock.map((candidate) =>
          candidate.id === herd.id
            ? {
                ...candidate,
                mastitis: 0,
                scc: 80,
                milkingsToday: 0,
                missedMilkings: 0,
                treatments: [
                  {
                    id: 'TRT-1',
                    groupId: candidate.id,
                    product: 'mastitis-antibiotic',
                    startedTick: session.run.state.clock.ticks,
                    withdrawalTicks: 16,
                  },
                ],
              }
            : candidate,
        ),
      },
    };
    session.run = endPhase(session.run);
    const after = dairyHerd(session.run.state);
    expect(after.mastitis).toBe(0);
    expect(after.scc ?? 0).toBeLessThan(400);
  });

  test('F-04 automatic winter lay-up skips the milking parlor in a freezing night', async () => {
    const session = await freshSession();
    const state = session.run.state;
    const template = state.machinery.machines[0];
    if (template === undefined) throw new Error('missing machine template');
    const day330Tick = state.clock.ticks + (330 - state.clock.day) * 4;
    session.run = {
      ...session.run,
      state: {
        ...state,
        clock: { ...state.clock, day: 330, ticks: day330Tick },
        machinery: {
          machines: [
            ...state.machinery.machines,
            {
              ...template,
              machineId: 'M-PARLOR',
              equipmentId: 'milking_parlor',
              condition: 95,
              laidUp: false,
            },
            {
              ...template,
              machineId: 'M-SPRAYER',
              equipmentId: 'sprayer',
              condition: 95,
              laidUp: false,
              winterExposureEligible: true,
            },
          ],
        },
      },
    };
    for (let i = 0; i < 4; i += 1) session.run = endPhase(session.run);
    const parlor = session.run.state.machinery.machines.find(
      (machine) => machine.machineId === 'M-PARLOR',
    );
    const sprayer = session.run.state.machinery.machines.find(
      (machine) => machine.machineId === 'M-SPRAYER',
    );
    expect(parlor?.laidUp).toBe(false);
    expect(sprayer?.laidUp).toBe(true);
  });

  test('F-05 saleable lots quote a settled milk lot off component pricing', () => {
    const state = withParlor(buildStartingState(catalog));
    const herd = state.livestock[0];
    if (herd === undefined) throw new Error('missing herd');
    const milkState: FarmState = {
      ...state,
      livestock: [
        {
          ...herd,
          id: 'H-MILK',
          speciesId: 'dairy_cow',
          head: 6,
          lactationDay: 100,
          scc: 100,
          tankTempC: 3,
        },
      ],
      inventory: [
        ...state.inventory,
        {
          id: 'LIV-H-MILK-1',
          productId: 'milk',
          quantity: 500,
          unit: 'lb',
          valueCents: 9500,
          grade: 'standard',
          milkFatPct: 3.47,
          milkProteinPct: 2.98,
          scc: 100,
          componentMultiplier: 0.943,
          sccDiscount: 1.022,
          netPriceMultiplier: 0.963,
          origin: { herdId: 'H-MILK', day: 1, yearIndex: 0 },
        } as never,
      ],
    };
    const sales = buildSalesObservationSlices(milkState);
    const milkLot = sales?.saleableLots?.find((lot) => lot.cropId === 'milk');
    expect(milkLot).toBeDefined();
    expect(milkLot?.basePriceCentsPerUnit).toBe(19);
    expect(milkLot?.gradeDiscountRate).toBe(0);
    expect(milkLot?.netQuoteCentsPerUnit).toBe(Math.round(19 * 0.963));
    expect(milkLot?.enablingTool).toBe('sell_product');
    expect(milkLot?.milkGrade).toBe('standard');
    expect(milkLot?.scc).toBe(100);
    expect(milkLot?.fatPct).toBe(3.47);
    expect(milkLot?.milkNetPriceMultiplier).toBe(0.963);
  });

  test('F-08 SCC adjustment closes the 100-350k and 500-750k dead zones', () => {
    const adjustment = (somaticCellsPerMl: number) =>
      sccPriceAdjustmentCentsPerCwt({
        somaticCellsPerMl,
        antibioticScreenPositive: false,
      });
    expect(adjustment(100_000).adjustmentCentsPerCwt).toBe(40);
    expect(adjustment(150_000).adjustmentCentsPerCwt).toBe(17);
    expect(adjustment(350_000).adjustmentCentsPerCwt).toBe(-75);
    expect(adjustment(400_000).adjustmentCentsPerCwt).toBe(-75);
    expect(adjustment(500_000).adjustmentCentsPerCwt).toBe(-75);
    expect(adjustment(600_000).adjustmentCentsPerCwt).toBe(-105);
    expect(adjustment(750_000).rejected).toBe(true);
    // Monotone: each step up in SCC never raises the price.
    const ladder = [100_000, 200_000, 300_000, 400_000, 500_000, 600_000];
    for (let i = 1; i < ladder.length; i += 1) {
      const value = ladder[i] ?? 0;
      const prior = ladder[i - 1] ?? 0;
      expect(adjustment(value).adjustmentCentsPerCwt).toBeLessThanOrEqual(
        adjustment(prior).adjustmentCentsPerCwt,
      );
    }
  });

  test('F-09 manage_livestock accepts the documented feed opt-ins', () => {
    const tool = findTool('manage_livestock');
    if (tool === undefined) throw new Error('manage_livestock missing');
    const result = validateToolArgs(tool, {
      action: 'feed',
      herdId: 'H-1',
      inventoryLotId: 'L-002',
      quantityKg: 50,
      allowIncompleteRation: true,
      components: ['hay'],
      rationId: 'R-1',
      bunkCmPerHead: 30,
      transitionDays: 7,
      moldRisk: 'moldy',
    });
    expect(result.ok).toBe(true);
  });

  test('F-10 the dairy observation discloses the arrival standstill and certificate', async () => {
    const session = await freshSession();
    await invokeTool(session, 'buy_livestock', {
      species: 'dairy_cow',
      head: 6,
      lactating: true,
      lactationDay: 100,
    });
    const obs = await invokeTool(session, 'get_observation', {});
    const parlour = (
      obs.data as {
        parlourCrew?: readonly {
          milkSaleReadiness?: {
            standstillBlocked: boolean;
            certificateRequired: boolean;
          };
        }[];
      }
    ).parlourCrew?.[0];
    expect(parlour?.milkSaleReadiness?.standstillBlocked).toBe(true);
    expect(parlour?.milkSaleReadiness?.certificateRequired).toBe(true);
  });

  test('F-13 sale echoes the frozen component and SCC split, not 1/1', async () => {
    const session = await freshSession();
    await invokeTool(session, 'buy_livestock', {
      species: 'dairy_cow',
      head: 6,
      lactating: true,
      lactationDay: 100,
    });
    const herd = dairyHerd(session.run.state);
    session.run = {
      ...session.run,
      state: withParlor({
        ...session.run.state,
        livestock: session.run.state.livestock.map((candidate) =>
          candidate.id === herd.id
            ? {
                ...withoutArrivalStandstill(candidate),
                productUnits: 500,
                scc: 100,
                tankTempC: 3,
                milkingParlorMachineId: 'M-PARLOR',
                milkingsToday: 0,
              }
            : candidate,
        ),
      }),
    };
    const collect = await invokeTool(session, 'manage_livestock', {
      action: 'collect',
      herdId: herd.id,
      product: 'milk',
      quantity: 500,
    });
    expect(collect.ok).toBe(true);
    const sell = await invokeTool(session, 'sell_product', {
      product: 'milk',
      quantity: 500,
    });
    expect(sell.ok).toBe(true);
    const data = sell.data as {
      milkComponentMultiplier: number;
      milkSccDiscount: number;
      milkNetPriceMultiplier: number;
    };
    expect(data.milkComponentMultiplier).toBeLessThan(1);
    expect(data.milkSccDiscount).toBeGreaterThan(1);
    expect(data.milkNetPriceMultiplier).toBeCloseTo(
      data.milkComponentMultiplier * data.milkSccDiscount,
      2,
    );
  });

  test('F-14 get_dairy_status publishes predicted grade and multiplier', async () => {
    const session = await freshSession();
    await invokeTool(session, 'buy_livestock', {
      species: 'dairy_cow',
      head: 6,
      lactating: true,
      lactationDay: 100,
    });
    const herd = dairyHerd(session.run.state);
    const status = await invokeTool(session, 'get_dairy_status', {
      herdId: herd.id,
    });
    expect(status.ok).toBe(true);
    const data = status.data as {
      milkGrade: string | null;
      netPriceMultiplier: number;
      componentMultiplier: number;
      sccDiscount: number;
    };
    expect(data.milkGrade).not.toBeNull();
    expect(data.netPriceMultiplier).toBeCloseTo(
      data.componentMultiplier * data.sccDiscount,
      2,
    );
  });

  test('F-15 a fully spoiled milk lot is disposed with a priced write-off', async () => {
    const session = await freshSession();
    await invokeTool(session, 'buy_livestock', {
      species: 'dairy_cow',
      head: 6,
      lactating: true,
      lactationDay: 100,
    });
    const herd = dairyHerd(session.run.state);
    session.run = {
      ...session.run,
      state: withParlor({
        ...session.run.state,
        clock: { ...session.run.state.clock, day: 6, ticks: 20 },
        inventory: [
          ...session.run.state.inventory,
          {
            id: 'LIV-H-SPOIL',
            productId: 'milk',
            quantity: 500,
            unit: 'lb',
            valueCents: 9500,
            grade: 'standard',
            milkFatPct: 3.5,
            milkProteinPct: 3.0,
            scc: 100,
            componentMultiplier: 1,
            sccDiscount: 1,
            netPriceMultiplier: 0.96,
            tankTempC: 6.5,
            collectedOrdinal: 0,
            origin: { herdId: herd.id, day: 1, yearIndex: 0 },
          } as never,
        ],
        livestock: session.run.state.livestock.map((candidate) =>
          candidate.id === herd.id
            ? {
                ...withoutArrivalStandstill(candidate),
                tankTempC: 6.5,
                productUnits: 0,
                milkingParlorMachineId: 'M-PARLOR',
              }
            : candidate,
        ),
      }),
    };
    const cashBefore = session.run.state.finance.cashCents;
    const sell = await invokeTool(session, 'sell_product', {
      product: 'milk',
      quantity: 500,
    });
    expect(sell.ok).toBe(true);
    const data = sell.data as {
      disposed?: boolean;
      revenueCents?: number;
      milkSpoilageShare?: number;
    };
    expect(data.disposed).toBe(true);
    expect(data.revenueCents).toBe(0);
    expect(data.milkSpoilageShare).toBe(1);
    const milkLeft = session.run.state.inventory
      .filter((lot) => lot.productId === 'milk')
      .reduce((total, lot) => total + lot.quantity, 0);
    expect(milkLeft).toBe(0);
    expect(session.run.state.finance.cashCents).toBe(cashBefore);
  });
});
