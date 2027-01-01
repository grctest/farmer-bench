/** Observation rows and alerts with enabling tools (EC-034, SC-B006). */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../src/farmbench/catalog/loader.ts';
import { herdWorkAlerts } from '../src/farmbench/engine/herd-work.ts';
import {
  herdDecisionProjection,
  labourComplianceObservation,
  labourReserveObservation,
  storageAerationAlerts,
  valueAddedAlerts,
} from '../src/farmbench/engine/observe-alerts.ts';
import {
  buildObservationContext,
  buildObservationTail,
} from '../src/farmbench/engine/observe-views.ts';
import { layerProductionFactor } from '../src/farmbench/engine/poultry.ts';
import { buildStartingState } from '../src/farmbench/engine/scenario.ts';
import {
  speciesChoreAlerts,
  speciesChoreProjection,
} from '../src/farmbench/engine/species-husbandry.ts';
import type { FarmState } from '../src/farmbench/engine/state/types.ts';
import { stripTrialAlerts } from '../src/farmbench/engine/strip-trials.ts';

// @lat: [[unit-root#Top-level tests#observation-alerts]]
const catalog = await loadCatalogBundle();

function starter(): FarmState {
  return buildStartingState(catalog);
}

function herdIn(state: FarmState, herdId: string) {
  const herd = state.livestock.find((candidate) => candidate.id === herdId);
  if (herd === undefined) throw new Error(`missing herd ${herdId}`);
  return herd;
}

function tail(state: FarmState) {
  const options = {};
  return buildObservationTail(
    state,
    options,
    buildObservationContext(state, options),
  );
}

describe('storage aeration alerts', () => {
  test('a stored wet lot raises an aeration alert naming manage_storage', () => {
    const base = starter();
    const stored = {
      id: 'L-AERATE',
      productId: 'corn',
      quantity: 100,
      unit: 'bu',
      valueCents: 100_000,
      // Above any plausible equilibrium, so the alert does not depend on the draw.
      moisturePct: 40,
      storageStructureId: 'grain_bin_hopper',
    } as FarmState['inventory'][number];
    const alerts = storageAerationAlerts(
      { ...base, inventory: [...base.inventory, stored] },
      'aeration-alert',
    );
    const alert = alerts.find(
      (candidate) => candidate.id === 'storage:aeration:L-AERATE',
    );
    expect(alert).toBeDefined();
    expect(alert?.enablingTool).toBe('manage_storage');
    const { storageStructureId: _unstored, ...notStored } = stored;
    expect(
      storageAerationAlerts(
        { ...base, inventory: [...base.inventory, notStored] },
        'aeration-alert',
      ).some((candidate) => candidate.id === 'storage:aeration:L-AERATE'),
    ).toBe(false);
  });
});

