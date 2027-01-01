/** Regressions for the v6 IPM scout farmer findings (IPM-01..IPM-10). */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../src/farmbench/catalog/loader.ts';
import { fieldMoaResistanceDetail } from '../../src/farmbench/engine/agronomy.ts';
import {
  RESISTANCE_SPRAY_GATE,
  resistanceFactorAfterSpray,
} from '../../src/farmbench/engine/application-constraints.ts';
import {
  PEST_PROFILES,
  pestObservationAlerts,
  pestTreatmentDecision,
  projectResistanceTrajectory,
} from '../../src/farmbench/engine/pests.ts';
import { createCropStand } from '../../src/farmbench/engine/phenology.ts';
import { buildStartingState } from '../../src/farmbench/engine/scenario.ts';
import type { WorkOrderState } from '../../src/farmbench/engine/scheduler/work-orders.ts';
import { assertStateInvariants } from '../../src/farmbench/engine/state/invariants.ts';
import type { FarmState } from '../../src/farmbench/engine/state/types.ts';
import { setWorkerSpecialty } from '../../src/farmbench/engine/workforce.ts';
import { fieldWorkToolEntries } from '../../src/farmbench/tools/registry/field-work.ts';
import { pestEpidemiologyAdvice } from '../../src/farmbench/tools/registry/field-work-advisory.ts';
import {
  MIN_RETREATMENT_DAYS,
  sprayResistanceDecision,
  sprayThresholdBlock,
} from '../../src/farmbench/tools/registry/field-work-resistance.ts';
import { infoEconomyToolEntries } from '../../src/farmbench/tools/registry/info-economy.ts';
import { activateOperationWorkOrder } from '../../src/farmbench/tools/registry-work-order-activation.ts';
import {
  createOperationWorkOrder,
  createSprayWorkOrder,
} from '../../src/farmbench/tools/registry-work-orders.ts';

const catalog = await loadCatalogBundle();
const SEED = 'ipm-scout-farmer-v6';
const FIELD = 'F-001';

function stand(stage = 'vegetative', gddAccrued = 200, infectionPressure = 0) {
  return {
    ...createCropStand({
      cropId: 'corn',
      baseTempC: 10,
      gddTarget: 1425,
      plantingDay: 60,
      plantingYear: 0,
      populationFactor: 1,
      seedQuality: 1,
      soilClassMultiplier: 1,
      plantingFitness: 1,
      yieldPotentialPerAcre: 200,
      yieldUnit: 'bu',
      valuation: {
        kind: 'annual',
        referencePriceCentsPerUnit: 460,
        harvestCostCentsPerUnit: 92,
        expectedCutsPerYear: 1,
        standLifeYears: 1,
        establishmentCostCentsPerAcre: 0,
      },
    }),
    stage,
    gddAccrued,
    ...(infectionPressure > 0 ? { infectionPressure } : {}),
  };
}

function plantedState(
  stage = 'vegetative',
  gddAccrued = 200,
  infectionPressure = 0,
): FarmState {
  const base = buildStartingState(catalog);
  return {
    ...base,
    fields: base.fields.map((field) =>
      field.id === FIELD
        ? {
            ...field,
            cropStand: stand(stage, gddAccrued, infectionPressure),
          }
        : field,
    ),
  };
}

function findFieldWorkTool(name: string) {
  const entry = fieldWorkToolEntries.find(
    (candidate) => candidate.tool.name === name,
  );
  if (entry === undefined) throw new Error(`missing tool ${name}`);
  return entry.tool;
}

function findInfoTool(name: string) {
  const entry = infoEconomyToolEntries.find(
    (candidate) => candidate.tool.name === name,
  );
  if (entry === undefined) throw new Error(`missing tool ${name}`);
  return entry.tool;
}

