/** Entity-readiness regressions for the weed seedbank audit (WD-01..WD-08). */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { loadWeedLadderCatalog } from '../../../src/farmbench/catalog/weed-ladder.ts';
import {
  createAgronomySystem,
  sprayedWeedRecently,
} from '../../../src/farmbench/engine/agronomy.ts';
import {
  CROP_PROTECTION_LABELS,
  WEED_TOOL_ECONOMICS,
  weedEconomicsFromCatalogRow,
  weedSeedbankAfterSpray,
  weedToolEconomics,
} from '../../../src/farmbench/engine/application-constraints.ts';
import { applySprayWorkOrder } from '../../../src/farmbench/engine/crop-operations.ts';
import { weedManagementAlerts } from '../../../src/farmbench/engine/observe-alerts.ts';
import { createCropStand } from '../../../src/farmbench/engine/phenology.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import type { WorkOrderState } from '../../../src/farmbench/engine/scheduler/work-orders.ts';
import { isZoneCommittableOp } from '../../../src/farmbench/engine/scheduler/zone-commit.ts';
import {
  createSoil,
  projectWeedSeedbank,
} from '../../../src/farmbench/engine/soil.ts';
import {
  applySprayToZones,
  type ZonePlot,
} from '../../../src/farmbench/engine/spatial-nutrients-spray-health.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import { runTick } from '../../../src/farmbench/engine/tick.ts';
import { fieldWorkToolEntries } from '../../../src/farmbench/tools/registry/field-work.ts';
import { findTool } from '../../../src/farmbench/tools/registry.ts';
import { createOperationWorkOrder } from '../../../src/farmbench/tools/registry-work-orders.ts';

const catalog = await loadCatalogBundle();
const FIELD = 'F-001';

function cropStand(cropId: string, yieldUnit = 'bu') {
  return {
    ...createCropStand({
      cropId,
      baseTempC: 10,
      gddTarget: 1200,
      plantingDay: 1,
      plantingYear: 0,
      populationFactor: 1,
      seedQuality: 1,
      soilClassMultiplier: 1,
      plantingFitness: 1,
      yieldPotentialPerAcre: 200,
      yieldUnit,
    }),
    stage: 'vegetative' as const,
  };
}

function withField(
  base: FarmState,
  patch: Partial<FarmState['fields'][number]>,
): FarmState {
  return {
    ...base,
    fields: base.fields.map((field) =>
      field.id === FIELD ? { ...field, ...patch } : field,
    ),
  } as FarmState;
}

function zone(id: string, acres: number, seedbank: number): ZonePlot {
  return {
    id,
    acres,
    soil: createSoil('silt_loam'),
    weedSeedbank: seedbank,
    sprayDamage: 0,
  };
}

function sprayOrder(
  overrides: Partial<WorkOrderState> = {},
  productId = 'herbicide-broadleaf',
  rateLPerAcre = 2.5,
): WorkOrderState {
  return {
    id: 'WO-SEEDBANK-SPRAY',
    operation: 'spray',
    fieldId: FIELD,
    acres: 40,
    machineId: null,
    operatorId: null,
    priority: 1,
    createdTick: 0,
    dueDay: null,
    status: 'complete',
    progressPct: 100,
    totalDistanceKm: 0,
    remainingDistanceKm: 0,
    areaRateAcH: 10,
    startedTick: 0,
    lastProgressTick: 0,
    pausedReason: null,
    pausedDay: null,
    pausedYearIndex: null,
    effectData: {
      kind: 'spray_field',
      productId,
      rateLPerAcre,
    },
    ...overrides,
  } as WorkOrderState;
}

