/** Round-5 observe-view projections: stocking caps, hive water and run day. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../src/farmbench/catalog/loader.ts';
import { createRun } from '../../src/farmbench/engine/facade.ts';
import { buildObservation } from '../../src/farmbench/engine/observe.ts';
import { projectEnvironmentalDerived } from '../../src/farmbench/engine/observe-views.ts';
import type { FarmState } from '../../src/farmbench/engine/state/types.ts';

// @lat: [[unit#Unit test suite#backlog-r5-observe-views]]
const base = await createRun({ seed: 'r5-observe-views' });
const catalog = await loadCatalogBundle();

const weather = {
  windMs: 2,
  windDirectionDeg: 180,
  tMaxC: 24,
  tMinC: 12,
  precipMm: 0,
};

describe('round-5 observe-view field groups', () => {
  test('pasture stocking publishes both compounding caps', () => {
    const herd = {
      ...(base.state.livestock[0] ?? {
        id: 'R5-HERD',
        speciesId: 'cow',
        head: 40,
      }),
      id: 'R5-HERD',
      speciesId: 'cow',
      head: 40,
    } as unknown as FarmState['livestock'][number];
    const field = {
      ...base.state.fields[0]!,
      pastureAcres: 10,
    } as unknown as FarmState['fields'][number];
    const state = {
      ...base.state,
      fields: [field],
      livestock: [herd],
    } as unknown as FarmState;
    const derived = projectEnvironmentalDerived(state, weather);
    const row = derived.stocking[0];
    expect(row).toBeDefined();
    expect(row?.conditionPenaltyCap).toBe(2);
    expect(row?.mortalityUpliftCap).toBe(0.05);
    expect(row?.conditionPenalty).toBeLessThanOrEqual(2);
    expect(row?.mortalityUplift).toBeLessThanOrEqual(0.05);
  });

  test('field explain publishes disease pressure and its yield factor', () => {
    const field = {
      ...base.state.fields[0]!,
      cropStand: {
        ...(base.state.fields[0]?.cropStand ?? {}),
        cropId: 'corn',
        stage: 'vegetative',
        qualityHistory: [],
        plantingYear: base.state.clock.yearIndex,
        plantingDay: Math.max(1, base.state.clock.day - 20),
        infectionPressure: 0.4,
      },
    } as unknown as FarmState['fields'][number];
    const state = {
      ...base.state,
      fields: [field],
      livestock: [],
      apiary: [],
    } as unknown as FarmState;
    const row = buildObservation(state, { navCents: 0 }).fields[0]!;
    expect(row.explain?.disease?.pressurePct).toBe(40);
    expect(row.explain?.disease?.yieldFactor).toBeLessThan(1);
  });

  test('field harvest window publishes nested calendar bounds and year offset', () => {
    const field = {
      ...base.state.fields[0]!,
      cropStand: {
        ...(base.state.fields[0]?.cropStand ?? {}),
        cropId: 'winter_wheat',
        stage: 'vegetative',
        qualityHistory: [],
        plantingYear: base.state.clock.yearIndex,
        plantingDay: Math.max(1, base.state.clock.day - 20),
      },
    } as unknown as FarmState['fields'][number];
    const state = {
      ...base.state,
      fields: [field],
      livestock: [],
      apiary: [],
    } as unknown as FarmState;
    const row = buildObservation(state, { navCents: 0, catalog }).fields[0]!;
    expect(row.harvestWindow?.window?.start.month).toBeGreaterThan(0);
    expect(row.harvestWindow?.window?.end.month).toBeGreaterThan(0);
    expect(row.yearOffset).toBe(row.harvestWindow?.yearOffset ?? 0);
  });

  test('field compaction projection publishes band, yield drag and last pass', () => {
    const field = {
      ...base.state.fields[0]!,
      compaction: 0.8,
      lastTillageYearIndex: base.state.clock.yearIndex,
      lastTillageDay: 12,
    } as unknown as FarmState['fields'][number];
    const state = {
      ...base.state,
      fields: [field],
      livestock: [],
      apiary: [],
    } as unknown as FarmState;
    const row = buildObservation(state, { navCents: 0 }).fields[0]!;
    expect(row.compactionProjection?.band).toBe('high');
    expect(row.compactionProjection?.yieldFactor).toBeLessThan(1);
    expect(row.compactionProjection?.lastTillageDay).toBe(12);
  });

  test('water service publishes annual limit, remaining allocation and daily capacity', () => {
    const row = buildObservation(base.state, { navCents: 0 }).fields[0]!;
    expect(row.waterService?.annualLimitMl).toBeGreaterThan(0);
    expect(row.waterService?.remainingMl).toBeLessThanOrEqual(
      row.waterService?.annualLimitMl ?? 0,
    );
    expect(row.waterService?.dailyCapacityMm).toBeGreaterThan(0);
  });

  test('apiary colony publishes water draw, capacity, cover and refill cost', () => {
    const colony = {
      id: 'R5-COLONY',
      healthPct: 90,
      population: 20_000,
      honeyKg: 12,
      miteLevel: 0.1,
      waterL: 2,
    };
    const state = {
      ...base.state,
      apiary: [{ colony, valueCents: 50_000 }],
    } as unknown as FarmState;
    const observation = buildObservation(state, { navCents: 0 });
    const row = observation.apiary?.[0];
    expect(row).toBeDefined();
    expect(row?.waterL).toBe(2);
    expect(row?.waterCapacityL).toBe(300);
    expect(row?.waterDrawLPerDay).toBe(4);
    expect(row?.waterCoverDays).toBe(0.5);
    expect(row?.waterHaulCostCents).toBeGreaterThan(0);
  });
});