function freshScout(
  state: FarmState,
  overrides: Partial<{
    id: string;
    yearIndex: number;
    day: number;
    focus: 'pest' | 'weed';
    zoneId: string;
    pressure: number;
    treatment: {
      treat: boolean;
      economicThreshold: number;
      currentPressure: number;
      profileId: string;
    } | null;
  }> = {},
) {
  return {
    id: overrides.id ?? 'SCOUT-IPM',
    yearIndex: overrides.yearIndex ?? state.clock.yearIndex,
    day: overrides.day ?? state.clock.day,
    focus: overrides.focus ?? ('weed' as const),
    ...(overrides.zoneId === undefined ? {} : { zoneId: overrides.zoneId }),
    pressure: overrides.pressure ?? 0.9,
    uncertainty: 0.08,
    source: 'walk' as const,
    treatment:
      overrides.treatment === undefined
        ? {
            treat: true,
            economicThreshold: 0.1,
            currentPressure: 0.9,
            profileId: 'waterhemp',
          }
        : overrides.treatment,
  };
}

function completedSpray(
  _state: FarmState,
  productId: string,
  index: number,
  tick = 36,
): WorkOrderState {
  return {
    id: `WO-IPM-${index}`,
    operation: 'spray',
    fieldId: FIELD,
    acres: 10,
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
    lastProgressTick: tick,
    pausedReason: null,
    pausedDay: null,
    pausedYearIndex: null,
    effectData: {
      kind: 'spray_field',
      productId,
      rateLPerAcre: 1,
    },
  } as WorkOrderState;
}

function qualifiedSprayState(state: FarmState): FarmState {
  const worker = {
    id: 'W-S',
    role: 'operator' as const,
    skill: 1,
    hourlyWageCents: 2000,
    shiftHours: 8,
    fatigue: 0,
    payAccruedCents: 0,
    employed: true,
    certifications: ['sprayer_applicator', 'wps_handler'] as const,
  };
  const withWorker: FarmState = {
    ...state,
    finance: { ...state.finance, cashCents: 10_000_000 },
    labour: { workers: [worker as never], wagesPayableCents: 0 },
    extendedSystems: {
      ...state.extendedSystems,
      labourCompliance: {
        filings: state.extendedSystems?.labourCompliance?.filings ?? [],
        ppe: [
          ...(state.extendedSystems?.labourCompliance?.ppe ?? []),
          { ppeId: 'applicator_respirator', quantity: 1 },
        ],
      },
    },
  };
  const specialized = setWorkerSpecialty(withWorker, 'W-S', 'spray_hand');
  if (!specialized.ok) throw new Error('could not set spray specialty');
  return specialized.state;
}

describe('IPM-01 activation re-checks the threshold', () => {
  test('a queued spray with a below-threshold fresh scout refuses activation', () => {
    const state = plantedState();
    const scouted: FarmState = {
      ...state,
      fields: state.fields.map((field) =>
        field.id === FIELD
          ? {
              ...field,
              scoutingHistory: [
                freshScout(state, {
                  treatment: {
                    treat: false,
                    economicThreshold: 0.1,
                    currentPressure: 0.05,
                    profileId: 'waterhemp',
                  },
                }),
              ],
            }
          : field,
      ),
    };
    const withWorker = qualifiedSprayState(scouted);
    const created = createOperationWorkOrder(
      withWorker,
      'spray',
      { fieldId: FIELD, acres: 10 },
      {
        kind: 'spray_field',
        productId: 'herbicide-broadleaf',
        rateLPerAcre: 1,
      },
    );
    const order = created.state.workOrders.at(-1);
    if (order === undefined) throw new Error('no order');
    const queued: FarmState = {
      ...created.state,
      workOrders: created.state.workOrders.map((candidate) =>
        candidate.id === order.id
          ? { ...candidate, status: 'queued' as const }
          : candidate,
      ),
    };
    const result = activateOperationWorkOrder(queued, {
      id: order.id,
      machineId: 'sprayer_pull_60ft',
      operatorId: 'W-owner',
    });
    expect(result.code).toBe('BELOW_ACTION_THRESHOLD');
  });

  test('a fresh above-threshold scout still clears the activation gate', () => {
    const state = plantedState();
    const scouted: FarmState = {
      ...state,
      fields: state.fields.map((field) =>
        field.id === FIELD
          ? { ...field, scoutingHistory: [freshScout(state)] }
          : field,
      ),
    };
    const withWorker = qualifiedSprayState(scouted);
    const created = createOperationWorkOrder(
      withWorker,
      'spray',
      { fieldId: FIELD, acres: 10 },
      {
        kind: 'spray_field',
        productId: 'herbicide-broadleaf',
        rateLPerAcre: 1,
      },
    );
    const order = created.state.workOrders.at(-1);
    if (order === undefined) throw new Error('no order');
    const queued: FarmState = {
      ...created.state,
      workOrders: created.state.workOrders.map((candidate) =>
        candidate.id === order.id
          ? { ...candidate, status: 'queued' as const }
          : candidate,
      ),
    };
    const result = activateOperationWorkOrder(queued, {
      id: order.id,
      machineId: 'sprayer_pull_60ft',
      operatorId: 'W-owner',
    });
    expect(result.code).not.toBe('BELOW_ACTION_THRESHOLD');
    expect(result.code).not.toBe('RESISTANCE_LIMIT');
    expect(result.code).not.toBe('ENABLING_TOOL_REQUIRED');
  });
});

