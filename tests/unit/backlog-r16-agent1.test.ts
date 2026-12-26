/** Round-16 flower decay profile projection into the storage slice. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../src/farmbench/catalog/loader.ts';
import { FLOWER_SALE_UNIT } from '../../src/farmbench/engine/flower-contract.ts';
import {
  type FlowerQualityState,
  flowerDecayProfile,
} from '../../src/farmbench/engine/flower-quality.ts';
import {
  buildFlowerCoolerStructure,
  FLOWER_COOLER_BUILD_SPEC,
} from '../../src/farmbench/engine/infrastructure-assets.ts';
import { grainStorageView } from '../../src/farmbench/engine/observe-views-slices.ts';
import { buildStartingState } from '../../src/farmbench/engine/scenario.ts';
import type { InventoryLotState } from '../../src/farmbench/engine/state/types.ts';

// @lat: [[unit#Unit test suite#backlog-r16-agent1]]
const catalog = await loadCatalogBundle();

const flowerQuality: FlowerQualityState = {
  grade: 'florist_a',
  turgorPct: 90,
  stemLengthCm: 55,
  bloomCount: 5,
  damagePct: 0,
  initialVaseLifeDays: 10,
  remainingVaseLifeDays: 10,
};

describe('round-16 flower decay profile', () => {
  test('a serviceable cooler keeps the decay rate at 1 vase-day per day', () => {
    const profile = flowerDecayProfile({
      quality: flowerQuality,
      days: 1,
      holdingMode: 'cooler',
      holdingTemperatureC: 4,
      holdingRhPct: 85,
    });
    expect(profile.mode).toBe('cooler');
    expect(profile.decayPerDay).toBe(1);
    expect(profile.nextGrade).toBe('florist_a');
    expect(profile.nextGradeReason).toBeUndefined();
  });

  test('warm holding raises the rate and can step the next-night grade', () => {
    const profile = flowerDecayProfile({
      quality: { ...flowerQuality, remainingVaseLifeDays: 2.5, turgorPct: 55 },
      days: 1,
      holdingMode: 'no_cooler',
    });
    expect(profile.mode).toBe('no_cooler');
    expect(profile.decayPerDay).toBeGreaterThan(1);
    expect(profile.nextGrade).not.toBe('florist_a');
    expect(profile.nextGradeReason).toBeDefined();
  });

  test('the storage slice publishes the decay profile per flower lot', () => {
    const state = buildStartingState(catalog);
    const cooled = buildFlowerCoolerStructure(state, { clock: state.clock });
    const structure = cooled.structures.find(
      (item) => item.id === FLOWER_COOLER_BUILD_SPEC.id,
    );
    if (structure === undefined) throw new Error('missing cooler structure');
    const lot: InventoryLotState = {
      id: 'FL-R16-DECAY',
      productId: 'cut_flowers',
      quantity: 10,
      unit: FLOWER_SALE_UNIT,
      valueCents: 1_000,
      grade: 'florist_a',
      storageStructureId: structure.id,
      storageQuality: {
        handlingClass: 'ornamental',
        storedYearIndex: state.clock.yearIndex,
        storedDay: state.clock.day,
        flowerQuality,
      },
    };
    const storage = grainStorageView({
      ...cooled,
      inventory: [...cooled.inventory, lot],
    });
    const row = storage.lots.find((entry) => entry.lotId === lot.id);
    expect(row?.flowerDecayPerDay).toBeDefined();
    expect(row?.flowerTemperaturePenalty).toBeDefined();
    expect(row?.flowerHumidityPenalty).toBeDefined();
    expect(row?.flowerWarmHold).toBe(false);
    expect(row?.flowerNextGrade).toBe('florist_a');
    expect(row?.flowerVaseLifeCurve?.length).toBeGreaterThan(0);
    expect(row?.flowerVaseLifeCurve?.[0]?.inDays).toBe(1);
  });
});
