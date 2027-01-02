/** v6 lime-and-pH farmer regressions: F-LP-01..F-LP-10. */
// @lat: [[crops#Crops and soil#Soil amendments and biologicals]]
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../src/farmbench/catalog/loader.ts';
import { cropPlanLedgerVariance } from '../../src/farmbench/engine/crop-plan.ts';
import { applyZoneDECommit } from '../../src/farmbench/engine/crop-zone-commit.ts';
import { buildObservation } from '../../src/farmbench/engine/observe.ts';
import { buildStartingState } from '../../src/farmbench/engine/scenario.ts';
import { postWorkOrderCosts } from '../../src/farmbench/engine/scheduler/index.ts';
import {
  applyLime,
  createSoil,
  phQualityFactor,
} from '../../src/farmbench/engine/soil.ts';
import { limeRecommendationTonsPerAcre } from '../../src/farmbench/engine/soil-variable-rate.ts';
import type { FarmState } from '../../src/farmbench/engine/state/types.ts';
import { findTool } from '../../src/farmbench/tools/registry.ts';
import { createLimeWorkOrder } from '../../src/farmbench/tools/registry-work-order-lime.ts';

const catalog = await loadCatalogBundle();
const context = { catalog };
const SPREADER_ID = 'M-LP-SPREADER';

function limeQuantity(state: FarmState): number {
  return state.inventory
    .filter((lot) => lot.productId === 'lime' && lot.unit === 't')
    .reduce((total, lot) => total + lot.quantity, 0);
}

function limeState(limeTons: number): FarmState {
  const base = buildStartingState(catalog);
  return {
    ...base,
    finance: { ...base.finance, cashCents: 50_000_000 },
    fields: base.fields.map((field, index) =>
      index === 0
        ? {
            ...field,
            // One 400 kg hopper load covers a whole-field 2 t/ac pass.
            acres: 0.2,
            soil: { ...field.soil, ph: 5.6 },
            zones: field.zones?.map((zone) => ({ ...zone, acres: 0.1 })),
          }
        : field,
    ),
    inventory: [
      ...base.inventory,
      {
        id: 'L-LP-LIME',
        productId: 'lime',
        quantity: limeTons,
        unit: 't',
        valueCents: Math.round(limeTons * 3_500),
      },
    ],
    machinery: {
      ...base.machinery,
      machines: [
        ...base.machinery.machines,
        {
          machineId: SPREADER_ID,
          equipmentId: 'lime_capable_spreader',
          condition: 100,
          engineHours: 0,
          lastServiceEngineHours: 0,
          fullConditionValueCents: 2_400_000,
          resaleValueCents: 2_400_000,
          winterDiesel: true,
          configure: { installedOptions: ['lime_spreader_kit'] },
        } as never,
      ],
    },
  };
}

function bookedLimeOrder(
  state: FarmState,
  args: Record<string, unknown>,
): { state: FarmState; order: FarmState['workOrders'][number] } {
  const booked = createLimeWorkOrder(
    state,
    {
      fieldId: 'F-001',
      tonsPerAcre: 2,
      spreaderId: SPREADER_ID,
      incorporationPlanned: true,
      ...args,
    },
    context,
  );
  expect(['OK', 'QUEUED']).toContain(booked.code);
  const order = booked.state.workOrders.find(
    (candidate) => candidate.effectData?.kind === 'lime_soil',
  );
  if (order === undefined) throw new Error('missing lime work order');
  return { state: booked.state, order };
}

function firstField(state: FarmState): FarmState['fields'][number] {
  const field = state.fields[0];
  if (field === undefined) throw new Error('missing field');
  return field;
}

