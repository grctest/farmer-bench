/**
 * Wave A P-05-3: the water service block is a read-only projection of the
 * water-rights/water-operations engine fields. The displayed flow is the
 * engine's capacity, and every rejection code the desk can show maps to a
 * sentence.
 */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { buildObservation } from '../../../src/farmbench/engine/observe.ts';
import { WATER_REJECTION_SENTENCES } from '../../../src/farmbench/engine/observe-alerts.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import {
  LITRES_PER_ACRE_MM,
  pivotUniformityFactor,
  wellCapacityMm,
} from '../../../src/farmbench/engine/water-rights.ts';

// @lat: [[unit-engine#Engine unit tests#enh-water-service-status]]
const catalog = await loadCatalogBundle();
const SEED = 'wave-a-water-service';

function base(): FarmState {
  return buildStartingState(catalog);
}

type Well = NonNullable<NonNullable<FarmState['water']>['wells']>[number];

function withWell(state: FarmState): {
  readonly state: FarmState;
  readonly well: Well;
  readonly rightId: string;
} {
  const field = state.fields[0];
  if (field === undefined) throw new Error('missing field');
  const rightId = `WR-${field.id}`;
  const well = {
    id: `WELL-${field.id}`,
    waterRightId: rightId,
    capacityLpm: 3_000,
    pumpEfficiency: 0.65,
    energyKwhPerMl: 1.8,
    condition: 100,
  } satisfies Well;
  return {
    state: {
      ...state,
      water: {
        rights: [
          {
            id: rightId,
            sourceType: 'well',
            acres: field.acres,
            annualLimitMl: 25,
            usedMl: 2,
            priorityYear: 0,
          },
        ],
        wells: [well],
        irrigationEvents: [],
      },
    },
    well,
    rightId,
  };
}

function serviceOf(state: FarmState) {
  const field = state.fields[0];
  if (field === undefined) throw new Error('missing field');
  const observation = buildObservation(state, { seed: SEED });
  const row = observation.fields.find((candidate) => candidate.id === field.id);
  const service = row?.waterService;
  if (service === undefined) throw new Error('missing water service');
  return service;
}

describe('P-05-3 water service status', () => {
  test('the displayed flow is the engine well capacity', () => {
    const { state, well, rightId } = withWell(base());
    const field = state.fields[0];
    if (field === undefined) throw new Error('missing field');
    const service = serviceOf(state);
    const expectedLpm =
      (wellCapacityMm(well, field.acres, 0) *
        field.acres *
        LITRES_PER_ACRE_MM) /
      1_440;
    expect(service.flowPerHour).toBeCloseTo(expectedLpm * 60, 1);
    expect(service.sourceId).toBe(rightId);
    expect(service.kind).toBe('well');
    expect(service.status).toBe('ok');
    expect(service.nextRejectionCode).toBeUndefined();
    expect(service.tariffUnit).toBe('ML');
    expect(service.tariffCentsPerUnit).toBeGreaterThan(0);
    expect(service.reliabilityPct).toBeGreaterThan(0);
    expect(service.basis).toBe('advisory-projection');
    expect(service.settlementInput).toBe(false);
  });

  test('an expired right is the next rejection, with its sentence', () => {
    const { state } = withWell(base());
    const field = state.fields[0];
    const water = state.water;
    if (field === undefined || water === undefined) {
      throw new Error('missing field water');
    }
    const expired = {
      ...water.rights?.[0],
      id: `WR-${field.id}`,
      sourceType: 'well' as const,
      acres: field.acres,
      annualLimitMl: 25,
      usedMl: 2,
      expiresYearIndex: state.clock.yearIndex - 1,
    };
    const service = serviceOf({
      ...state,
      water: { ...water, rights: [expired] },
    });
    expect(service.status).toBe('blocked');
    expect(service.nextRejectionCode).toBe('WATER_RIGHT_EXPIRED');
    expect(service.nextRejectionReason).toBe(
      WATER_REJECTION_SENTENCES['WATER_RIGHT_EXPIRED'],
    );
    expect(service.expiresYearIndex).toBe(state.clock.yearIndex - 1);
    expect(service.enablingTool).toBe('buy_water_right');
  });

  test('a live burst outranks the right and names its repair tool', () => {
    const { state } = withWell(base());
    const field = state.fields[0];
    if (field === undefined) throw new Error('missing field');
    const burstUntilDay = state.clock.yearIndex * 365 + state.clock.day + 5;
    const service = serviceOf({
      ...state,
      fields: [{ ...field, burstUntilDay }, ...state.fields.slice(1)],
    });
    expect(service.nextRejectionCode).toBe('PIPE_BURST_ACTIVE');
    expect(service.nextRejectionReason).toBe(
      WATER_REJECTION_SENTENCES['PIPE_BURST_ACTIVE'],
    );
    expect(service.enablingTool).toBe('repair_burst_pipe');
  });

  test('persisted curtailment and pivot uniformity are carried as engine state', () => {
    const { state } = withWell(base());
    const field = state.fields[0];
    const water = state.water;
    if (field === undefined || water === undefined) {
      throw new Error('missing field water');
    }
    const right = {
      ...water.rights?.[0],
      id: `WR-${field.id}`,
      sourceType: 'well' as const,
      acres: field.acres,
      annualLimitMl: 25,
      usedMl: 2,
      curtailmentPct: 40,
    };
    const service = serviceOf({
      ...state,
      fields: [{ ...field, pivotUniformityPct: 60 }, ...state.fields.slice(1)],
      water: { ...water, rights: [right] },
    });
    expect(service.status).toBe('curtailed');
    expect(service.curtailment.rightPct).toBe(40);
    expect(service.pivotUniformityPct).toBe(60);
    expect(service.pivotUniformityFactor).toBe(
      pivotUniformityFactor(60).factor,
    );
    expect(service.pivotClogged).toBe(true);
  });

  test('every engine rejection code maps to a sentence', () => {
    const codes = [
      'NO_WATER_RIGHT',
      'WATER_RIGHT_EXPIRED',
      'WATER_RIGHT_ACREAGE_EXCEEDED',
      'WATER_RIGHT_EXCEEDED',
      'WELL_CAPACITY_EXCEEDED',
      'PIPE_BURST_ACTIVE',
      'SOIL_SATURATED',
      'BELOW_WILTING_POINT',
    ];
    for (const code of codes) {
      const sentence = WATER_REJECTION_SENTENCES[code];
      expect(sentence, code).toBeString();
      expect(sentence?.length ?? 0, code).toBeGreaterThan(10);
    }
  });
});
