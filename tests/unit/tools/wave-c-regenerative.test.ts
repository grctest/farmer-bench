/** Wave C regressions: regenerative benefits actually settle in the engine. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { createAgronomySystem } from '../../../src/farmbench/engine/agronomy.ts';
import { applyFieldOperationCompletion } from '../../../src/farmbench/engine/crop-operations.ts';
import { terminateZoneCover } from '../../../src/farmbench/engine/crop-zones.ts';
import {
  INTERCROP_PROFILES,
  plantIntercrop,
  terminateIntercrop,
} from '../../../src/farmbench/engine/intercropping.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import { createWorkOrder } from '../../../src/farmbench/engine/scheduler/work-orders.ts';
import { nutrientMassBalance } from '../../../src/farmbench/engine/soil.ts';
import {
  amendmentUptakeFactor,
  amendmentWaterFactor,
  applySoilAmendment,
} from '../../../src/farmbench/engine/soil-amendments.ts';
import type { TillageSystem } from '../../../src/farmbench/engine/state/field-state.ts';
import { assertStateInvariants } from '../../../src/farmbench/engine/state/invariants.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import { runTick } from '../../../src/farmbench/engine/tick.ts';
import { createOperationWorkOrder } from '../../../src/farmbench/tools/registry-work-orders.ts';

// @lat: [[unit-tools#Tool unit tests#wave-c-regenerative]]
const catalog = await loadCatalogBundle();
const FIELD = 'F-001';

function fieldOf(state: FarmState, fieldId = FIELD) {
  const field = state.fields.find((candidate) => candidate.id === fieldId);
  if (field === undefined) throw new TypeError(`no field ${fieldId}`);
  return field;
}

describe('wave C regenerative wiring', () => {
  test('rye and clover bank their catalog N credits under the pool invariant', () => {
    let state: FarmState = buildStartingState(catalog);
    for (const id of ['clover', 'cereal_rye'] as const) {
      const planted = plantIntercrop(state, FIELD, id, state.clock);
      if (!planted.ok) throw new TypeError(`plant ${id} failed`);
      // A companion starts as seed; grow it to its forage ceiling before the
      // termination credit is scaled against standing biomass.
      const grown: FarmState = {
        ...planted.state,
        fields: planted.state.fields.map((candidate) =>
          candidate.id === FIELD
            ? {
                ...candidate,
                forageKgHa: INTERCROP_PROFILES[id].forageKgHa,
              }
            : candidate,
        ),
      };
      const before = fieldOf(grown);
      const matureClock = {
        ...grown.clock,
        day: grown.clock.day + 30,
      };
      const ended = terminateIntercrop(grown, FIELD, matureClock);
      if (!ended.ok) throw new TypeError(`terminate ${id} failed`);
      const after = fieldOf(ended.state);
      const credit = INTERCROP_PROFILES[id].nitrogenCreditKgHa;
      expect(after.soil.nitrogenKgHa - before.soil.nitrogenKgHa).toBeCloseTo(
        credit,
        6,
      );
      expect(
        after.soil.nitrateNitrogenKgHa - before.soil.nitrateNitrogenKgHa,
      ).toBeCloseTo(credit, 6);
      const imbalance = nutrientMassBalance(before.soil, after.soil, {
        applied: { nitrogenKgHa: credit },
        cropUptake: {},
        losses: {},
      });
      expect(Math.abs(imbalance.nitrogenKgHa)).toBeLessThan(1e-6);
      expect(() => assertStateInvariants(ended.state)).not.toThrow();
      state = ended.state;
    }
  });

  test('no-till residue and compaction settle without a till pass', () => {
    const state = buildStartingState(catalog);
    const base = fieldOf(state);
    const make = (
      fieldId: string,
      tillageSystem: TillageSystem | undefined,
    ) => ({
      ...base,
      id: fieldId,
      ...(tillageSystem === undefined ? {} : { tillageSystem }),
      residueKgHa: 2000,
      compaction: 0.6,
    });
    const seeded: FarmState = {
      ...state,
      fields: [
        make('F-001', 'no_till'),
        make('F-002', 'conventional'),
        make('F-003', undefined),
      ],
    };
    const next = runTick(
      seeded,
      [createAgronomySystem()],
      {
        seed: 'wave-c-tillage',
      },
      undefined,
      { allowPartialSystems: true },
    );
    const [noTill, conventional, legacy] = [
      next.fields.find((candidate) => candidate.id === 'F-001'),
      next.fields.find((candidate) => candidate.id === 'F-002'),
      next.fields.find((candidate) => candidate.id === 'F-003'),
    ];
    expect(noTill?.compaction).toBeLessThan(0.6);
    expect(noTill?.residueKgHa).toBeLessThan(2000);
    expect(conventional?.compaction).toBeGreaterThan(noTill?.compaction ?? 0);
    expect(conventional?.residueKgHa).toBeLessThan(noTill?.residueKgHa ?? 0);
    expect(legacy?.compaction).toBe(0.6);
    expect(legacy?.residueKgHa).toBe(2000);

    const refused = createOperationWorkOrder(
      { ...state, fields: [make(FIELD, 'no_till')] },
      'till',
      { fieldId: FIELD, acres: base.acres },
    );
    expect(refused.code).toBe('TILLAGE_SYSTEM_CONFLICT');
  });

  test('biochar survives past day 365 within the invariant cap', () => {
    const state = buildStartingState(catalog);
    const applied = applySoilAmendment(state, FIELD, 'biochar', {
      ...state.clock,
      day: 100,
    });
    if (!applied.ok) throw new TypeError('biochar application failed');
    const field = fieldOf(applied.state);
    const record = field.amendments?.[0];
    if (record === undefined) throw new TypeError('no biochar record');
    expect(record.untilDay).toBe(730);
    expect((record as { durationDays?: number }).durationDays).toBe(730);
    expect((record as { untilYearIndex?: number }).untilYearIndex).toBe(2);
    const nextYear = { ...applied.state.clock, yearIndex: 1, day: 200 };
    expect(amendmentUptakeFactor(field, nextYear)).toBeGreaterThan(1);
    expect(amendmentWaterFactor(field, nextYear)).toBeGreaterThan(1);
    const lastActive = { ...applied.state.clock, yearIndex: 2, day: 100 };
    expect(amendmentUptakeFactor(field, lastActive)).toBeGreaterThan(1);
    const later = { ...applied.state.clock, yearIndex: 2, day: 101 };
    expect(amendmentUptakeFactor(field, later)).toBe(1);
    expect(() => assertStateInvariants(applied.state)).not.toThrow();
  });

  test('zoned cover termination banks N into field soil', () => {
    const state = buildStartingState(catalog, { rulesetId: 'realism_v1' });
    const field = fieldOf(state);
    const zones = field.zones;
    if (zones === undefined || zones.length === 0) {
      throw new TypeError('realism zones missing');
    }
    const zone = zones[0];
    if (zone === undefined) throw new TypeError('zone missing');
    const standing = zones.map((candidate) =>
      candidate.id === zone.id
        ? {
            ...candidate,
            cropStand: { cropId: 'cover_mix' } as never,
            standStatus: 'active' as const,
            plantingYear: state.clock.yearIndex,
          }
        : candidate,
    );
    const terminated = terminateZoneCover(standing, zone.id, 30);
    const zonedState: FarmState = {
      ...state,
      fields: state.fields.map((candidate) =>
        candidate.id === field.id
          ? { ...candidate, zones: terminated }
          : candidate,
      ),
    };
    const order = {
      ...createWorkOrder({
        id: 'WO-WAVE-C-ZONE',
        operation: 'terminate_cover',
        fieldId: field.id,
        acres: field.acres,
        zones: [{ id: zone.id, acres: zone.acres }],
        plan: {
          passes: 1,
          distanceKm: 1,
          fieldEfficiency: 0.8,
          areaRateHaH: 1,
          areaRateAcH: 1,
          timeHours: 1,
        },
        createdTick: state.clock.ticks,
        effectData: { kind: 'terminate_crop' },
      }),
      status: 'complete' as const,
    };
    const next = applyFieldOperationCompletion(zonedState, order, state.clock);
    const after = fieldOf(next);
    const expected =
      Math.round((30 * 1.12085 * zone.acres) / field.acres / 0.01) * 0.01;
    expect(after.soil.nitrogenKgHa - field.soil.nitrogenKgHa).toBeCloseTo(
      expected,
      6,
    );
    expect(after.soil.nitrateNitrogenKgHa).toBeGreaterThan(
      field.soil.nitrateNitrogenKgHa,
    );
  });
});
