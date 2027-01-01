/** Acceptance regressions for the remaining manure/power/waste observation gaps. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../src/farmbench/catalog/loader.ts';
import { clockAtTick } from '../../src/farmbench/engine/clock.ts';
import { createRun } from '../../src/farmbench/engine/facade.ts';
import {
  haulManure,
  haulsForYear,
  manureAlerts,
  manureReconciliation,
} from '../../src/farmbench/engine/manure-storage.ts';
import {
  creditPowerExportMeter,
  settlePowerExport,
} from '../../src/farmbench/engine/power-system.ts';
import { buildStartingState } from '../../src/farmbench/engine/scenario.ts';
import type { FarmState } from '../../src/farmbench/engine/state/types.ts';
import { WASTE_COLLECTION_INTERVAL_DAYS } from '../../src/farmbench/engine/waste-system.ts';
import {
  createSession,
  invokeTool,
} from '../../src/farmbench/runner/dispatcher.ts';

// @lat: [[unit#Unit test suite#midfixes-rest-manure-power-waste]]
const catalog = await loadCatalogBundle();

/** Starting state with a bounded slurry pit already carrying manure. */
function storageState(): FarmState {
  const state = buildStartingState(catalog);
  return {
    ...state,
    extendedSystems: {
      ...state.extendedSystems,
      manureStorage: {
        facilities: [
          {
            id: 'F-SLURRY',
            kind: 'pit',
            capacityKg: 100_000,
            levelKg: 1_000,
            conditionPct: 100,
          },
        ],
        windrows: [],
        hauls: [],
      },
    },
  };
}

describe('midfixes-rest: haul allowance resets with the crop year', () => {
  test('the published cap applies per crop year, not to all retained hauls', () => {
    let state = storageState();
    for (let index = 0; index < 24; index += 1) {
      const result = haulManure(state, 'F-SLURRY', 1, 0, state.clock, false, 1);
      expect(result.ok).toBe(true);
      state = result.state;
    }
    expect(haulsForYear(state, state.clock.yearIndex)).toHaveLength(24);
    const blocked = haulManure(state, 'F-SLURRY', 1, 0, state.clock, false, 1);
    expect(blocked.ok).toBe(false);
    expect(blocked.ok ? null : blocked.code).toBe('RECORD_CAP_EXCEEDED');

    const nextYear = clockAtTick(state.clock.ticks + 365 * 4);
    const reopened = haulManure(state, 'F-SLURRY', 1, 0, nextYear, false, 1);
    expect(reopened.ok).toBe(true);
    expect(haulsForYear(reopened.state, nextYear.yearIndex)).toHaveLength(1);
    expect(haulsForYear(reopened.state, state.clock.yearIndex)).toHaveLength(
      24,
    );
  });
});

describe('midfixes-rest: manure alerts name their enabling tool', () => {
  test('capacity, cadence and compost alerts are actionable without decoding text', () => {
    const base = storageState();
    const state: FarmState = {
      ...base,
      extendedSystems: {
        ...base.extendedSystems,
        manureStorage: {
          ...base.extendedSystems?.manureStorage,
          facilities: [
            {
              id: 'F-SLURRY',
              kind: 'pit',
              capacityKg: 1_000,
              levelKg: 950,
              conditionPct: 100,
            },
          ],
          windrows: [
            {
              id: 'W-1',
              facilityId: 'F-SLURRY',
              builtYearIndex: base.clock.yearIndex - 1,
              builtDay: 1,
              feedstockKg: 1_000,
              turnCount: 0,
              temperatureC: 50,
              cured: false,
              lastTurnDay: 1,
              lastTurnYearIndex: base.clock.yearIndex - 1,
              feedstockSpeciesId: 'dairy_cow',
              finishedKg: 550,
              lostKg: 450,
            },
          ],
          hauls: [],
        },
      },
    };
    const alerts = manureAlerts(state);
    expect(alerts.length).toBeGreaterThan(0);
    expect(alerts.every((alert) => alert.enablingTool.length > 0)).toBe(true);
    expect(
      alerts.some(
        (alert) =>
          alert.id.startsWith('manure:turn_due:') &&
          alert.enablingTool === 'manage_manure',
      ),
    ).toBe(true);
  });
});

describe('midfixes-rest: manure generation estimators are disclosed distinctly', () => {
  test('status publishes both the calibrated and night-sweep estimators', async () => {
    const state = storageState();
    const session = createSession(
      await createRun({ seed: 'midfixes-rest-manure-status' }),
    );
    session.run = {
      ...session.run,
      state: {
        ...state,
        clock: clockAtTick((1 * 365 + 10 - 1) * 4),
        livestock: state.livestock.map((herd) => ({
          ...herd,
          manureKg: (herd.manureKg ?? 0) + 500,
        })),
        extendedSystems: {
          ...state.extendedSystems,
          manureStorageLastHerdKg: 2_000,
        },
      },
    };
    const result = await invokeTool(session, 'manage_manure', {
      action: 'status',
    });
    expect(result.code).toBe('OK');
    const data = result.data as {
      generationEstimator: string;
      nightFillEstimator: string;
      nightFillKg: number;
    };
    expect(data.generationEstimator).toBe('calibrated_per_head');
    expect(data.nightFillEstimator).toBe('herd_pool_delta');
    expect(data.nightFillKg).toBe(
      manureReconciliation(session.run.state).fillKg,
    );
  });
});