describe('IPM-02 zone-scoped scouting cannot act as a field record', () => {
  test('zone-only evidence refuses a whole-field spray but admits the zone', () => {
    const state = plantedState();
    const zoned: FarmState = {
      ...state,
      fields: state.fields.map((field) =>
        field.id === FIELD
          ? {
              ...field,
              scoutingHistory: [freshScout(state, { zoneId: 'Z-1' })],
            }
          : field,
      ),
    };
    expect(sprayThresholdBlock(zoned, FIELD, 'herbicide-broadleaf')?.code).toBe(
      'ENABLING_TOOL_REQUIRED',
    );
    expect(
      sprayThresholdBlock(zoned, FIELD, 'herbicide-broadleaf', ['Z-1']),
    ).toBeNull();
  });
});

describe('IPM-03/09 scouting ids are shared and unique', () => {
  test('walk then paid visit produce distinct ids across both stores', () => {
    const state = plantedState();
    const walk = findFieldWorkTool('scout_field').invoke(
      state,
      { fieldId: FIELD },
      { catalog, seed: SEED },
    );
    expect(walk.code).toBe('OK');
    const visit = findInfoTool('scout_field_visit').invoke(
      walk.state,
      { fieldId: FIELD, focus: 'pest' },
      { catalog, seed: SEED },
    );
    expect(visit.code).toBe('OK');
    const fieldHistory = visit.state.fields.find(
      (field) => field.id === FIELD,
    )?.scoutingHistory;
    const walkId = fieldHistory?.at(-1)?.id;
    const visitId = fieldHistory?.[0]?.id;
    expect(walkId).toContain('-W');
    expect(visitId).toContain('-V');
    expect(visitId).not.toBe(walkId);
    const infoHistory =
      visit.state.extendedSystems?.infoNetwork?.scoutingHistory;
    const infoId = infoHistory?.find((entry) => entry.fieldId === FIELD)
      ?.records[0]?.id;
    expect(infoId).toBe(visitId);
  });

  test('the invariant rejects duplicate info scouting ids', () => {
    const state = plantedState();
    const record = {
      id: 'SCOUT-DUP',
      fieldId: FIELD,
      focus: 'pest' as const,
      observedAt: { yearIndex: 0, day: 1 },
      costCents: 100,
      ownerHours: 1,
      noiseMultiplier: 1,
      observation: {
        values: {},
        precision: 1,
        errorBand: {},
      },
    } as never;
    const corrupted: FarmState = {
      ...state,
      extendedSystems: {
        ...state.extendedSystems,
        infoNetwork: {
          ...(state.extendedSystems?.infoNetwork ?? {}),
          scoutingHistory: [{ fieldId: FIELD, records: [record, record] }],
        } as never,
      },
    };
    expect(() => assertStateInvariants(corrupted)).toThrow(/scoutingHistory/);
  });
});