describe('F-LP-01 zoned lime completion settles inventory, ledger and field.lime', () => {
  test('whole-field order consumes per-zone tons, posts field-tagged ledger and stamps field.lime', () => {
    const base = limeState(100);
    const { state, order } = bookedLimeOrder(base, {});
    const afterFirstZone = applyZoneDECommit(
      state,
      order,
      'Z-01',
      state.clock,
      catalog.crops,
    );
    expect(limeQuantity(afterFirstZone)).toBe(99.8);
    expect(firstField(afterFirstZone).lime).toBeUndefined();
    expect(
      firstField(afterFirstZone).zoneSoils?.['Z-01']?.ph ?? 0,
    ).toBeGreaterThan(6.5);
    // The area-weighted field scalar is refreshed from the zone commit so
    // whole-field reads see the zone pH change.
    expect(firstField(afterFirstZone).soil.ph).toBeGreaterThan(5.6);

    const afterSecondZone = applyZoneDECommit(
      afterFirstZone,
      order,
      'Z-02',
      state.clock,
      catalog.crops,
    );
    expect(limeQuantity(afterSecondZone)).toBe(99.6);
    expect(firstField(afterSecondZone).lime?.status).toBe('incorporated');
    const limePostings = afterSecondZone.ledger.postings.filter((posting) =>
      posting.memo.startsWith('Apply lime'),
    );
    expect(limePostings).toHaveLength(2);
    expect(limePostings.every((posting) => posting.fieldId === 'F-001')).toBe(
      true,
    );

    // Replaying the final zone commit must not double-consume or re-post.
    const replayed = applyZoneDECommit(
      afterSecondZone,
      order,
      'Z-02',
      state.clock,
      catalog.crops,
    );
    expect(limeQuantity(replayed)).toBe(99.6);
    expect(
      replayed.ledger.postings.filter((posting) =>
        posting.memo.startsWith('Apply lime'),
      ),
    ).toHaveLength(2);
  });

  test('a second order with no remaining stock is refused INSUFFICIENT_INVENTORY', () => {
    const state = limeState(0.4);
    const { state: booked, order } = bookedLimeOrder(state, {});
    const after = applyZoneDECommit(
      applyZoneDECommit(booked, order, 'Z-01', state.clock, catalog.crops),
      order,
      'Z-02',
      state.clock,
      catalog.crops,
    );
    expect(limeQuantity(after)).toBe(0);
    const second = createLimeWorkOrder(
      after,
      { fieldId: 'F-001', tonsPerAcre: 2, spreaderId: SPREADER_ID },
      context,
    );
    expect(second.code).toBe('INSUFFICIENT_INVENTORY');
  });
});

describe('F-LP-02 recommendation reaches the requested target pH', () => {
  test('recommended rate reaches targetPh for an acidic soil', () => {
    const soil = { ...createSoil('loam'), ph: 5.5 };
    const rate = limeRecommendationTonsPerAcre({ ph: 5.5, targetPh: 6.8 });
    expect(rate).toBeGreaterThan(0);
    const limed = applyLime(soil, rate);
    expect(Math.abs(limed.ph - 6.8)).toBeLessThanOrEqual(0.05);
    expect(phQualityFactor(limed.ph)).toBe(1);
  });

  test('no rate when pH is already at or above the target', () => {
    expect(limeRecommendationTonsPerAcre({ ph: 6.8, targetPh: 6.8 })).toBe(0);
    expect(limeRecommendationTonsPerAcre({ ph: 7.0, targetPh: 6.8 })).toBe(0);
  });
});

describe('F-LP-03/F-LP-06 recommend_lime discloses precision basis and bounds', () => {
  const recommend = findTool('recommend_lime');
  if (recommend === undefined) throw new Error('missing recommend_lime tool');

  test('no completed test reports field basis, precisionAdvised false and soil_test', () => {
    const state = buildStartingState(catalog);
    const result = recommend.invoke(state, { targetPh: 6.8 }, context);
    expect(result.code).toBe('OK');
    const data = result.data as Record<string, unknown>;
    expect(data['precisionAdvised']).toBe(false);
    expect(data['enablingTool']).toBe('soil_test');
    expect(data['applyEnablingTool']).toBe('apply_lime');
  });

  test('unbounded targetPh and bufferPh are refused', () => {
    const state = buildStartingState(catalog);
    expect(recommend.invoke(state, { targetPh: 14 }, context).code).toBe(
      'VALIDATION_ERROR',
    );
    expect(
      recommend.invoke(state, { targetPh: 6.8, bufferPh: -1 }, context).code,
    ).toBe('VALIDATION_ERROR');
    expect(
      recommend.invoke(state, { targetPh: 6.8, bufferPh: 6.8 }, context).code,
    ).toBe('OK');
  });

  test('apply_lime warns when no completed soil test exists', () => {
    const base = limeState(100);
    const booked = createLimeWorkOrder(
      base,
      { fieldId: 'F-001', tonsPerAcre: 2, spreaderId: SPREADER_ID },
      context,
    );
    const data = booked.data as { warnings?: string[] };
    expect(
      (data.warnings ?? []).some((warning) => warning.includes('soil test')),
    ).toBe(true);
  });
});

