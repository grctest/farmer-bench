/** E03: named derived fields published from persisted state in observation. */
import { describe, expect, test } from 'bun:test';
import { FORAGE_CUT_NECTAR_WINDOW_DAYS } from '../../src/farmbench/engine/apiary-quality.ts';
import { createRun } from '../../src/farmbench/engine/facade.ts';
import { buildObservation } from '../../src/farmbench/engine/observe.ts';
import {
  PARASITE_CLEAN_FLOOR,
  projectEnvironmentalDerived,
} from '../../src/farmbench/engine/observe-views.ts';
import type { FarmState } from '../../src/farmbench/engine/state/types.ts';

// @lat: [[unit#Unit test suite#p2-environmental-observability]]
const run = await createRun({ seed: 'e03-observation-derived' });
const base: FarmState = run.state;

function stateWith(patch: Partial<FarmState>): FarmState {
  return { ...base, ...patch } as FarmState;
}

function firstField(state: FarmState) {
  return state.fields[0];
}

function spikeBand(observation: ReturnType<typeof buildObservation>) {
  return (
    observation.weather as unknown as {
      readonly spikeProbabilityBand: {
        readonly probabilityPct: number;
        readonly minUpliftC: number;
        readonly maxUpliftC: number;
      };
    }
  ).spikeProbabilityBand;
}

function derived(observation: ReturnType<typeof buildObservation>) {
  return (
    observation.infrastructure as unknown as {
      readonly derived: ReturnType<typeof projectEnvironmentalDerived>;
    }
  ).derived;
}