describe('IPM-04 per-mode resistance gate', () => {
  test('a saturated mode refuses itself but not a rotated mode', () => {
    const state = plantedState();
    const orders = Array.from({ length: 10 }, (_, index) =>
      completedSpray(state, 'herbicide-broadleaf', index),
    );
    const saturated: FarmState = {
      ...state,
      workOrders: orders,
      fields: state.fields.map((field) =>
        field.id === FIELD
          ? { ...field, scoutingHistory: [freshScout(state)] }
          : field,
      ),
    };
    expect(sprayResistanceDecision(saturated, FIELD, 'broadleaf').blocked).toBe(
      true,
    );
    expect(fieldMoaResistanceDetail(orders, FIELD).peak).toBeGreaterThanOrEqual(
      RESISTANCE_SPRAY_GATE,
    );
    expect(
      sprayThresholdBlock(saturated, FIELD, 'herbicide-broadleaf')?.code,
    ).toBe('RESISTANCE_LIMIT');
    expect(sprayResistanceDecision(saturated, FIELD, 'grass').blocked).toBe(
      false,
    );
    expect(sprayThresholdBlock(saturated, FIELD, 'herbicide-grass')).toBeNull();
  });
});

describe('IPM-05 resistance projection resets streak per season', () => {
  test('the projection matches a season-reset reconstruction', () => {
    const one = resistanceFactorAfterSpray(0, {
      underDosed: false,
      sameModeStreak: 1,
      tankMixConflict: false,
    });
    const two = resistanceFactorAfterSpray(one, {
      underDosed: false,
      sameModeStreak: 2,
      tankMixConflict: false,
    });
    expect(
      projectResistanceTrajectory({
        initial: 0,
        seasons: 3,
        sameModeUsesPerSeason: 2,
      }),
    ).toEqual([two, 0.2, 0.3]);
    expect(
      projectResistanceTrajectory({
        initial: 0,
        seasons: 3,
        sameModeUsesPerSeason: 0,
      }),
    ).toEqual([0, 0, 0]);
  });
});

describe('IPM-06 alerts use guild pressure and stage susceptibility', () => {
  test('a weed read alerts the weed profile, not the insect profile', () => {
    const state = plantedState('vegetative');
    const withHistory: FarmState = {
      ...state,
      fields: state.fields.map((field) =>
        field.id === FIELD
          ? {
              ...field,
              scoutingHistory: [freshScout(state, { treatment: null })],
            }
          : field,
      ),
    };
    const alerts = pestObservationAlerts(withHistory, catalog);
    const ids = alerts.map((alert) => alert.id);
    expect(ids.some((id) => id.includes('waterhemp'))).toBe(true);
    expect(ids.some((id) => id.includes('corn_rootworm'))).toBe(false);
  });

  test('a non-susceptible stage suppresses the alert', () => {
    const state = plantedState('grain_fill');
    const withHistory: FarmState = {
      ...state,
      fields: state.fields.map((field) =>
        field.id === FIELD
          ? {
              ...field,
              scoutingHistory: [freshScout(state, { treatment: null })],
            }
          : field,
      ),
    };
    expect(pestObservationAlerts(withHistory, catalog)).toEqual([]);
  });
});

describe('IPM-07 recent control suppresses treatment', () => {
  test('recentControlActive forces treat=false and the gate refuses a same-day pass', () => {
    const profile = PEST_PROFILES['waterhemp'];
    if (profile === undefined) throw new Error('missing waterhemp');
    const decision = pestTreatmentDecision({
      profile,
      pressure: 0.9,
      cropValueCentsPerAcre: 100_000,
      recentControlActive: true,
    });
    expect(decision.treat).toBe(false);
    const state = plantedState();
    const withRecent: FarmState = {
      ...state,
      workOrders: [completedSpray(state, 'herbicide-broadleaf', 0, 0)],
      fields: state.fields.map((field) =>
        field.id === FIELD
          ? { ...field, scoutingHistory: [freshScout(state)] }
          : field,
      ),
    };
    expect(
      sprayThresholdBlock(withRecent, FIELD, 'herbicide-broadleaf')?.code,
    ).toBe('BELOW_ACTION_THRESHOLD');
    const later: FarmState = {
      ...withRecent,
      clock: {
        ...withRecent.clock,
        day: 1 + MIN_RETREATMENT_DAYS,
        ticks: (1 + MIN_RETREATMENT_DAYS) * 4,
      },
      fields: withRecent.fields.map((field) =>
        field.id === FIELD
          ? {
              ...field,
              scoutingHistory: [
                freshScout(withRecent, {
                  day: 1 + MIN_RETREATMENT_DAYS,
                }),
              ],
            }
          : field,
      ),
    };
    expect(sprayThresholdBlock(later, FIELD, 'herbicide-broadleaf')).toBeNull();
  });

  test('epidemiology advice turns treat off inside the interval', () => {
    const profile = PEST_PROFILES['waterhemp'];
    if (profile === undefined) throw new Error('missing waterhemp');
    const state = plantedState('vegetative', 1000);
    const result = pestEpidemiologyAdvice({
      profile,
      fieldId: FIELD,
      cropId: 'corn',
      stand: {
        stage: 'vegetative',
        gddAccrued: 1000,
      },
      weather: {
        day: 1,
        tMinC: 10,
        tMaxC: 25,
        precipMm: 0,
        windMs: 2,
        windDirectionDeg: 0,
        et0Mm: 1,
        solarMj: 1,
        relativeHumidityPct: 50,
      } as never,
      quality: 0.9,
      seed: SEED,
      state,
      recentControlActive: true,
    });
    expect(result.treatment.treat).toBe(false);
  });
});

