/** Regression coverage for the frost-and-winterisation entity-readiness findings (FW05-01..FW05-06). */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import {
  loadWaterCatalog,
  selectWaterSource,
  waterSourceDroughtAvailability,
} from '../../../src/farmbench/catalog/water.ts';
import { buildObservation } from '../../../src/farmbench/engine/observe.ts';
import { fieldDecisionProjection } from '../../../src/farmbench/engine/observe-alerts.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import { waterOpsAlerts } from '../../../src/farmbench/engine/water-operations.ts';
import {
  BURST_REPAIR_WINDOW_DAYS,
  checkIrrigationFeasibility,
  normalisedWaterForYear,
} from '../../../src/farmbench/engine/water-rights.ts';
import { findTool } from '../../../src/farmbench/tools/registry.ts';
import type { ToolInvocationResult } from '../../../src/farmbench/tools/registry-types.ts';

const catalog = await loadCatalogBundle();
const SEED = 'frost-winterisation-regression';
const FIELD_ID = 'F-001';

function base(): FarmState {
  return buildStartingState(catalog);
}

function fieldOf(state: FarmState) {
  const field = state.fields.find((candidate) => candidate.id === FIELD_ID);
  if (field === undefined) throw new Error('missing field');
  return field;
}

function invoke(
  name: string,
  state: FarmState,
  args: Record<string, unknown>,
): ToolInvocationResult {
  const tool = findTool(name);
  if (tool === undefined) throw new Error(`missing tool ${name}`);
  return tool.invoke(state, args, { seed: SEED, catalog });
}

function yearClock(yearIndex: number, day: number) {
  return {
    yearIndex,
    day,
    phase: 'morning' as const,
    ticks: yearIndex * 365 * 4 + (day - 1) * 4,
  };
}

describe('FW05-01 year-boundary read normalisation', () => {
  test('a right used last season reports the fresh allocation before any new irrigation', () => {
    const state = base();
    const field = fieldOf(state);
    const rolled: FarmState = {
      ...state,
      clock: yearClock(2, 1),
      water: {
        rights: [
          {
            id: `WR-${FIELD_ID}`,
            sourceType: 'well',
            acres: field.acres,
            annualLimitMl: 25,
            usedMl: 20,
            priorityYear: 1,
            expiresYearIndex: 3,
          },
        ],
        wells: [
          {
            id: `WELL-${FIELD_ID}`,
            waterRightId: `WR-${FIELD_ID}`,
            capacityLpm: 500,
            pumpEfficiency: 0.65,
            energyKwhPerMl: 1.8,
            condition: 100,
          },
        ],
        irrigationEvents: [],
        lastIrrigationYearIndex: 1,
        lastIrrigationDay: 200,
      },
    };
    const status = invoke('get_water_status', rolled, {});
    const data = status.data as {
      rights?: readonly { remainingLitres: number }[];
      water?: { rights?: readonly { usedMl: number }[] };
    };
    expect(data.rights?.[0]?.remainingLitres).toBe(25_000_000);
    expect(data.water?.rights?.[0]?.usedMl).toBe(0);

    const fieldStatus = invoke('get_field_status', rolled, {
      fieldId: FIELD_ID,
    });
    const rows = (
      fieldStatus.data as { fields?: readonly Record<string, unknown>[] }
    ).fields;
    const budget = rows?.[0]?.['fieldWaterBudget'] as
      | { remainingMl?: number; usedMl?: number }
      | undefined;
    expect(budget?.remainingMl).toBe(25);
    expect(budget?.usedMl).toBe(0);

    // Read paths never write state: the persisted right keeps last season's use.
    expect(rolled.water?.rights?.[0]?.usedMl).toBe(20);
  });

  test('same-year use is unchanged and the pure helper only rolls a previous year', () => {
    const state = base();
    const sameYear: FarmState = {
      ...state,
      clock: yearClock(2, 5),
      water: {
        rights: [
          {
            id: `WR-${FIELD_ID}`,
            sourceType: 'well',
            acres: fieldOf(state).acres,
            annualLimitMl: 25,
            usedMl: 20,
          },
        ],
        wells: [],
        irrigationEvents: [],
        lastIrrigationYearIndex: 2,
        lastIrrigationDay: 4,
      },
    };
    const view = invoke('get_water_status', sameYear, {});
    const data = view.data as {
      rights?: readonly { remainingLitres: number }[];
    };
    expect(data.rights?.[0]?.remainingLitres).toBe(5_000_000);

    // The un-stamped mid-first-season fixture keeps its use.
    const sameYearRight = sameYear.water?.rights?.[0];
    if (sameYearRight === undefined) throw new Error('missing right');
    const unstamped = normalisedWaterForYear(
      {
        rights: [{ ...sameYearRight, usedMl: 5 }],
        wells: [],
        irrigationEvents: [],
      },
      2,
      5,
    );
    expect(unstamped.rights?.[0]?.usedMl).toBe(5);
    const rolled = normalisedWaterForYear(state.water, 1, 1);
    expect(rolled.rights ?? []).toHaveLength(0);
  });
});