describe('F-LP-04 orientation reads expose 2dp pH and zone pH', () => {
  test('get_field_status does not round a 5.96 field to 6.0 and shows zone pH', () => {
    const base = buildStartingState(catalog);
    const adjusted: FarmState = {
      ...base,
      fields: base.fields.map((field) => ({
        ...field,
        soil: { ...field.soil, ph: 5.96 },
        soilTests: [
          {
            id: 'ST-LIME-1',
            sampledAt: { yearIndex: base.clock.yearIndex, day: base.clock.day },
            availableAt: {
              yearIndex: base.clock.yearIndex,
              day: base.clock.day,
            },
            turnaroundBusinessDays: 1,
            sampleDepthCm: 15,
            coresPerComposite: 15,
            costCents: 1500,
            modelVersion: 'provisional-v2',
            composites: [],
            samplingMode: 'standard',
          },
        ],
        zoneSoils: field.zoneSoils
          ? Object.fromEntries(
              Object.entries(field.zoneSoils).map(([zoneId, soil]) => [
                zoneId,
                { ...soil, ph: 5.96 },
              ]),
            )
          : field.zoneSoils,
      })),
    };
    const tool = findTool('get_field_status');
    if (tool === undefined) throw new Error('missing get_field_status');
    const result = tool.invoke(adjusted, {}, context);
    const data = result.data as {
      fields: {
        soil: { ph: number };
        zones?: {
          soil: { ph: number; organicMatterPct?: number };
          limeStatus?: string;
        }[];
      }[];
    };
    const row = data.fields[0];
    expect(row?.soil.ph).toBe(5.96);
    const zone = row?.zones?.[0];
    expect(zone?.soil.ph).toBe(5.96);
    expect(zone?.soil.organicMatterPct).toBeDefined();
    expect(zone?.limeStatus).toBe('none');
  });
});

describe('F-LP-05 field-scoped postings are tagged for ledger variance', () => {
  test('fuel/wear posting carries the order fieldId', () => {
    const base = buildStartingState(catalog);
    const order = {
      id: 'WO-LP-COST',
      operation: 'fertilize',
      fieldId: 'F-001',
      acres: 10,
      machineId: base.machinery.machines[0]?.machineId ?? null,
      status: 'complete',
      effectData: undefined,
    } as never;
    const before = base.ledger.postings.length;
    const posted = postWorkOrderCosts(base, order, 0, 1, base.clock);
    const newPostings = posted.ledger.postings.slice(before);
    expect(newPostings.length).toBe(1);
    expect(newPostings[0]?.fieldId).toBe('F-001');
  });

  test('plan ledger variance includes field-tagged postings and discloses untagged spend', () => {
    const base = buildStartingState(catalog);
    const order = {
      id: 'WO-LP-COST2',
      operation: 'fertilize',
      fieldId: 'F-001',
      acres: 10,
      machineId: base.machinery.machines[0]?.machineId ?? null,
      status: 'complete',
      effectData: undefined,
    } as never;
    const posted = postWorkOrderCosts(base, order, 0, 1, base.clock);
    const plan = {
      id: 'PLAN-LP',
      fieldId: 'F-001',
      cropId: 'corn',
      yearIndex: 0,
      plannedAcres: 40,
      targetYieldBuPerAcre: 180,
      seedCostCentsPerAcre: 3000,
      fertilizerCostCentsPerAcre: 4000,
      chemicalCostCentsPerAcre: 2000,
      expectedPriceCentsPerBu: 500,
    };
    const variance = cropPlanLedgerVariance(plan, posted);
    expect(variance.realizedCostCents).toBeGreaterThan(0);
    expect(variance.untaggedCostsCents).toBeGreaterThanOrEqual(0);
    expect(variance.scope).toContain('field-tagged');
  });
});