describe('midfixes-rest: power and waste status expose settlement authorities', () => {
  test('standalone surplus readout obeys the state grid and capacity gate', async () => {
    const session = createSession(
      await createRun({ seed: 'midfixes-rest-power-status' }),
    );
    const powered = await invokeTool(session, 'get_power_status', {
      generatedKwh: 1_000,
    });
    expect(powered.code).toBe('OK');
    const surplus = (
      powered.data as {
        standaloneSurplus: { meteredKwh: number; enablingTool: string };
      }
    ).standaloneSurplus;
    expect(surplus.enablingTool).toBe('meter_standalone_generation');
    expect(surplus.meteredKwh).toBeLessThanOrEqual(1_000);

    const state = session.run.state;
    const outage = createSession({
      ...session.run,
      state: {
        ...state,
        extendedSystems: {
          ...state.extendedSystems,
          power: {
            gridUp: false,
            generatorKw: 0,
            generatorFuelL: 0,
            autoTransfer: false,
            outageDaysRemaining: 2,
          },
        },
      },
    });
    const result = await invokeTool(outage, 'get_power_status', {
      generatedKwh: 1_000,
    });
    expect(
      (result.data as { standaloneSurplus: { meteredKwh: number } })
        .standaloneSurplus.meteredKwh,
    ).toBe(0);
  });

  test('the export year stamp refuses a re-settlement but allows a fresh credit', () => {
    const base = buildStartingState(catalog);
    const metered = creditPowerExportMeter(
      {
        ...base,
        finance: { ...base.finance, cashCents: 500_000_000 },
        extendedSystems: {
          ...base.extendedSystems,
          power: {
            gridUp: true,
            generatorKw: 0,
            generatorFuelL: 0,
            autoTransfer: false,
            outageDaysRemaining: 0,
          },
        },
      },
      1_000,
    );
    const first = settlePowerExport(metered, metered.clock);
    expect(first.ok).toBe(true);
    if (!first.ok) return;
    const repeat = settlePowerExport(first.state, metered.clock);
    expect(repeat.ok ? null : repeat.code).toBe('NO_POWER_EXPORT');

    const fresh = creditPowerExportMeter(first.state, 500);
    const second = settlePowerExport(fresh, metered.clock);
    expect(second.ok).toBe(true);
    if (!second.ok) return;
    // A legacy/forged same-year meter with no new credit sequence cannot pay
    // twice even when a balance is present on the meter.
    const forged: FarmState = {
      ...second.state,
      extendedSystems: {
        ...second.state.extendedSystems,
        power: {
          gridUp: true,
          generatorKw: 0,
          generatorFuelL: 0,
          autoTransfer: false,
          outageDaysRemaining: 0,
          exportMeterKwh: 500,
          lastExportYearIndex: metered.clock.yearIndex,
          lastExportDay: metered.clock.day,
        },
      },
    };
    const forgedResult = settlePowerExport(forged, metered.clock);
    expect(forgedResult.ok ? null : forgedResult.code).toBe('ALREADY_SETTLED');
  });

  test('waste status discloses the Night sweep due day beside the legacy schedule', async () => {
    const session = createSession(
      await createRun({ seed: 'midfixes-rest-waste-status' }),
    );
    const state = session.run.state;
    const collectedDay = Math.max(1, state.clock.day - 1);
    const withPickup = createSession({
      ...session.run,
      state: {
        ...state,
        extendedSystems: {
          ...state.extendedSystems,
          waste: {
            lastCollectionDay: collectedDay,
            lastCollectionYearIndex: state.clock.yearIndex,
          },
        },
      },
    });
    const result = await invokeTool(withPickup, 'get_waste_status', {});
    expect(result.code).toBe('OK');
    const data = result.data as {
      collectionDay: number;
      nightSweep: {
        dueDay: number;
        scheduleAuthority: string;
        enablingTool: string;
      };
    };
    expect(data.collectionDay).toBe(
      collectedDay + WASTE_COLLECTION_INTERVAL_DAYS,
    );
    expect(data.nightSweep.dueDay).toBe(
      collectedDay + WASTE_COLLECTION_INTERVAL_DAYS,
    );
    expect(data.nightSweep.scheduleAuthority).toBe('state_last_collection');
    expect(data.nightSweep.enablingTool).toBe('collect_waste');
  });
});