describe('FW05-02 burst-pipe alert in the shared alert feed', () => {
  test('a live burst emits a high alert naming repair_burst_pipe and clears after repair', () => {
    const state = base();
    const burstUntilDay = 290 + BURST_REPAIR_WINDOW_DAYS;
    const burstState: FarmState = {
      ...state,
      clock: yearClock(0, 290),
      fields: state.fields.map((field) =>
        field.id === FIELD_ID
          ? {
              ...field,
              burstUntilDay,
              burstCostPosted: true,
            }
          : field,
      ),
    };
    const alert = waterOpsAlerts(burstState).find(
      (entry) => entry.id === `waterops:burst:${FIELD_ID}`,
    );
    expect(alert?.severity).toBe('high');
    expect(alert?.enablingTool).toBe('repair_burst_pipe');
    expect(alert?.deadlineDay).toBe(burstUntilDay);

    const observationAlerts = buildObservation(burstState, {
      seed: SEED,
    }).alerts as readonly {
      readonly id: string;
      readonly enablingTool?: string;
    }[];
    expect(
      observationAlerts.some(
        (entry) => entry.id === `waterops:burst:${FIELD_ID}`,
      ),
    ).toBe(true);

    const repaired = invoke('repair_burst_pipe', burstState, {
      fieldId: FIELD_ID,
    });
    expect(repaired.code).toBe('OK');
    expect(
      waterOpsAlerts(repaired.state).some(
        (entry) => entry.id === `waterops:burst:${FIELD_ID}`,
      ),
    ).toBe(false);
  });

  test('a winterised and repaired field emits neither a burst alert nor a winterisation alert', () => {
    const state = base();
    const cleanState: FarmState = {
      ...state,
      clock: yearClock(0, 290),
      fields: state.fields.map((field) =>
        field.id === FIELD_ID
          ? { ...field, winterisedYearIndex: 0, winterisedDay: 280 }
          : field,
      ),
    };
    const ids = waterOpsAlerts(cleanState).map((entry) => entry.id);
    expect(ids).not.toContain(`winterisation:${FIELD_ID}`);
    expect(ids).not.toContain(`waterops:burst:${FIELD_ID}`);
  });
});

describe('FW05-03 winterisation dueCount honours the irrigation-system gate', () => {
  test('dueCount equals the number of winterisation alerts in the same observation', () => {
    const state = base();
    const late: FarmState = { ...state, clock: yearClock(0, 281) };
    const observation = buildObservation(late, { seed: SEED }) as {
      alerts?: readonly { readonly id: string }[];
      infrastructure?: { winterisation?: { dueCount?: number } };
    };
    const winterAlerts = (observation.alerts ?? []).filter((alert) =>
      alert.id.startsWith('winterisation:'),
    ).length;
    expect(observation.infrastructure?.winterisation?.dueCount).toBe(
      winterAlerts,
    );
  });
});

