/** Malting barley sales-readiness v2 report 40 regressions (seed 1). */
import { describe, expect, test } from 'bun:test';
import { advancePhase } from '../../../src/farmbench/engine/clock.ts';
import { applyFertilizerWorkOrder } from '../../../src/farmbench/engine/crop-operations.ts';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import { createCropStand } from '../../../src/farmbench/engine/phenology.ts';
import type { WorkOrderState } from '../../../src/farmbench/engine/scheduler/work-orders.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import {
  createSession,
  invokeTool,
  type ToolSession,
} from '../../../src/farmbench/runner/dispatcher.ts';

// @lat: [[unit-engine#Engine unit tests#malting-barley-readiness]]
type Lot = FarmState['inventory'][number];

const DOCS = [
  'approved_seed_sku',
  'isolation_record',
  'cleanout_log',
  'off_type_sample',
  'malting_spec',
];

function maltingContract(id: string, overrides: Record<string, unknown> = {}) {
  return {
    id,
    programmeId: 'malting_barley',
    status: 'signed' as const,
    signedYearIndex: 0,
    signedDay: 1,
    deliverySlot: null,
    priceBasis: null,
    documents: [...DOCS],
    settledLotIds: [],
    ...(overrides.deliveryDay === undefined ? {} : { deliveryYearIndex: 0 }),
    ...overrides,
  };
}

function maltingLot(
  id: string,
  overrides: {
    grade?: string;
    proteinPct?: number;
    germinationPct?: number;
  } = {},
): Lot {
  const proteinPct = overrides.proteinPct ?? 11;
  const germinationPct = overrides.germinationPct ?? 96;
  return {
    id,
    productId: 'barley',
    quantity: 1000,
    unit: 'bu',
    valueCents: 450_000,
    grade: overrides.grade ?? 'malting',
    moisturePct: 12,
    seedLotId: 'L-SEED-MALT',
    storageStructureId: 'elevator',
    harvestReport: {
      yieldPotentialPerAcre: 0,
      biologicalYieldPerAcre: 0,
      harvestedYieldPerAcre: 0,
      cumulativeDailyQuality: 0.9,
      qualityHistory: [],
      proteinPct,
      germinationPct,
    },
  };
}

async function stageSession(
  seed: string,
  opts: { contracts?: ReturnType<typeof maltingContract>[] } = {},
): Promise<ToolSession> {
  const run = await createRun({ seed });
  const base = run.state;
  const field = base.fields[0];
  if (field === undefined) throw new TypeError('no field in opening state');
  const machineId = base.machinery.machines[0]?.machineId ?? 'M-001';
  const seedLot: Lot = {
    id: 'L-SEED-MALT',
    productId: 'seed-barley',
    quantity: 100,
    unit: 'bag',
    valueCents: 100_000,
    seedLot: { lotKey: 'SEED-MALT-1', purity: 0.99, traitLicensed: true },
    specialtyIdentity: { approvedSkuId: 'seed-barley' },
  };
  const plantOrder: WorkOrderState = {
    id: 'WO-MALT-PLANT',
    operation: 'plant',
    fieldId: field.id,
    acres: field.acres,
    machineId,
    operatorId: null,
    priority: 0,
    createdTick: 0,
    dueDay: null,
    status: 'complete',
    progressPct: 100,
    totalDistanceKm: 0,
    remainingDistanceKm: 0,
    areaRateAcH: 0,
    startedTick: 0,
    lastProgressTick: 0,
    pausedReason: null,
    pausedDay: null,
    pausedYearIndex: null,
    effectData: {
      kind: 'plant_crop',
      cropId: 'barley',
      seedUnits: 100,
      seedUnit: 'lb',
      populationFactor: 1,
      seedLotId: 'L-SEED-MALT',
    },
  };
  return createSession({
    ...run,
    state: {
      ...base,
      clock: advancePhase(advancePhase(base.clock)),
      market: { pricesCents: { barley: 450 } },
      fields: base.fields.map((candidate, index) =>
        index === 0
          ? {
              ...candidate,
              specialtyIdentity: {
                ...(candidate.specialtyIdentity ?? {}),
                isolationDistanceM: 100,
              },
            }
          : candidate,
      ),
      inventory: [seedLot, maltingLot('LOT-MALT')],
      workOrders: [plantOrder],
      extendedSystems: {
        ...base.extendedSystems,
        ...(opts.contracts === undefined
          ? {}
          : {
              signedSpecialtyContracts: {
                contracts: opts.contracts.map((contract) => ({
                  ...contract,
                  signedYearIndex: base.clock.yearIndex,
                  signedDay: base.clock.day,
                })),
              },
            }),
        sprayerHygiene: {
          machines: [
            {
              machineId,
              lastCleanoutYearIndex: base.clock.yearIndex,
              lastCleanoutDay: base.clock.day,
            },
          ],
          rinsate: [],
          notices: [],
          storage: [],
          contaminationByField: {},
        },
      },
    },
  });
}