describe('F-LP-07 three-season staleness rule is reachable from get_soil_report', () => {
  test('three_season request discloses PAYBACK_BEYOND_HORIZON inside 365 days', () => {
    const base = buildStartingState(catalog);
    const limed: FarmState = {
      ...base,
      fields: base.fields.map((field) => ({
        ...field,
        lime: {
          status: 'incorporated' as const,
          appliedYearIndex: 0,
          appliedDay: 1,
        },
      })),
    };
    const tool = findTool('get_soil_report');
    if (tool === undefined) throw new Error('missing get_soil_report');
    const result = tool.invoke(
      limed,
      { fieldId: 'F-001', stalenessRule: 'three_season' },
      context,
    );
    expect(result.code).toBe('OK');
    const rows = result.data as {
      lime: {
        stalenessRule: string;
        paybackBeyondHorizon?: boolean;
        disclosure?: string;
      };
    }[];
    expect(rows[0]?.lime.stalenessRule).toBe('three_season');
    expect(rows[0]?.lime.paybackBeyondHorizon).toBe(true);
    expect(rows[0]?.lime.disclosure ?? '').toContain('PAYBACK_BEYOND_HORIZON');
    expect(
      tool.invoke(limed, { fieldId: 'F-001', stalenessRule: 'nope' }, context)
        .code,
    ).toBe('VALIDATION_ERROR');
  });
});

describe('F-LP-09 stale lime raises an alert and in-band advice has zero rate', () => {
  test('stale lime raises an alert naming the enabling tools', () => {
    const base = buildStartingState(catalog);
    const stale: FarmState = {
      ...base,
      clock: { ...base.clock, day: 300 },
      fields: base.fields.map((field) => ({
        ...field,
        lime: {
          status: 'incorporated' as const,
          appliedYearIndex: 0,
          appliedDay: 1,
        },
      })),
    };
    const observation = buildObservation(stale);
    const alert = observation.alerts.find(
      (candidate) => candidate.id === 'lime_stale:F-001',
    );
    expect(alert).toBeDefined();
    expect(alert?.enablingTool).toBe('get_soil_report');
    expect(alert?.requires).toBe('soil_test');
  });

  test('in-band field advice has zero rate and no expected step', () => {
    const base = buildStartingState(catalog);
    const observation = buildObservation(base);
    const advice = observation.fields[0]?.limeAdvice;
    expect(advice?.status).toBe('in-band');
    expect(advice?.tonsPerAcre).toBe(0);
    expect(advice?.recommendation).toBe('none');
  });
});

describe('F-LP-10 expectedPhDelta scales by the treated zone share', () => {
  test('a one-zone order previews the zone share step', () => {
    const base = limeState(100);
    const field = firstField(base);
    const booked = createLimeWorkOrder(
      base,
      {
        fieldId: 'F-001',
        zoneId: 'Z-01',
        tonsPerAcre: 2,
        spreaderId: SPREADER_ID,
        incorporationPlanned: true,
      },
      context,
    );
    expect(booked.code === 'OK' || booked.code === 'QUEUED').toBe(true);
    const data = booked.data as { expectedPhDelta: number; fieldAcres: number };
    expect(data.fieldAcres).toBe(0.1);
    const fullFieldDelta = applyLime(field.soil, 2).ph - field.soil.ph;
    expect(data.expectedPhDelta).toBeCloseTo(fullFieldDelta * 0.5, 2);
  });
});