describe('E03 named derived observation fields', () => {
  test('publishes nectarWindow from the persisted forage cut day', () => {
    const day = base.clock.day;
    const state = stateWith({
      fields: base.fields.map((field, index) =>
        index === 0
          ? {
              ...field,
              lastForageCutDay: day - 3,
              lastForageCutYearIndex: base.clock.yearIndex,
            }
          : field,
      ),
    });
    const row = buildObservation(state, { navCents: 0 }).fields[0];
    expect(row?.nectarWindow?.cutBlackoutUntilDay).toBe(
      day - 3 + FORAGE_CUT_NECTAR_WINDOW_DAYS,
    );
    expect(row?.nectarWindow?.bloomActive).toBe(false);
    expect(row?.nectarWindow?.basis).toContain('mown');
    expect(row?.nectarWindow?.enablingTool).toBeDefined();
  });

  test('reports no cut blackout when no forage cut is persisted', () => {
    const row = buildObservation(base, { navCents: 0 }).fields[0];
    expect(row?.nectarWindow?.cutBlackoutUntilDay).toBeNull();
  });

  test('publishes vernalization hours and shortfall from stand state', () => {
    const stand = {
      ...firstField(base)?.cropStand,
      cropId: 'winter_wheat',
      vernalizationHours: 120,
    };
    const state = stateWith({
      fields: base.fields.map((field, index) =>
        index === 0 ? { ...field, cropStand: stand } : field,
      ) as FarmState['fields'],
    });
    const row = buildObservation(state, { navCents: 0 }).fields[0];
    expect(row?.vernalization?.hours).toBe(120);
    expect(row?.vernalization?.requiredHours).toBeGreaterThan(120);
    expect(row?.vernalization?.shortfallHours).toBe(
      Math.max(0, (row?.vernalization?.requiredHours ?? 0) - 120),
    );
    expect(row?.vernalization?.enablingTool).toBe('get_field_status');
  });

  test('publishes drainage retention fraction only for controlled outlets', () => {
    const field = firstField(base);
    expect(field).toBeDefined();
    if (field === undefined) return;
    const free = buildObservation(base, { navCents: 0 }).fields[0]
      ?.drainageRetention;
    expect(free?.fraction).toBe(0);
    const controlled = stateWith({
      fields: base.fields.map((candidate, index) =>
        index === 0
          ? {
              ...candidate,
              drainage: {
                ...(candidate.drainage ?? {
                  acres: candidate.acres,
                  tileInstalled: true,
                  tile: null,
                  wetSpotFraction: 0,
                  waterwayFraction: 0,
                }),
                outletControl: 'controlled' as const,
                outletSetDay: base.clock.day,
              },
            }
          : candidate,
      ),
    });
    const row = buildObservation(controlled, { navCents: 0 }).fields[0];
    expect(row?.drainageRetention?.fraction).toBeGreaterThan(0);
    expect(row?.drainageRetention?.enablingTool).toBe('manage_water_ops');
  });

  test('publishes graze days-to-clean and decay floor from parasite load', () => {
    const state = stateWith({
      paddocks: [
        {
          id: 'P-E03',
          acres: 10,
          forageKgHa: 2_000,
          restDays: 1,
          residualCm: 10,
          parasiteLoad: 0.8,
          fenceOk: true,
        },
      ],
    });
    const readout = projectEnvironmentalDerived(state, {
      windMs: 0,
      windDirectionDeg: 0,
      tMaxC: 20,
      tMinC: 10,
      precipMm: 0,
    });
    const graze = readout.graze.find((row) => row.paddockId === 'P-E03');
    expect(graze).toBeDefined();
    expect(graze?.parasiteLoadFloor).toBe(PARASITE_CLEAN_FLOOR);
    expect(graze?.daysToClean).toBeGreaterThan(1);
    expect(graze?.enablingTool).toBe('rotate_pasture');
  });

  test('publishes spike probability band and combustion risk', () => {
    const observation = buildObservation(base, {
      navCents: 0,
      seed: 'e03-observation-derived',
    });
    expect(spikeBand(observation).probabilityPct).toBe(5);
    expect(spikeBand(observation).minUpliftC).toBeLessThanOrEqual(
      spikeBand(observation).maxUpliftC,
    );
    const state = stateWith({
      extendedSystems: {
        ...(base.extendedSystems ?? {}),
        forage: {
          fields: [],
          tests: [],
          lots: [
            {
              id: 'FORAGE-E03',
              inventoryLotId: 'LOT-E03',
              fieldId: firstField(base)?.id ?? 'F',
              cropId: 'alfalfa',
              storageId: 'barn',
              harvestedYearIndex: base.clock.yearIndex,
              harvestedDay: base.clock.day,
              moisturePct: 30,
              qualityPct: 60,
              quantityKg: 500,
              valueCentsPerKg: 10,
              combustionRiskPct: 12,
              depleted: false,
            },
          ],
        },
      },
    } as Partial<FarmState>);
    const storage = buildObservation(state, { navCents: 0 }).storage
      ?.combustionRisk;
    expect(storage?.some((row) => row.lotId === 'FORAGE-E03')).toBe(true);
    expect(storage?.find((row) => row.lotId === 'FORAGE-E03')?.riskBand).toBe(
      'high',
    );
  });

  test('publishes waterStressed, population-vs-bonus split and drift geometry', () => {
    const field = firstField(base);
    expect(field).toBeDefined();
    if (field === undefined) return;
    const state = stateWith({
      fields: base.fields.map((candidate, index) =>
        index === 0
          ? {
              ...candidate,
              transplantBonusPct: 0.03,
              cropStand: {
                ...(candidate.cropStand ?? {
                  cropId: 'corn',
                  stage: 'emergence',
                  gddAccrued: 0,
                  gddTarget: 1200,
                  gddFraction: 0,
                  plantingDay: 100,
                  plantingYear: 0,
                  baseTempC: 10,
                  vernalizationHours: 0,
                  qualityHistory: [],
                  cumulativeQuality: 1,
                }),
                emergedPlantsPerAcre: 15000,
                targetPlantsPerAcre: 32000,
              },
            }
          : candidate,
      ),
      apiary: [
        {
          colony: {
            id: 'B-E03',
            healthPct: 90,
            population: 20_000,
            honeyKg: 10,
            miteLevel: 0.05,
            waterL: 0,
          },
          valueCents: 25_000,
          placement: 'spray_adjacent',
        },
      ],
      neighbours: [
        {
          id: 'N-E03',
          name: 'sensitive neighbour',
          kind: 'farm',
          acres: 10,
          distanceKm: 0.4,
          bearing: 'east',
          sensitiveCrop: true,
          waterBody: false,
          standing: 50,
          complaints: 0,
        },
      ],
    } as Partial<FarmState>);
    const observation = buildObservation(state, { navCents: 0 });
    const split = observation.fields[0]?.populationBonusSplit;
    expect(split?.population).toBe(15000);
    expect(split?.establishmentBonusPct).toBe(0.03);
    expect(split?.target).toBe(32000);
    const colony = observation.apiary?.[0];
    expect(colony?.waterStressed).toBe(true);
    expect(colony?.driftGeometry?.exposureFactor).toBeGreaterThan(0);
    expect(derived(observation).waterStressed).toBe(true);
  });

  test('publishes paddock rotation verdict with residual, parasite and herd', () => {
    const state = stateWith({
      paddocks: [
        {
          id: 'P-E03',
          acres: 12,
          forageKgHa: 2_000,
          restDays: 5,
          residualCm: 6,
          parasiteLoad: 0.8,
          fenceOk: true,
          waterHeated: false,
        },
      ],
      livestock: base.livestock.map((herd) => ({
        ...herd,
        paddockId: 'P-E03',
      })),
    } as Partial<FarmState>);
    const readout = projectEnvironmentalDerived(state, {
      windMs: 0,
      windDirectionDeg: 0,
      tMaxC: 20,
      tMinC: 10,
      precipMm: 0,
    });
    const graze = readout.graze.find((row) => row.paddockId === 'P-E03');
    expect(graze?.acres).toBe(12);
    expect(graze?.forageKgHa).toBe(2_000);
    expect(graze?.residualCm).toBe(6);
    expect(graze?.residualBand).toBe('low');
    expect(graze?.parasiteBand).toBe('high');
    expect(graze?.fenceOk).toBe(true);
    expect(graze?.waterHeated).toBe(false);
    expect(graze?.herdId).toBe('H-001');
    expect(graze?.rotation).toMatchObject({
      ok: false,
      code: 'PASTURE_REST_REQUIRED',
      restDaysShort: 16,
    });
  });

  test('publishes stocking density against the shared sustainable band', () => {
    const weather = {
      windMs: 0,
      windDirectionDeg: 0,
      tMaxC: 20,
      tMinC: 10,
      precipMm: 0,
    };
    const pasture = stateWith({
      fields: base.fields.map((field) => ({
        ...field,
        pastureAcres: 10,
        forageKgHa: 1_500,
      })),
      livestock: base.livestock.map((herd) => ({
        ...herd,
        speciesId: 'beef_cow_calf',
        head: 2,
        housing: 'range' as const,
      })),
    } as Partial<FarmState>);
    const readout = projectEnvironmentalDerived(pasture, weather);
    expect(readout.pastureAcres).toBe(10);
    expect(readout.acresPerAum).toBe(1.2355);
    expect(readout.grazingReserve?.pastureAcres).toBe(10);
    const row = readout.stocking.find((entry) => entry.herdId === 'H-001');
    expect(row?.animalUnits).toBe(2);
    expect(row?.densityAuHa).toBeCloseTo(2 / (10 * 0.404686), 3);
    expect(row?.sustainableAuHa).toBe(2);
    expect(row?.overstocked).toBe(false);
    expect(row?.conditionPenalty).toBe(0);

    const cramped = projectEnvironmentalDerived(
      {
        ...pasture,
        fields: pasture.fields.map((field) => ({
          ...field,
          pastureAcres: 0.05,
        })),
      },
      weather,
    );
    const over = cramped.stocking.find((entry) => entry.herdId === 'H-001');
    expect(over?.overstocked).toBe(true);
    expect(over?.conditionPenalty).toBe(2);
    expect(over?.mortalityUplift).toBeGreaterThan(0);
  });

  test('derives identical readouts from identical persisted state', () => {
    const weather = {
      windMs: 4,
      windDirectionDeg: 90,
      tMaxC: 25,
      tMinC: 12,
      precipMm: 0,
    };
    expect(projectEnvironmentalDerived(base, weather)).toEqual(
      projectEnvironmentalDerived({ ...base }, { ...weather }),
    );
    expect(
      buildObservation(base, { navCents: 0 }).fields[0]?.nectarWindow,
    ).toEqual(buildObservation(base, { navCents: 0 }).fields[0]?.nectarWindow);
  });
});
