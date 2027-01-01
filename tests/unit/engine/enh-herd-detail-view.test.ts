/** P-04-1: typed herd detail projection is a subset of the published observation. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import {
  buildObservation,
  type HerdObservation,
} from '../../../src/farmbench/engine/observe.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import { applyObservability } from '../../../src/farmbench/runner/observability.ts';

// @lat: [[unit-engine#Engine unit tests#enh-herd-detail-view]]
const catalog = await loadCatalogBundle();

function starter(): FarmState {
  return buildStartingState(catalog);
}

function herdWithPoultryCycle(state: FarmState): FarmState {
  const herd = state.livestock[0];
  if (herd === undefined) throw new TypeError('starting farm has no herd');
  const { housingId: _housingId, ...unhoused } = herd;
  return {
    ...state,
    livestock: [
      {
        ...unhoused,
        poultryCycle: {
          incubatorCapacityEggs: 500,
          moltCount: 0,
          batches: [
            {
              id: 'BATCH-2',
              kind: 'layers',
              phase: 'laying',
              eggsSet: 100,
              hatched: 90,
              birdCount: 90,
              setYearIndex: 0,
              setDay: 1,
              hatchYearIndex: 0,
              hatchDay: 22,
              placementYearIndex: 0,
              placementDay: 23,
              photoperiodHours: 15,
              shellQualityPct: 92,
            },
            {
              id: 'BATCH-1',
              kind: 'broilers',
              phase: 'incubating',
              eggsSet: 120,
              hatched: 0,
              birdCount: 0,
              setYearIndex: 0,
              setDay: 3,
            },
          ],
        },
      },
    ],
  };
}

function herdWithSheepClip(state: FarmState): FarmState {
  const herd = state.livestock[0];
  if (herd === undefined) throw new TypeError('starting farm has no herd');
  return {
    ...state,
    clock: { ...state.clock, yearIndex: 2, day: 100 },
    livestock: [
      {
        ...herd,
        speciesId: 'sheep',
        healthPct: 95,
        woolLastShearYearIndex: 2,
        care: {
          ...(herd.care ?? {}),
          recentTasks: [],
          lastShearYearIndex: 2,
          lastShearDay: 40,
        },
      },
    ],
  };
}

function detailOf(herd: HerdObservation) {
  if (herd.detail === undefined) {
    throw new TypeError(`herd ${herd.id} has no detail projection`);
  }
  return herd.detail;
}

describe('welfare projection', () => {
  test('publishes the component scores behind the band', () => {
    const observation = buildObservation(starter());
    const welfare = observation.herds[0]?.welfare;
    expect(welfare).toBeDefined();
    for (const key of [
      'space',
      'housing',
      'health',
      'bedding',
      'scc',
      'care',
      'procedure',
      'facility',
    ] as const) {
      expect(typeof welfare?.components?.[key]).toBe('number');
    }
    expect(Array.isArray(welfare?.issues)).toBe(true);
  });
});

describe('herd detail projection (P-04-1)', () => {
  test('every projected field already exists on the herd observation', () => {
    const observation = buildObservation(starter());
    expect(observation.herds.length).toBeGreaterThan(0);
    for (const herd of observation.herds) {
      const detail = detailOf(herd);
      for (const key of Object.keys(detail)) {
        expect(Object.hasOwn(herd, key)).toBe(true);
      }
      expect(detail.id).toBe(herd.id);
      expect(detail.speciesId).toBe(herd.speciesId);
      expect(detail.head).toBe(herd.head);
      if (herd.healthPct !== undefined) {
        expect(detail.healthPct).toBe(herd.healthPct);
      }
      if (herd.feedReserveKg !== undefined) {
        expect(detail.feedReserveKg).toBe(herd.feedReserveKg);
      }
      if (herd.productUnits !== undefined) {
        expect(detail.productUnits).toBe(herd.productUnits);
      }
      if (herd.beddingDry !== undefined) {
        expect(detail.beddingDry).toBe(herd.beddingDry);
      }
      if (herd.heatDanger !== undefined) {
        expect(detail.heatDanger).toBe(herd.heatDanger);
      }
      if (herd.welfare !== undefined) {
        expect(detail.welfare?.band).toBe(herd.welfare.band);
      }
      if (herd.breeding !== undefined) {
        expect(detail.breeding?.status).toBe(herd.breeding.status);
      }
      if (herd.calvingDue !== undefined) {
        expect(detail.calvingDue).toEqual(herd.calvingDue);
      }
      if (herd.withdrawal !== undefined) {
        expect(detail.withdrawal).toEqual(herd.withdrawal);
      }
      if (herd.capacityHead !== undefined) {
        expect(detail.capacityHead).toBe(herd.capacityHead);
      }
      if (herd.poultryBatches !== undefined) {
        expect(detail.poultryBatches).toEqual(herd.poultryBatches);
      }
    }
  });

  test('capacity and poultry batches come from the herd seams', () => {
    const observation = buildObservation(herdWithPoultryCycle(starter()));
    const herd = observation.herds[0];
    expect(herd).toBeDefined();
    if (herd === undefined) return;
    expect(herd.capacityHead).toBe(1500);
    expect(herd.poultryBatches?.map((batch) => batch.id)).toEqual([
      'BATCH-1',
      'BATCH-2',
    ]);
    const detail = detailOf(herd);
    expect(detail.capacityHead).toBe(herd.capacityHead);
    expect(detail.poultryBatches).toEqual(herd.poultryBatches);
    expect(detail.poultryBatches?.[1]?.photoperiodHours).toBe(15);
    expect(detail.poultryBatches?.[1]?.shellQualityPct).toBe(92);
  });

  test('the projection survives noisy, delayed and missing transforms', () => {
    const observation = buildObservation(starter());
    for (const level of ['noisy', 'delayed', 'missing'] as const) {
      const projected = applyObservability(observation, {
        level,
        seed: 'enh-herd-detail',
      });
      expect(projected.herds.map((herd) => herd.detail?.id)).toEqual(
        projected.herds.map((herd) => herd.id),
      );
      for (const herd of projected.herds) {
        const detail = detailOf(herd);
        expect(detail.speciesId).toBe(herd.speciesId);
        expect(detail.head).toBe(herd.head);
      }
    }
  });

  test('sheep wool grade, fleece age and clip state reach the detail view', () => {
    const observation = buildObservation(herdWithSheepClip(starter()));
    const herd = observation.herds[0];
    expect(herd).toBeDefined();
    if (herd === undefined) return;
    expect(herd.wool).toMatchObject({
      grade: 'A',
      daysSinceShear: 60,
      clipTakenThisYear: true,
    });
    expect(detailOf(herd).wool).toEqual(herd.wool);
  });
});