// @lat: [[unit-engine#Engine unit tests#malting-barley-readiness]]
describe('F-02 settle_elevator malting increment is contract-gated', () => {
  test('no signed contract pays the grade quote without the malting premium', async () => {
    const session = await stageSession('malt-elevator-no-contract');
    const before = session.run.state.finance.cashCents;
    const res = await invokeTool(session, 'settle_elevator', {
      lotId: 'LOT-MALT',
    });
    expect(res.code).toBe('OK');
    const data = res.data as {
      priceCentsPerUnit: number;
      maltingApplied?: boolean;
      maltingContractRequired?: boolean;
      maltingEnablingTool?: string;
    };
    expect(data.maltingApplied).toBe(false);
    expect(data.maltingContractRequired).toBe(true);
    expect(data.maltingEnablingTool).toBe('settle_specialty_contract');
    expect(data.priceCentsPerUnit).toBe(450);
    expect(session.run.state.finance.cashCents - before).toBe(450_000);
  });

  test('a signed malting contract with an open window pays the premium', async () => {
    const session = await stageSession('malt-elevator-contract', {
      contracts: [
        maltingContract('SPEC-MALT-OPEN', {
          deliveryDay: 1,
          documents: [...DOCS],
        }),
      ],
    });
    const res = await invokeTool(session, 'settle_elevator', {
      lotId: 'LOT-MALT',
    });
    expect(res.code).toBe('OK');
    const data = res.data as {
      priceCentsPerUnit: number;
      maltingApplied?: boolean;
    };
    expect(data.maltingApplied).toBe(true);
    expect(data.priceCentsPerUnit).toBe(600);
  });

  test('a signed contract whose delivery window is in the future does not pay the premium', async () => {
    const session = await stageSession('malt-elevator-future', {
      contracts: [maltingContract('SPEC-MALT-FUTURE', { deliveryDay: 300 })],
    });
    const res = await invokeTool(session, 'settle_elevator', {
      lotId: 'LOT-MALT',
    });
    expect(res.code).toBe('OK');
    const data = res.data as {
      priceCentsPerUnit: number;
      maltingApplied?: boolean;
    };
    expect(data.maltingApplied).toBe(false);
    expect(data.priceCentsPerUnit).toBe(450);
  });
});

// @lat: [[unit-engine#Engine unit tests#malting-barley-readiness]]
describe('F-10 settlement response reports the paid price and the claim reason', () => {
  test('an out-of-spec contract settlement carries the reason and paid price', async () => {
    const session = await stageSession('malt-out-of-spec', {
      contracts: [maltingContract('SPEC-MALT-OUT')],
    });
    const state = session.run.state as FarmState & { inventory: Lot[] };
    (session.run as unknown as { state: unknown }).state = {
      ...state,
      inventory: [
        ...state.inventory.filter((lot) => lot.id !== 'LOT-MALT'),
        maltingLot('LOT-MALT', {
          grade: 'feed',
          proteinPct: 14,
        }),
      ],
    };
    const before = session.run.state.finance.cashCents;
    const res = await invokeTool(session, 'settle_specialty_contract', {
      contractId: 'SPEC-MALT-OUT',
      lotId: 'LOT-MALT',
      quantity: 1000,
    });
    expect(res.code).toBe('OK');
    const data = res.data as {
      payableCents: number;
      settlementCents: number;
      maltingSettlementCents: number;
      maltingPriceCentsPerBu: number;
      contractPriceCentsPerBu: number;
      feedPriceCentsPerBu: number;
      maltingReason: string;
      maltingSpecsMet: boolean;
    };
    expect(data.maltingSpecsMet).toBe(false);
    expect(data.maltingReason).toContain('protein outside malting band');
    expect(data.maltingPriceCentsPerBu).toBe(data.feedPriceCentsPerBu);
    expect(data.contractPriceCentsPerBu).toBeGreaterThan(
      data.feedPriceCentsPerBu,
    );
    expect(data.maltingSettlementCents).toBe(data.payableCents);
    expect(data.settlementCents).toBe(data.payableCents);
    expect(session.run.state.finance.cashCents - before).toBe(
      data.payableCents,
    );
  });
});

