/** Tier-0 season-crash fixes: bounded quality samples, balanced N pools, integer inventory. */
import { describe, expect, test } from 'bun:test';
import { expectTypeOf } from 'expect-type';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { createAgronomySystem } from '../../../src/farmbench/engine/agronomy.ts';
import { advanceFieldCrop } from '../../../src/farmbench/engine/crop-completion.ts';
import { advanceStoredCropQuality } from '../../../src/farmbench/engine/crop-quality.ts';
import {
  consumeStoredForage,
  topUpWinterReserve,
} from '../../../src/farmbench/engine/livestock-nutrition.ts';
import { createCropStand } from '../../../src/farmbench/engine/phenology.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import { applySoilAmendment } from '../../../src/farmbench/engine/soil-amendments.ts';
import { assertStateInvariants } from '../../../src/farmbench/engine/state/invariants.ts';
import type {
  FarmState,
  InventoryLotState,
} from '../../../src/farmbench/engine/state/types.ts';
import { runTick } from '../../../src/farmbench/engine/tick.ts';

// @lat: [[unit-engine#Engine unit tests#tier0-season-crash-fixes]]
const catalog = await loadCatalogBundle();
const FIELD = 'F-001';

function plantedState() {
  const state = buildStartingState(catalog);
  const clock = state.clock;
  const cropStand = createCropStand({
    cropId: 'corn',
    baseTempC: 10,
    upperTempC: 30,
    gddTarget: 1_000,
    plantingDay: clock.day,
    plantingYear: clock.yearIndex,
    populationFactor: 1,
    seedQuality: 1,
    soilClassMultiplier: 1,
    plantingFitness: 1,
    yieldPotentialPerAcre: 200,
    yieldUnit: 'bu',
    valuation: {
      kind: 'annual',
      referencePriceCentsPerUnit: 500,
      harvestCostCentsPerUnit: 100,
      expectedCutsPerYear: 1,
      standLifeYears: 1,
      establishmentCostCentsPerAcre: 0,
    },
  });
  return {
    ...state,
    fields: state.fields.map((field) =>
      field.id === FIELD ? { ...field, cropStand } : field,
    ),
  };
}

function inventoryState(lots: readonly InventoryLotState[]) {
  const state = buildStartingState(catalog);
  return { ...state, inventory: [...lots] };
}