describe('observation rows and alerts with enabling tools', () => {
  test('layer row publishes live egg accrual and a collect_eggs enabling id', () => {
    const base = starter();
    const state: FarmState = {
      ...base,
      livestock: base.livestock.map((herd) =>
        herd.id === 'H-001'
          ? {
              ...herd,
              productUnits: 25,
              poultryCycle: {
                batches: [
                  {
                    id: 'B-LAY',
                    kind: 'layers' as const,
                    phase: 'laying' as const,
                    eggsSet: 100,
                    hatched: 60,
                    birdCount: 60,
                    photoperiodHours: 14,
                  },
                ],
                incubatorCapacityEggs: 100,
                moltCount: 0,
              },
            }
          : herd,
      ),
    };
    const row = herdDecisionProjection(herdIn(state, 'H-001'), state);
    const eggLay = row.eggLay;
    if (eggLay === undefined) throw new Error('missing eggLay row');
    const herd = herdIn(state, 'H-001');
    const lay = layerProductionFactor(herd, state.clock);
    expect(row.dailyOutput).toEqual({
      speciesId: 'layer',
      unit: 'eggs',
      unitsPerDay: Math.round(herd.head * 0.85 * lay.multiplier * 100) / 100,
      note: 'persisted poultry cycle lay multiplier',
    });
    expect(row.dailyOutputBasis).toBe('poultry-cycle');
    expect(eggLay.uncollectedEggs).toBe(25);
    expect(eggLay.layMultiplier).toBeGreaterThan(0);
    expect(eggLay.enablingTool).toBe('perform_species_chore');
    expect(eggLay.action).toBe('collect_eggs');
    expect(eggLay.enablingId).toBe('collect_eggs');
    expect(eggLay.data).toMatchObject({
      choreId: 'collect_eggs',
      action: 'collect_eggs',
    });
  });

  test('labour penalty read exposes assessed cents and the last penalty night', () => {
    const base = starter();
    const state: FarmState = {
      ...base,
      labour: {
        ...(base.labour ?? {}),
        payrollPenaltyAssessedCents: 1234,
      } as NonNullable<FarmState['labour']>,
      notices: [
        ...base.notices,
        {
          id: 'NOTICE-PAYROLL-LATE-0-40',
          day: 40,
          yearIndex: 0,
          phase: 'night' as const,
          code: 'PAYROLL_LATE_PENALTY',
          message: 'late',
        },
      ],
    };
    const read = labourComplianceObservation(state);
    expect(read.assessedPenaltyCents).toBe(1234);
    expect(read.lastPenaltyNight).toEqual({ yearIndex: 0, day: 40 });
    expect(read.freshAsOfDay).toBe(state.clock.day);
    expect(labourComplianceObservation(starter()).lastPenaltyNight).toBeNull();
  });

  test('labour reserve read publishes bond, on-call head and freshness', () => {
    const base = starter();
    const state: FarmState = {
      ...base,
      labourReserve: {
        onCallHead: 3,
        bondCents: 50_000,
        lastDrawYearIndex: 0,
        lastDrawDay: 12,
      },
    };
    expect(labourReserveObservation(state)).toMatchObject({
      onCallHead: 3,
      bondCents: 50_000,
      lastDraw: { yearIndex: 0, day: 12 },
      configured: true,
      enablingTool: 'set_labour_reserve',
      freshAsOfDay: state.clock.day,
    });
    expect(labourReserveObservation(starter()).configured).toBe(false);
  });

  test('strip trial alerts carry a deadline and the trial-results enabling tool', () => {
    const base = starter();
    const state: FarmState = {
      ...base,
      extendedSystems: {
        ...base.extendedSystems,
        infoNetwork: {
          ...(base.extendedSystems?.infoNetwork ?? {}),
          rumours: base.extendedSystems?.infoNetwork?.rumours ?? 0,
          stripTrials: [
            {
              id: 'T-1',
              fieldId: 'F-1',
              cropId: 'corn',
              varietyA: 'a',
              varietyB: 'b',
              startYearIndex: 0,
              startDay: 1,
              durationYears: 1,
              replicates: 2,
              costCents: 5000,
              ownerHours: 1,
              noiseMultiplier: 1,
            },
          ],
        },
      },
    };
    const [alert] = stripTrialAlerts(state);
    expect(alert).toBeDefined();
    expect(alert?.enablingTool).toBe('get_trial_results');
    expect(alert?.deadlineDay).toBe(300);
    expect(alert?.data.daysUntilResult).toBeGreaterThanOrEqual(0);
  });

  test('species chore projection is bounded, hinted and read-only', () => {
    const base = starter();
    const alerts = speciesChoreAlerts(base);
    const rows = speciesChoreProjection(base);
    expect(rows.length).toBeLessThanOrEqual(8);
    expect(rows.length).toBeLessThanOrEqual(alerts.length);
    for (const row of rows) {
      expect(row.choreId).not.toBe('');
      expect(row.requires).toBe(row.choreId);
      expect(
        row.enablingTool === 'register_species_detail' ||
          row.enablingTool.includes('perform_species_chore'),
      ).toBe(true);
    }
    expect(tail(base).speciesChoreView.chores).toEqual(rows);
    expect(tail(base).speciesChoreView.due).toBe(alerts.length);
  });

  test('pending-expiry alert names sell_direct with a deadline before spoilage', () => {
    const base = starter();
    const state: FarmState = {
      ...base,
      extendedSystems: {
        ...base.extendedSystems,
        valueAdded: {
          lines: [],
          batches: [
            {
              id: 'BATCH-1',
              lineId: 'cheese',
              outputLotId: 'LOT-CHEESE',
              kind: 'cheese',
              producedYearIndex: base.clock.yearIndex,
              producedDay: base.clock.day - 8,
              shelfLifeDays: 15,
              spoiled: false,
            },
          ],
        },
      },
    };
    const alerts = valueAddedAlerts(state);
    const pending = alerts.find((alert) => alert.id.includes('pending_expiry'));
    expect(pending).toBeDefined();
    expect(pending?.enablingTool).toBe('sell_product');
    expect(pending?.deadlineDay).toBe(base.clock.day - 8 + 15);
    expect(pending?.data?.['freshAsOfDay']).toBe(base.clock.day);
    expect(valueAddedAlerts(starter()).length).toBe(0);
  });

  test('transplant and herd-work readouts carry enabling hints and deadlines', () => {
    const base = starter();
    const state: FarmState = {
      ...base,
      extendedSystems: {
        ...base.extendedSystems,
        transplants: {
          batches: [
            {
              id: 'TR-1',
              fieldId: 'F-1',
              cropId: 'potato',
              cells: 100,
              readyYearIndex: base.clock.yearIndex,
              readyDay: base.clock.day,
              readyThroughYearIndex: base.clock.yearIndex,
              readyThroughDay: base.clock.day + 5,
            },
          ],
        },
      },
    };
    const view = tail(state).transplantView;
    expect(view?.alerts.length).toBeGreaterThan(0);
    const row = view?.alerts[0];
    expect(row?.requires).toBe('plant_transplants');
    expect(row?.enablingTool).toBe('plant_transplants');
    expect(row?.deadlineDay).toBe(base.clock.day + 5);
    expect(row?.freshAsOfDay).toBe(base.clock.day);
    for (const alert of herdWorkAlerts(starter())) {
      expect(alert.enablingTool).toBe('manage_herd_work');
      expect(alert.deadlineDay).toBeGreaterThanOrEqual(0);
    }
  });

  test('herd ration projection publishes completeness, missing lines and the switch clock', () => {
    const base = starter();
    const state: FarmState = {
      ...base,
      clock: { ...base.clock, day: 4 },
      livestock: base.livestock.map((herd) =>
        herd.id === 'H-001'
          ? {
              ...herd,
              feedReserveKg: 100,
              feedReserveValueCents: 3000,
              feedLot: {
                rationId: 'R-LAY',
                components: ['layer-ration'],
                lastRationChangeYearIndex: 0,
                lastRationChangeDay: 1,
              },
            }
          : herd,
      ),
    };
    const row = herdDecisionProjection(herdIn(state, 'H-001'), state);
    expect(row.ration).toMatchObject({
      rationId: 'R-LAY',
      components: ['layer-ration'],
      complete: true,
      completeness: 1,
      missing: [],
      outputMultiplier: 1,
      feedDaysRemaining: expect.any(Number),
      feedValueCentsPerKg: 30,
      switchPenalty: {
        active: true,
        daysOnRation: 3,
        daysLeft: 4,
        endsYearIndex: 0,
        endsDay: 8,
        healthPenaltyPerDay: 0.6,
      },
    });
  });

  test('ration projection names missing components and wraps the switch window across a year', () => {
    const base = starter();
    const state: FarmState = {
      ...base,
      clock: { ...base.clock, yearIndex: 1, day: 3 },
      livestock: base.livestock.map((herd) =>
        herd.id === 'H-001'
          ? {
              ...herd,
              feedLot: {
                components: ['hay'],
                lastRationChangeYearIndex: 0,
                lastRationChangeDay: 360,
              },
            }
          : herd,
      ),
    };
    const row = herdDecisionProjection(herdIn(state, 'H-001'), state);
    expect(row.ration).toMatchObject({
      complete: false,
      missing: ['layer-ration'],
      outputMultiplier: 0.45,
      switchPenalty: {
        active: false,
        daysOnRation: 8,
        daysLeft: 0,
        endsYearIndex: 1,
        endsDay: 2,
      },
    });
  });

  test('no ration projection before a feed lot is recorded', () => {
    const base = starter();
    const row = herdDecisionProjection(herdIn(base, 'H-001'), base);
    expect(row.ration).toBeUndefined();
  });
});