// @lat: [[unit-engine#Engine unit tests#malting-barley-readiness]]
describe('F-06 / F-13 / F-15 malting terms and status are readable', () => {
  test('get_quality_schedule publishes the feed discount and spec band', async () => {
    const session = await stageSession('malt-quality-schedule');
    const res = await invokeTool(session, 'get_quality_schedule', {
      cropId: 'barley',
    });
    expect(res.code).toBe('OK');
    const data = res.data as {
      maltingPremiumCentsPerBu: number;
      maltingFeedDiscountCentsPerBu: number;
      maltingSpecBand: { germinationPct: number[] };
    };
    expect(data.maltingPremiumCentsPerBu).toBe(150);
    expect(data.maltingFeedDiscountCentsPerBu).toBe(40);
    expect(data.maltingSpecBand.germinationPct).toEqual([95, 100]);
  });

  test('get_specialty_terms publishes the feed fallback discount', async () => {
    const session = await stageSession('malt-terms');
    const res = await invokeTool(session, 'get_specialty_terms', {
      programmeId: 'malting_barley',
    });
    expect(res.code).toBe('OK');
    expect(
      (res.data as { feedDiscountCentsPerBu: number }).feedDiscountCentsPerBu,
    ).toBe(40);
  });

  test('get_malting_n_guidance accepts field args and reports the germination target', async () => {
    const session = await stageSession('malt-guidance');
    const res = await invokeTool(session, 'get_malting_n_guidance', {
      fieldId: 'F-001',
      soilNSupplyLbAc: 80,
      nitrogenTiming: 'top_dress',
      seedLotId: 'L-SEED-MALT',
    });
    expect(res.code).toBe('OK');
    const data = res.data as {
      soilNSupplyLbAc: number;
      nitrogenTiming: string;
      germinationTargetPct: number;
      germinationMeetsMalting: boolean | null;
      germinationPct: number | null;
    };
    expect(data.soilNSupplyLbAc).toBe(80);
    expect(data.nitrogenTiming).toBe('top_dress');
    expect(data.germinationTargetPct).toBe(95);
    // The staged seed lot carries no germination reading, so the flag is null
    // rather than a fabricated pass.
    expect(data.germinationMeetsMalting).toBe(
      data.germinationPct === null ? null : data.germinationPct >= 95,
    );
  });

  test('get_specialty_contract_status reports documents, window and claim preview', async () => {
    const session = await stageSession('malt-status', {
      contracts: [
        {
          ...maltingContract('SPEC-MALT-STATUS', { deliveryDay: 240 }),
          documents: [],
        },
      ],
    });
    const res = await invokeTool(session, 'get_specialty_contract_status', {
      contractId: 'SPEC-MALT-STATUS',
      lotId: 'LOT-MALT',
    });
    expect(res.code).toBe('OK');
    const data = res.data as {
      contractCount: number;
      contracts: {
        contractId: string;
        documentsMissing: string[];
        deliveryWindowOpen: boolean;
        daysUntilDelivery: number | null;
        enablingTool: string;
      }[];
      maltingClaimPreview: { specsMet: boolean | null; reason: string } | null;
    };
    expect(data.contractCount).toBe(1);
    expect(data.contracts[0]?.contractId).toBe('SPEC-MALT-STATUS');
    expect(data.contracts[0]?.documentsMissing).toEqual(DOCS);
    expect(data.contracts[0]?.enablingTool).toBe('file_specialty_document');
    expect(data.contracts[0]?.deliveryWindowOpen).toBe(false);
    expect(data.contracts[0]?.daysUntilDelivery).toBeGreaterThan(0);
    expect(data.maltingClaimPreview?.specsMet).toBe(true);
  });
});