describe('tier-0 season-crash fixes', () => {
  test('physical quality samples above one are clamped before recording', () => {
    const state = plantedState();
    const field = state.fields.find((candidate) => candidate.id === FIELD);
    if (field === undefined) throw new TypeError('no field');
    const advanced = advanceFieldCrop(field, {
      day: state.clock.day,
      yearIndex: state.clock.yearIndex,
      phase: 'night',
      gdd: 5,
      waterQuality: 1,
      physicalQuality: 1.25,
    });
    const record = advanced.cropStand?.qualityHistory.at(-1);
    expect(record?.physicalQuality).toBe(1);
    expect(advanced.cropStand?.dailyQuality).toBeLessThanOrEqual(1);
    expect(Number.isFinite(advanced.cropStand?.cumulativeQuality)).toBe(true);
  });

  test('protected structure plus mycorrhizal inoculant no longer crash a night', () => {
    const state = plantedState();
    const applied = applySoilAmendment(
      state,
      FIELD,
      'mycorrhizal_inoculant',
      state.clock,
    );
    expect(applied.ok).toBe(true);
    if (!applied.ok) throw new TypeError('inoculant failed');
    const withStructure = {
      ...applied.state,
      fields: applied.state.fields.map((candidate) =>
        candidate.id === FIELD
          ? {
              ...candidate,
              protectedStructure: {
                kind: 'greenhouse' as const,
                installedYearIndex: state.clock.yearIndex,
                installedDay: state.clock.day,
              },
            }
          : candidate,
      ),
    };
    let current: FarmState = withStructure;
    for (let tick = 0; tick < 4; tick += 1) {
      current = runTick(
        current,
        [createAgronomySystem(10)],
        {
          seed: `protected-${tick}`,
        },
        undefined,
        { allowPartialSystems: true },
      );
    }
    const field = current.fields.find((candidate) => candidate.id === FIELD);
    for (const record of field?.cropStand?.qualityHistory ?? []) {
      expect(record.physicalQuality).toBeLessThanOrEqual(1);
      expect(record.physicalQuality).toBeGreaterThanOrEqual(0);
    }
  });

  test('compost nitrogen credit keeps the soil pool identity across nights', () => {
    const state = plantedState();
    const applied = applySoilAmendment(state, FIELD, 'compost', state.clock);
    expect(applied.ok).toBe(true);
    if (!applied.ok) throw new TypeError('compost failed');
    let current = applied.state;
    for (let tick = 0; tick < 6; tick += 1) {
      current = runTick(
        current,
        [createAgronomySystem(10)],
        {
          seed: `compost-${tick}`,
        },
        undefined,
        { allowPartialSystems: true },
      );
      expect(() => assertStateInvariants(current)).not.toThrow();
      const field = current.fields.find((candidate) => candidate.id === FIELD);
      if (field === undefined) throw new TypeError('no field');
      expect(
        Math.abs(
          field.soil.nitrogenKgHa -
            field.soil.nitrateNitrogenKgHa -
            field.soil.ammoniumNitrogenKgHa,
        ),
      ).toBeLessThanOrEqual(1e-8);
    }
  });

  test('storage shrink keeps inventory quantities as safe integers', () => {
    const lots: readonly InventoryLotState[] = [
      {
        id: 'L-POTATO',
        productId: 'potato',
        quantity: 1_000,
        unit: 'kg',
        valueCents: 1_000_000,
        storageQuality: {
          cropId: 'potato',
          storability: 0.6,
          storageLossPct: 0,
          storedYearIndex: 0,
          storedDay: 1,
        },
      },
    ];
    let current = lots;
    for (let day = 15; day <= 150; day += 15) {
      current = advanceStoredCropQuality(current, {
        yearIndex: 0,
        day,
        phase: 'night',
        ticks: 0,
      });
      for (const lot of current) {
        expect(Number.isSafeInteger(lot.quantity)).toBe(true);
        expect(lot.quantity).toBeGreaterThanOrEqual(0);
      }
    }
    expect(current[0]?.quantity ?? 0).toBeLessThan(1_000);
    expect(() => assertStateInvariants(inventoryState(current))).not.toThrow();
  });

  test('stored forage consumption keeps inventory quantities as safe integers', () => {
    const inventory: readonly InventoryLotState[] = [
      {
        id: 'L-HAY',
        productId: 'hay',
        quantity: 100,
        unit: 'kg',
        valueCents: 10_000,
      },
      {
        id: 'L-SIL',
        productId: 'silage',
        quantity: 80,
        unit: 'kg',
        valueCents: 8_000,
      },
    ];
    const consumed = consumeStoredForage(inventory, 'hay', 13.7);
    expect(consumed.takenKg).toBe(14);
    for (const lot of consumed.inventory) {
      expect(Number.isSafeInteger(lot.quantity)).toBe(true);
      expect(Number.isSafeInteger(lot.valueCents)).toBe(true);
    }
    expect(() =>
      assertStateInvariants(inventoryState(consumed.inventory)),
    ).not.toThrow();

    const topped = topUpWinterReserve(inventory, 17.3, 1, 1);
    expect(topped.topUpKg).toBe(18);
    for (const lot of topped.inventory) {
      expect(Number.isSafeInteger(lot.quantity)).toBe(true);
    }
    expect(() =>
      assertStateInvariants(inventoryState(topped.inventory)),
    ).not.toThrow();
  });

  test('winter top-up reports an incomplete persisted ration', () => {
    const inventory: readonly InventoryLotState[] = [
      {
        id: 'L-HAY',
        productId: 'hay',
        quantity: 100,
        unit: 'kg',
        valueCents: 10_000,
      },
      {
        id: 'L-SIL',
        productId: 'silage',
        quantity: 100,
        unit: 'kg',
        valueCents: 10_000,
      },
    ];
    const hayOnly = topUpWinterReserve(
      inventory,
      20,
      1,
      1,
      ['hay'],
      'beef_cow_calf',
    );
    expect(hayOnly.rationIncomplete?.code).toBe('RATION_INCOMPLETE');
    expect(hayOnly.rationIncomplete?.missing).toContain('mineral-mix');
    expect(hayOnly.rationIncomplete?.message).toContain('mineral-mix');
    const complete = topUpWinterReserve(
      inventory,
      20,
      1,
      1,
      ['hay', 'mineral-mix'],
      'beef_cow_calf',
    );
    expect(complete.rationIncomplete).toBeUndefined();
    const noLot = topUpWinterReserve(inventory, 20, 1, 1);
    expect(noLot.rationIncomplete).toBeUndefined();
  });

  expectTypeOf(advanceFieldCrop).not.toBeAny();
  expectTypeOf(advanceStoredCropQuality).not.toBeAny();
  expectTypeOf(consumeStoredForage).not.toBeAny();
});