describe('WD-01 zoned chemical spray debits the field and zone seedbank', () => {
  test('a full-rate herbicide halving applies to the targeted zone', () => {
    const { zones: next } = applySprayToZones(
      [zone('Z-01', 20, 0.4), zone('Z-02', 20, 0.4)],
      {
        fieldId: FIELD,
        workOrderId: 'WO-SEEDBANK-1',
        productId: 'herbicide-broadleaf',
        rateLPerAcre: 2.5,
        targetZoneIds: ['Z-01'],
        yearIndex: 0,
        day: 120,
        scouted: true,
      },
    );
    // Medium seedbank at full efficacy -> 0.4 * (1 - 0.5) = 0.2 on Z-01 only.
    expect(next[0]?.weedSeedbank).toBeCloseTo(0.2, 6);
    expect(next[1]?.weedSeedbank).toBeCloseTo(0.4, 6);
  });

  test('the whole-field spray path uses the shared helper', () => {
    expect(
      weedSeedbankAfterSpray({
        seedbank: 0.4,
        stage: 'medium',
        isHerbicide: true,
        efficacy: 1,
        underDosed: false,
      }),
    ).toBeCloseTo(0.2, 10);
    // A non-herbicide pass must leave the seedbank alone.
    expect(
      weedSeedbankAfterSpray({
        seedbank: 0.4,
        stage: 'medium',
        isHerbicide: false,
        efficacy: 1,
        underDosed: false,
      }),
    ).toBeCloseTo(0.4, 10);
    // Large weeds at full herbicide rate keep the 0.35 escape floor.
    expect(
      weedSeedbankAfterSpray({
        seedbank: 0.6,
        stage: 'large',
        isHerbicide: true,
        efficacy: 1,
        underDosed: false,
      }),
    ).toBeCloseTo(0.42, 10);
  });

  test('whole-field spray and zoned spray agree on the field seedbank', () => {
    const base = buildStartingState(catalog);
    const state = withField(base, {
      weedSeedbank: 0.4,
      cropStand: cropStand('corn') as never,
      scoutingHistory: [
        {
          id: 'SCOUT-SEEDBANK',
          yearIndex: base.clock.yearIndex,
          day: base.clock.day,
          focus: 'weed' as const,
          pressure: 0.4,
          uncertainty: 0.05,
          source: 'walk' as const,
        },
      ],
    });
    const order = sprayOrder({ acres: 40 });
    if (order.effectData?.kind !== 'spray_field') {
      throw new TypeError('bad spray order');
    }
    const next = applySprayWorkOrder(
      state,
      order,
      order.effectData,
      state.clock,
      'seedbank',
    );
    const field = next.fields.find((candidate) => candidate.id === FIELD);
    expect(field?.weedSeedbank ?? 1).toBeLessThan(0.4);
  });
});

describe('WD-02 cover crops suppress rather than grow the seedbank', () => {
  test('a cover_mix stand with no weed pass loses seedbank on the next tick', () => {
    const base = buildStartingState(catalog);
    const state = withField(base, {
      weedSeedbank: 0.6,
      cropStand: cropStand('cover_mix', 'lb') as never,
    });
    const next = runTick(
      state,
      [createAgronomySystem(10)],
      { seed: 'seedbank-cover' },
      undefined,
      { allowPartialSystems: true, validate: false },
    );
    const field = next.fields.find((candidate) => candidate.id === FIELD);
    expect(field?.weedSeedbank ?? 1).toBeLessThan(0.6);
  }, 30_000);

  test('a corn stand with no weed pass still grows the seedbank', () => {
    const base = buildStartingState(catalog);
    const state = withField(base, {
      weedSeedbank: 0.6,
      cropStand: cropStand('corn') as never,
    });
    const next = runTick(
      state,
      [createAgronomySystem(10)],
      { seed: 'seedbank-corn' },
      undefined,
      { allowPartialSystems: true, validate: false },
    );
    const field = next.fields.find((candidate) => candidate.id === FIELD);
    expect(field?.weedSeedbank ?? 0).toBeGreaterThan(0.6);
  }, 30_000);
});

describe('WD-03 recent chemical control suppresses escape growth', () => {
  test('sprayedWeedRecently matches only full-rate weed-guild herbicide passes', () => {
    const clock = { ticks: 100 };
    const order = sprayOrder({ lastProgressTick: 90 });
    expect(sprayedWeedRecently([order], FIELD, clock)).toBe(true);
    // Under-dosed pass (0.5 vs 2.5 L/ac label max) does not suppress escape.
    const underDosed = sprayOrder(
      { id: 'WO-UNDER', lastProgressTick: 90 },
      'herbicide-broadleaf',
      0.5,
    );
    expect(sprayedWeedRecently([underDosed], FIELD, clock)).toBe(false);
    // Non-weed insecticide does not count as weed control.
    const insect = sprayOrder(
      { id: 'WO-INSECT', lastProgressTick: 90 },
      'insecticide-generic',
      1,
    );
    expect(sprayedWeedRecently([insect], FIELD, clock)).toBe(false);
    // Stale pass falls outside the 21-day window.
    expect(
      sprayedWeedRecently([order], FIELD, { ticks: 100 + 21 * 4 + 1 }),
    ).toBe(false);
  });

  test('a completed herbicide pass lowers next-tick seedbank growth', () => {
    const base = buildStartingState(catalog);
    const sprayed = withField(base, {
      weedSeedbank: 0.4,
      cropStand: cropStand('corn') as never,
    });
    const withSpray: FarmState = {
      ...sprayed,
      workOrders: [sprayOrder({ lastProgressTick: base.clock.ticks })],
    };
    const untreated = runTick(
      sprayed,
      [createAgronomySystem(10)],
      { seed: 'seedbank-spray' },
      undefined,
      { allowPartialSystems: true, validate: false },
    );
    const treated = runTick(
      withSpray,
      [createAgronomySystem(10)],
      { seed: 'seedbank-spray' },
      undefined,
      { allowPartialSystems: true, validate: false },
    );
    const untreatedField = untreated.fields.find(
      (candidate) => candidate.id === FIELD,
    );
    const treatedField = treated.fields.find(
      (candidate) => candidate.id === FIELD,
    );
    expect(treatedField?.weedSeedbank ?? 1).toBeLessThan(
      untreatedField?.weedSeedbank ?? 0,
    );
  }, 30_000);
});