describe('FW05-04 expired-right refusal matches completion and observation', () => {
  test('an expired held right is rejected with WATER_RIGHT_EXPIRED at order time', () => {
    const state = base();
    const field = fieldOf(state);
    const expiredState: FarmState = {
      ...state,
      clock: yearClock(2, 10),
      water: {
        rights: [
          {
            id: `WR-${FIELD_ID}`,
            sourceType: 'well',
            acres: field.acres,
            annualLimitMl: 25,
            usedMl: 0,
            priorityYear: 0,
            expiresYearIndex: 1,
          },
        ],
        wells: [
          {
            id: `WELL-${FIELD_ID}`,
            waterRightId: `WR-${FIELD_ID}`,
            capacityLpm: 500,
            pumpEfficiency: 0.65,
            energyKwhPerMl: 1.8,
            condition: 100,
          },
        ],
        irrigationEvents: [],
      },
    };
    const feasibility = checkIrrigationFeasibility({
      water: expiredState.water,
      field: fieldOf(expiredState),
      mm: 1,
      acres: fieldOf(expiredState).acres,
      yearIndex: 2,
      day: 10,
      ...(fieldOf(expiredState).parcelFeatures === undefined
        ? {}
        : { parcelFeatures: fieldOf(expiredState).parcelFeatures }),
    });
    expect(feasibility.ok).toBe(false);
    if (feasibility.ok) throw new Error('expected refusal');
    expect(feasibility.code).toBe('WATER_RIGHT_EXPIRED');
    expect(feasibility.data.enablingTool).toBe('buy_water_right');

    const projection = fieldDecisionProjection(
      fieldOf(expiredState),
      expiredState,
      SEED,
    );
    expect(projection.waterService?.nextRejectionCode).toBe(
      'WATER_RIGHT_EXPIRED',
    );
  });

  test('a field that never held a right still rejects with NO_WATER_RIGHT', () => {
    const state = base();
    const dryState: FarmState = {
      ...state,
      clock: yearClock(2, 10),
      fields: state.fields.map((candidate) =>
        candidate.id === FIELD_ID
          ? { ...candidate, parcelFeatures: [] }
          : candidate,
      ),
      water: { rights: [], wells: [], irrigationEvents: [] },
    };
    const field = fieldOf(dryState);
    const feasibility = checkIrrigationFeasibility({
      water: dryState.water,
      field,
      mm: 1,
      acres: field.acres,
      yearIndex: 2,
      day: 10,
      ...(field.parcelFeatures === undefined
        ? {}
        : { parcelFeatures: field.parcelFeatures }),
    });
    expect(feasibility.ok).toBe(false);
    if (feasibility.ok) throw new Error('expected refusal');
    expect(feasibility.code).toBe('NO_WATER_RIGHT');
  });
});

describe('FW05-05 repair window published numerically', () => {
  test('get_winterisation_status and the observation both publish the 21-day window', () => {
    const state = base();
    const status = invoke('get_winterisation_status', state, {});
    const data = status.data as {
      burstRepairWindowDays?: number;
      burstRepairCostCents?: number;
    };
    expect(data.burstRepairWindowDays).toBe(BURST_REPAIR_WINDOW_DAYS);
    expect(data.burstRepairWindowDays).toBe(21);

    const observation = buildObservation(state, { seed: SEED }) as {
      infrastructure?: {
        winterisation?: { burstRepairWindowDays?: number };
      };
    };
    expect(
      observation.infrastructure?.winterisation?.burstRepairWindowDays,
    ).toBe(21);
  });
});

describe('FW05-06 reclaimed source in the shipped water catalog', () => {
  test('the shipped catalog carries a reclaimed source on the 10% drought curve', async () => {
    const waterCatalog = await loadWaterCatalog();
    const reclaimed = waterCatalog.sources.find(
      (source) => source.source_type === 'reclaimed',
    );
    expect(reclaimed).toBeDefined();
    if (reclaimed === undefined) throw new Error('missing reclaimed source');
    expect(waterSourceDroughtAvailability(reclaimed, 0.5)).toBeCloseTo(0.95, 6);
    const picked = selectWaterSource({
      catalog: waterCatalog,
      requiredMl: 5,
      droughtSeverity: 1,
    });
    expect(picked?.id).toBe(reclaimed.id);
  });

  test('buy_water_right can purchase the reclaimed source and rejects an unknown id', () => {
    const state: FarmState = {
      ...base(),
      finance: { ...base().finance, cashCents: 1_000_000 },
    };
    const bought = invoke('buy_water_right', state, {
      fieldId: FIELD_ID,
      sourceId: 'reclaimed_effluent',
    });
    expect(bought.code).toBe('OK');
    const right = bought.state.water?.rights?.find(
      (candidate) => candidate.id === `WR-${FIELD_ID}`,
    );
    expect(right?.sourceType).toBe('reclaimed');
    expect(right?.sourceId).toBe('reclaimed_effluent');

    const unknown = invoke('buy_water_right', state, {
      fieldId: FIELD_ID,
      sourceId: 'unobtainium_source',
    });
    expect(unknown.code).toBe('UNKNOWN_SOURCE');
  });
});
