/** Cross-file wiring checks for the read-only presentation helpers. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../src/farmbench/catalog/loader.ts';
import {
  SEASON_ANCILLARY_CAP_CENTS,
  seasonAncillaryRemainingCents,
} from '../../src/farmbench/engine/ancillary-income.ts';
import { createRun } from '../../src/farmbench/engine/facade.ts';
import { imageryDaysToExpiry } from '../../src/farmbench/engine/imagery.ts';
import { infoDate } from '../../src/farmbench/engine/info-state.ts';
import {
  letterExpiry,
  letterFresh,
} from '../../src/farmbench/engine/letters.ts';
import { buildObservation } from '../../src/farmbench/engine/observe.ts';
import {
  installedAutomationLoadKw,
  powerAvailable,
} from '../../src/farmbench/engine/power-system.ts';
import { buildStartingState } from '../../src/farmbench/engine/scenario.ts';
import { isTruckMachine } from '../../src/farmbench/engine/scheduler/capacity.ts';
import {
  createSoil,
  updateSoilWithFlux,
} from '../../src/farmbench/engine/soil.ts';
import {
  createGridWorld,
  ensureFieldGrid,
  GRID_ESTIMATE_LAYERS,
  gridMemoryMBForEstimate,
} from '../../src/farmbench/engine/spatial/grid-tick.ts';
import { gridMemoryBytes } from '../../src/farmbench/engine/spatial/layers.ts';
import {
  DEFAULT_TILE_SYSTEM,
  installTile,
  tileDrainageForSoilWater,
} from '../../src/farmbench/engine/tile-drainage.ts';
import {
  WILDLIFE_CONTROLS,
  wildlifeTreatmentDecision,
} from '../../src/farmbench/engine/wildlife.ts';
import {
  createSession,
  invokeTool,
} from '../../src/farmbench/runner/dispatcher.ts';

const catalog = await loadCatalogBundle();

describe('cross-file helper readouts', () => {
  test('record_ancillary_income reports remaining season headroom', async () => {
    const run = await createRun({ seed: 'wiring-ancillary' });
    const session = createSession({
      ...run,
      state: {
        ...run.state,
        extendedSystems: {
          ...run.state.extendedSystems,
          ancillary: {
            incomeCents: SEASON_ANCILLARY_CAP_CENTS - 1_000,
            capYearIndex: 0,
            capPhase: 'morning',
            capDay: 1,
            recordedThisPhaseCents: 0,
          },
        },
      },
    });
    const result = await invokeTool(session, 'record_ancillary_income', {
      offFarmHours: 8,
      wageCentsPerHour: 5_000,
      ownerHours: 8,
    });
    expect(result.code).toBe('OK');
    const data = result.data as Record<string, number>;
    const seasonIncomeCents = data['seasonIncomeCents'];
    expect(seasonIncomeCents).toBeTypeOf('number');
    expect(data['recordedCents']).toBe(1_000);
    expect(data['remainingSeasonCapCents']).toBe(0);
    expect(data['remainingSeasonCapCents']).toBe(
      seasonAncillaryRemainingCents(seasonIncomeCents as number),
    );
  });

  test('get_imagery_status reports per-order days to expiry', async () => {
    const run = await createRun({ seed: 'wiring-imagery' });
    const session = createSession(run);
    const ordered = await invokeTool(session, 'order_imagery', {
      fieldId: 'F-001',
      productId: 'satellite_ndvi',
    });
    expect(ordered.code).toBe('OK');
    const status = await invokeTool(session, 'get_imagery_status', {});
    expect(status.code).toBe('OK');
    const order = session.run.state.extendedSystems?.imagery?.orders[0];
    if (order === undefined) throw new TypeError('no imagery order');
    const rows = (
      status.data as {
        readonly orders: readonly { readonly daysToExpiry: number }[];
      }
    ).orders;
    expect(rows[0]?.daysToExpiry).toBe(
      imageryDaysToExpiry(
        order,
        infoDate(
          session.run.state.clock.yearIndex,
          session.run.state.clock.day,
        ),
      ),
    );
  });

  test('manage_mail list reports expiry and freshness', async () => {
    const run = await createRun({ seed: 'wiring-mail' });
    const session = createSession(run);
    const received = await invokeTool(session, 'manage_mail', {
      action: 'receive',
      count: 3,
    });
    expect(received.code).toBe('OK');
    const listed = await invokeTool(session, 'manage_mail', { action: 'list' });
    expect(listed.code).toBe('OK');
    const rows = (
      listed.data as {
        readonly letters: readonly {
          readonly id: string;
          readonly expiresAt: {
            readonly yearIndex: number;
            readonly day: number;
          };
          readonly fresh: boolean;
        }[];
      }
    ).letters;
    const letters = session.run.state.extendedSystems?.letters?.letters ?? [];
    expect(rows.length).toBe(letters.length);
    const today = infoDate(
      session.run.state.clock.yearIndex,
      session.run.state.clock.day,
    );
    for (const letter of letters) {
      const row = rows.find((candidate) => candidate.id === letter.id);
      expect(row?.expiresAt).toEqual(letterExpiry(letter));
      expect(row?.fresh).toBe(letterFresh(letter, today));
    }
  });

  test('observation exposes installed automation load and serviceable trucks', () => {
    const base = buildStartingState(catalog);
    const truck = {
      machineId: 'M-WIRING-TRUCK',
      equipmentId: 'grain_truck_wiring',
      condition: 100,
      engineHours: 0,
      resaleValueCents: 100_000,
    };
    const state = {
      ...base,
      machinery: {
        ...base.machinery,
        machines: [...base.machinery.machines, truck],
      },
      extendedSystems: {
        ...base.extendedSystems,
        power: {
          gridUp: false,
          generatorKw: 20,
          generatorFuelL: 10,
          autoTransfer: true,
          outageDaysRemaining: 1,
        },
        automationAssets: {
          assets: [
            {
              id: 'A-WIRING',
              kind: 'auto_feeder' as const,
              installedYearIndex: 0,
              installedDay: 1,
              conditionPct: 100,
            },
            {
              id: 'A-WIRING-TRANSFER',
              kind: 'generator_auto_transfer' as const,
              installedYearIndex: 0,
              installedDay: 1,
              conditionPct: 100,
            },
          ],
        },
      },
    };
    expect(installedAutomationLoadKw(state)).toBe(3);
    expect(powerAvailable(state)).toBe(true);
    const serviceableTrucks = state.machinery.machines.filter((machine) =>
      isTruckMachine(machine, state.clock.yearIndex, state.clock.day),
    ).length;
    expect(serviceableTrucks).toBeGreaterThanOrEqual(1);
    const observation = buildObservation(state) as unknown as {
      readonly infrastructure?: {
        readonly power?: { readonly installedAutomationLoadKw?: number };
      };
      readonly capacity?: { readonly serviceableTrucks?: number };
    };
    expect(observation.infrastructure?.power?.installedAutomationLoadKw).toBe(
      installedAutomationLoadKw(state),
    );
    expect(observation.capacity?.serviceableTrucks).toBe(serviceableTrucks);
  });

  test('LOD memory estimate uses resident SoA byte counts', () => {
    const world = createGridWorld();
    const soils = {
      nitrogenKgHa: 52.5,
      phosphorusKgHa: 18,
      potassiumKgHa: 130,
      ph: 6.5,
      organicMatterPct: 3,
      moistureMm: 140,
      fieldCapacityMm: 200,
      wiltingPointMm: 80,
    };
    const input = {
      seed: 'wiring-grid',
      fieldId: 'F-WIRING',
      widthM: 64,
      lengthM: 64,
      requestedCellM: 1 as const,
      soils,
      world,
    };
    const first = ensureFieldGrid(input);
    const second = ensureFieldGrid(input);
    expect(second).toBe(first);
    const cells = first.field.grid.cells;
    expect(gridMemoryBytes(first.field)).toBe(cells * GRID_ESTIMATE_LAYERS * 4);
    expect(gridMemoryMBForEstimate(cells, first.field)).toBeCloseTo(
      gridMemoryMBForEstimate(cells),
      10,
    );
  });

  test('tile drainage depth flows once into the soil water update', () => {
    const field = installTile({
      acres: 20,
      tileInstalled: false,
      tile: null,
      wetSpotFraction: 0.1,
      waterwayFraction: 0.05,
    });
    expect(field.tile).toEqual(DEFAULT_TILE_SYSTEM);
    const soil = createSoil('clay');
    const waterMm = soil.fieldCapacityMm + 20;
    const depth = tileDrainageForSoilWater({
      field,
      waterMm,
      fieldCapacityMm: soil.fieldCapacityMm,
    });
    expect(depth).toBeGreaterThan(0);
    const flux = updateSoilWithFlux(
      { ...soil, waterMm: soil.fieldCapacityMm },
      {
        precipMm: 20,
        et0Mm: 0,
        airTempC: 15,
        tileDrainageMm: depth,
        tickKey: 'tile-1',
      },
    );
    expect(flux.waterFlux.tileDrainageMm).toBeCloseTo(depth, 10);
    expect(flux.waterFlux.drainageMm).toBeGreaterThanOrEqual(depth);
    expect(flux.soil.waterMm).toBeLessThanOrEqual(soil.fieldCapacityMm);
    expect(flux.soil.nitrogenProcessLedger?.events).toBe(1);
  });

  test('wildlife status reports the economic decision behind control use', async () => {
    const run = await createRun({ seed: 'wiring-wildlife' });
    const session = createSession(run);
    const fieldId = session.run.state.fields[0]?.id ?? 'F-001';
    const installed = await invokeTool(session, 'install_wildlife_control', {
      fieldId,
      controlId: 'deer_fence',
    });
    expect(installed.code).toBe('OK');
    const expected = wildlifeTreatmentDecision(WILDLIFE_CONTROLS.deer_fence, 0);
    const installedData = installed.data as Record<string, unknown>;
    expect(installedData['economicThreshold']).toBe(expected.economicThreshold);
    const status = await invokeTool(session, 'get_wildlife_status', {
      fieldId,
    });
    expect(status.code).toBe('OK');
    const controls = (
      status.data as {
        readonly controls: readonly Record<string, unknown>[];
      }
    ).controls;
    expect(controls[0]?.['economicThreshold']).toBe(expected.economicThreshold);
    expect(controls[0]?.['economicPayback']).toBe(expected.treat);
  });
});