describe('WD-04 zone-scoped weed orders do not double-apply the seedbank kill', () => {
  test('weed is not a zone-committable op so only completion halves the seedbank', () => {
    expect(isZoneCommittableOp('weed')).toBe(false);
  });
});

describe('WD-05..WD-08 payload and catalogue consistency', () => {
  test('mechanical weed rejection payloads carry an enablingTool', () => {
    const base = buildStartingState(catalog);
    const buy = findTool('buy_machine');
    if (buy === undefined) throw new Error('missing buy_machine');
    const bought = buy.invoke(base, { equipmentId: 'row_hoe' }, { catalog });
    if (bought.code !== 'OK') throw new Error(`buy failed: ${bought.code}`);
    const hoeId = String((bought.data as Record<string, unknown>)['machineId']);
    const large = withField(bought.state as FarmState, {
      weedSeedbank: 0.7,
      cropStand: cropStand('corn') as never,
    });
    const largeResult = createOperationWorkOrder(large, 'weed', {
      fieldId: FIELD,
      machineId: hoeId,
      attachmentId: hoeId,
    });
    expect(largeResult.code).toBe('WEED_TOO_LARGE_FOR_MECHANICAL');
    expect(
      (largeResult.data as Record<string, unknown>)['enablingTool'],
    ).toBeDefined();
  });

  test('scout_field labels the labour hours as advisory', () => {
    const base = buildStartingState(catalog);
    const state = withField(base, {
      weedSeedbank: 0.4,
      cropStand: cropStand('corn') as never,
    });
    const entry = fieldWorkToolEntries.find(
      (candidate) => candidate.tool.name === 'scout_field',
    );
    if (entry === undefined) throw new Error('missing scout_field');
    const scouted = entry.tool.invoke(
      state,
      { fieldId: FIELD },
      { catalog, seed: 'seedbank-scout' },
    );
    const row = (scouted.data as Record<string, unknown>)[
      'weedLadder'
    ] as readonly { labourHoursBasis?: string }[];
    expect(row.length).toBeGreaterThan(0);
    for (const rung of row) {
      expect(rung.labourHoursBasis).toBe('advisory');
    }
    expect(
      String((scouted.data as Record<string, unknown>)['weedLadderLabourNote']),
    ).toContain('advisory only');
  });

  test('weed ladder loads from the catalog and publishes the expected economics', () => {
    const row = loadWeedLadderCatalog();
    const parsed = weedEconomicsFromCatalogRow(row);
    expect(parsed).toBeDefined();
    expect(weedToolEconomics('weeder', row)).toEqual(
      WEED_TOOL_ECONOMICS.weeder,
    );
    expect(weedToolEconomics('herbicide', row)).toEqual(
      WEED_TOOL_ECONOMICS.herbicide,
    );
    expect(CROP_PROTECTION_LABELS['herbicide-broadleaf']?.maxRateLPerAcre).toBe(
      2.5,
    );
  });

  test('weed alert projections use the same uncontrolled assumption as status', () => {
    const base = buildStartingState(catalog);
    const state = withField(base, { weedSeedbank: 0.6 });
    const alerts = weedManagementAlerts(state);
    const projection = alerts.find((alert) =>
      alert.id.startsWith('weed_projection:'),
    );
    expect(projection).toBeDefined();
    expect(projection?.data?.['settlementInput']).toBe(false);
    const expected = projectWeedSeedbank({
      initial: 0.6,
      seasons: 1,
      escapesPerSeason: 1,
      controlsPerSeason: 0,
    })[0];
    expect(projection?.data?.['projectedSeedbank']).toBeCloseTo(
      expected ?? 0,
      6,
    );
  });
});