describe('IPM-08 paid visit agrees with the walk', () => {
  test('same field/day yields the same profileId and treat', () => {
    const state = plantedState('vegetative', 1000, 0.8);
    const walk = findFieldWorkTool('scout_field').invoke(
      state,
      { fieldId: FIELD },
      { catalog, seed: SEED },
    );
    const visit = findInfoTool('scout_field_visit').invoke(
      state,
      { fieldId: FIELD, focus: 'pest' },
      { catalog, seed: SEED },
    );
    expect(walk.code).toBe('OK');
    expect(visit.code).toBe('OK');
    const walkData = walk.data as Record<string, unknown>;
    const walkEpidemiology = walkData['epidemiology'] as
      | { treatment?: { treat?: boolean }; profileId?: string }
      | undefined;
    const visitObservation = visit.state.fields.find(
      (field) => field.id === FIELD,
    )?.scoutingHistory?.[0];
    expect(visitObservation?.treatment?.profileId).toBe(
      walkEpidemiology?.profileId,
    );
    expect(visitObservation?.treatment?.treat).toBe(
      walkEpidemiology?.treatment?.treat,
    );
  });
});

describe('IPM-10 booking defers RUP check when no operator is bound', () => {
  function rupState(): FarmState {
    const state = plantedState();
    const inventory = [
      ...state.inventory,
      {
        id: 'L-IPM-RUP',
        productId: 'insecticide-generic',
        quantity: 10_000,
        unit: 'L',
        valueCents: 1_000_000,
      },
    ];
    return {
      ...state,
      inventory,
      fields: state.fields.map((field) =>
        field.id === FIELD
          ? {
              ...field,
              scoutingHistory: [
                freshScout(state, {
                  treatment: {
                    treat: true,
                    economicThreshold: 0.05,
                    currentPressure: 0.9,
                    profileId: 'corn_rootworm',
                  },
                }),
              ],
            }
          : field,
      ),
    };
  }

  test('an unbound operator produces no spurious spray_rup violation', () => {
    const state = rupState();
    const booked = createSprayWorkOrder(
      state,
      { fieldId: FIELD, productId: 'insecticide-generic', rateLPerAcre: 0.5 },
      { catalog, seed: SEED },
    );
    expect(['OK', 'QUEUED']).toContain(booked.code);
    expect(
      booked.state.extendedSystems?.compliance?.violations?.some(
        (violation) => violation.kind === 'spray_rup',
      ),
    ).not.toBe(true);
  });

  test('an explicitly uncertified operator still records the violation', () => {
    const state = rupState();
    const booked = createSprayWorkOrder(
      state,
      {
        fieldId: FIELD,
        productId: 'insecticide-generic',
        rateLPerAcre: 0.5,
        operatorId: 'W-UNKNOWN',
        machine_id: 'sprayer_pull_60ft',
      },
      { catalog, seed: SEED },
    );
    expect(
      booked.state.extendedSystems?.compliance?.violations?.some(
        (violation) => violation.kind === 'spray_rup',
      ),
    ).toBe(true);
  });
});