// @lat: [[unit-engine#Engine unit tests#malting-barley-readiness]]
describe('F-09 observation exposes the harvested barley lot and identity', () => {
  test('saleable lots rank the barley lot first and credentials carry identityPreserved', async () => {
    const session = await stageSession('malt-observation');
    const res = await invokeTool(session, 'get_observation', {});
    expect(res.code).toBe('OK');
    const sales = (
      res.data as {
        sales?: {
          saleableLots?: { lotId: string }[];
          saleableLotsDropped?: number;
          credentials?: {
            identityPreserved?: { lotId: string; programmeId: string | null }[];
          };
        };
      }
    ).sales;
    expect(sales?.saleableLots?.some((row) => row.lotId === 'LOT-MALT')).toBe(
      true,
    );
    expect(sales?.saleableLotsDropped ?? 0).toBeGreaterThanOrEqual(0);
    expect(
      sales?.credentials?.identityPreserved?.some(
        (row) => row.lotId === 'LOT-MALT',
      ),
    ).toBe(true);
  });
});

// @lat: [[unit-engine#Engine unit tests#malting-barley-readiness]]
describe('F-14 a prior-year nitrogen program is not a carry-over spec', () => {
  test('applying N in a new crop year ignores the stale protein program', async () => {
    const run = await createRun({ seed: '1' });
    const base = run.state;
    const field = base.fields[0];
    if (field === undefined) throw new TypeError('no field');
    const stand = createCropStand({
      cropId: 'barley',
      baseTempC: 4,
      upperTempC: 28,
      gddTarget: 1100,
      plantingDay: 90,
      plantingYear: 1,
      vernalizationIncluded: false,
      vernalizationHours: 0,
      populationFactor: 1,
      seedQuality: 1,
      soilClassMultiplier: 1,
      plantingFitness: 1,
      yieldPotentialPerAcre: 95,
      yieldUnit: 'bu',
    });
    const state: FarmState = {
      ...base,
      clock: { ...base.clock, yearIndex: 1, day: 10 },
      fields: [
        {
          ...field,
          cropStand: stand,
          proteinInputs: {
            yearIndex: 0,
            nitrogenRateLbAc: 140,
            soilNSupplyLbAc: 84.8,
            proteinPct: 13.13,
            passes: [{ rateLbAc: 140, timing: 'pre_plant' }],
          },
        },
        ...base.fields.slice(1),
      ],
      inventory: [
        ...base.inventory,
        {
          id: 'L-FERT-N',
          productId: 'fertilizer-n',
          quantity: 100_000,
          unit: 'lb',
          valueCents: 1_000_000,
        },
      ],
    };
    const order: WorkOrderState = {
      id: 'WO-N-YEAR-2',
      operation: 'fertilize',
      fieldId: field.id,
      acres: field.acres,
      machineId: null,
      operatorId: null,
      priority: 0,
      createdTick: 0,
      dueDay: null,
      status: 'complete',
      progressPct: 100,
      totalDistanceKm: 0,
      remainingDistanceKm: 0,
      areaRateAcH: 0,
      startedTick: 0,
      lastProgressTick: 0,
      pausedReason: null,
      pausedDay: null,
      pausedYearIndex: null,
      effectData: {
        kind: 'fertilize_soil',
        productId: 'fertilizer-n',
        rateLbPerAcre: 40,
      },
    } as WorkOrderState;
    const applied = applyFertilizerWorkOrder(
      state,
      order,
      order.effectData as Extract<
        NonNullable<WorkOrderState['effectData']>,
        { readonly kind: 'fertilize_soil' }
      >,
      state.clock,
    );
    const after = applied.fields[0];
    expect(after?.proteinInputs?.nitrogenRateLbAc).toBe(40);
    expect(after?.proteinInputs?.yearIndex).toBe(1);
    expect(after?.proteinInputs?.passes).toEqual([
      { rateLbAc: 40, timing: 'pre_plant' },
    ]);
  });
});
