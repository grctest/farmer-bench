/** Acceptance regressions for the honey-bee entity-readiness fixes (HB-01..HB-13). */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { canonicalPollinationFactor } from '../../../src/farmbench/engine/agronomy-field-weather.ts';
import {
  FORAGE_DEARTH_GRACE_TICKS,
  splitGate,
} from '../../../src/farmbench/engine/apiary-gates.ts';
import {
  bloomBonusForField,
  FORAGE_DEARTH_FLOOR,
} from '../../../src/farmbench/engine/apiary-quality.ts';
import {
  apiaryAlerts,
  createApiarySystem,
  deriveWinterRisk,
  forageWeatherFactor,
  MITE_SEASONAL_GAIN,
  pollinationFactor,
  pollinationSensitivity,
  winterFeedRationKg,
} from '../../../src/farmbench/engine/bees.ts';
import { PHASES } from '../../../src/farmbench/engine/clock.ts';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import { createCropStand } from '../../../src/farmbench/engine/phenology.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import {
  assertApiaryContracts,
  assertStateInvariants,
} from '../../../src/farmbench/engine/state/invariants.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import {
  createSession,
  invokeTool,
} from '../../../src/farmbench/runner/dispatcher.ts';
import { manageApiaryContracts } from '../../../src/farmbench/tools/livestock/registry-apiary-contracts.ts';
import { manageBees } from '../../../src/farmbench/tools/livestock/registry-livestock.ts';
import { findTool } from '../../../src/farmbench/tools/registry.ts';

// @lat: [[unit-entity-readiness#Entity readiness tests#animals-honey-bees]]
const catalog = await loadCatalogBundle();

function dataOf(result: { data: unknown }): Record<string, unknown> {
  return typeof result.data === 'object' && result.data !== null
    ? (result.data as Record<string, unknown>)
    : {};
}

function established(): FarmState {
  const founded = manageBees(
    buildStartingState(catalog),
    { action: 'establish' },
    { catalog },
  );
  if (founded.code !== 'OK') throw new Error('establish failed');
  return founded.state;
}

function atDay(state: FarmState, day: number): FarmState {
  return {
    ...state,
    clock: {
      ...state.clock,
      day,
      ticks: (day - 1) * PHASES.length,
    },
  };
}

function withSplitLot(state: FarmState): FarmState {
  return {
    ...state,
    inventory: [
      {
        id: 'split-lot',
        productId: 'colony-split',
        quantity: 1,
        unit: 'colony',
        valueCents: 6_000,
      },
      ...state.inventory,
    ],
  };
}

function qualityRow(state: FarmState): {
  splitReady: boolean;
  splitBlockers: readonly string[];
  enablingTool: string | null;
  choreCount: number;
  geographyBasis: unknown;
  hiveValueCents?: number;
} {
  const tool = findTool('get_apiary_quality');
  if (tool === undefined) throw new Error('get_apiary_quality missing');
  const result = tool.invoke(state, {});
  const rows = (result.data as { colonies: readonly unknown[] }).colonies;
  return rows[0] as ReturnType<typeof qualityRow>;
}

describe('honey-bee entity-readiness fixes', () => {
  test('HB-01 harvest grades from persisted smoke taint and ignores caller labels', () => {
    const base = established();
    const evening: FarmState = {
      ...base,
      clock: { ...base.clock, phase: 'evening' as const },
      apiary: base.apiary.map((entry) => ({
        ...entry,
        colony: { ...entry.colony, honeyKg: 2 },
        smokeTaintPct: 60,
      })),
    };
    const honest = manageBees(evening, { action: 'harvest' }, { catalog });
    expect(honest.code).toBe('OK');
    expect(honest.data).toMatchObject({
      honeyGrade: 'processing',
      honeyGradeMultiplier: 0.4,
    });
    const forged = manageBees(
      evening,
      {
        action: 'harvest',
        moisturePct: 17,
        floralPurityPct: 98,
        smokeTaintPct: 0,
        crystallized: false,
      },
      { catalog },
    );
    expect(forged.data).toMatchObject({
      honeyGrade: 'processing',
      valueCents: dataOf(honest)['valueCents'],
      ignoredArgs: expect.arrayContaining([
        'moisturePct',
        'floralPurityPct',
        'smokeTaintPct',
        'crystallized',
      ]),
    });
  });

  test('HB-02 published split readiness is the handler gate', () => {
    const ready = atDay(
      withSplitLot({
        ...established(),
        apiary: established().apiary.map((entry) => ({
          ...entry,
          colony: {
            ...entry.colony,
            population: 12_000,
            healthPct: 90,
          },
          syrupReserveKg: 6,
        })),
      }),
      120,
    );
    const quality = qualityRow(ready);
    expect(quality.splitReady).toBe(true);
    expect(quality.splitBlockers).toEqual([]);
    const split = manageBees(
      ready,
      { action: 'split', colonyId: 'B-001', inventoryLotId: 'split-lot' },
      { catalog },
    );
    expect(split.code).toBe('OK');
    expect(split.state.apiary).toHaveLength(2);

    const unfed = atDay(
      {
        ...ready,
        apiary: ready.apiary.map((entry) => ({
          ...entry,
          syrupReserveKg: 0,
        })),
      },
      120,
    );
    const blockedQuality = qualityRow(unfed);
    expect(blockedQuality.splitReady).toBe(false);
    expect(blockedQuality.splitBlockers).toContain(
      'syrup reserve is below 5 kg',
    );
    const blocked = manageBees(
      unfed,
      { action: 'split', colonyId: 'B-001', inventoryLotId: 'split-lot' },
      { catalog },
    );
    expect(blocked.code).toBe('SPLIT_NOT_READY');
    expect(blocked.data).toMatchObject({
      splitBlockers: blockedQuality.splitBlockers,
      syrupReserveKg: 0,
    });
    expect(blocked.state.apiary).toHaveLength(1);
    expect(blocked.state.inventory[0]?.quantity).toBe(1);

    const late = atDay(ready, 355);
    expect(
      splitGate(late.apiary[0] as FarmState['apiary'][number], late.clock.ticks)
        .ready,
    ).toBe(false);
    const unhealthy = {
      ...ready,
      apiary: ready.apiary.map((entry) => ({
        ...entry,
        colony: { ...entry.colony, healthPct: 40 },
      })),
    };
    expect(
      splitGate(
        unhealthy.apiary[0] as FarmState['apiary'][number],
        unhealthy.clock.ticks,
      ).blockers,
    ).toContain('colony health is below 50%');
  });

  test('HB-03 split and establish share a monotonic colony-id high-water mark', () => {
    let state = established();
    for (let index = 0; index < 2; index += 1) {
      state = {
        ...state,
        finance: { ...state.finance, cashCents: 1_000_000 },
      };
      const next = manageBees(state, { action: 'establish' }, { catalog });
      if (next.code !== 'OK') throw new Error('establish failed');
      state = next.state;
    }
    expect(state.apiary.map((entry) => entry.colony.id)).toEqual([
      'B-001',
      'B-002',
      'B-003',
    ]);
    const afterLoss: FarmState = {
      ...state,
      apiary: state.apiary.filter((entry) => entry.colony.id !== 'B-003'),
    };
    const splittable = atDay(
      withSplitLot({
        ...afterLoss,
        apiary: afterLoss.apiary.map((entry) => ({
          ...entry,
          colony: {
            ...entry.colony,
            population: 20_000,
            healthPct: 80,
          },
          syrupReserveKg: 10,
        })),
      }),
      120,
    );
    const split = manageBees(
      splittable,
      { action: 'split', colonyId: 'B-001', inventoryLotId: 'split-lot' },
      { catalog },
    );
    expect(split.code).toBe('OK');
    expect(dataOf(split)['daughterColonyId']).toBe('B-004');
    expect(split.state.extendedSystems?.apiaryColonyHighWater).toBe(4);
    const next = manageBees(
      {
        ...split.state,
        finance: { ...split.state.finance, cashCents: 1_000_000 },
      },
      { action: 'establish', colonyId: 'B-003' },
      { catalog },
    );
    expect(next.code).toBe('OK');
    expect(next.state.apiary.at(-1)?.colony.id).toBe('B-005');
    expect(() => assertStateInvariants(next.state)).not.toThrow();
  });

  test('HB-04 direct-charge chores are counted and published in capacity', () => {
    const base = established();
    const state: FarmState = {
      ...base,
      inventory: [
        {
          id: 'syrup-lot',
          productId: 'sugar-syrup',
          quantity: 20,
          unit: 'kg',
          valueCents: 2_400,
        },
      ],
    };
    const fed = manageBees(
      state,
      {
        action: 'feed',
        colonyId: 'B-001',
        inventoryLotId: 'syrup-lot',
        quantityKg: 1,
      },
      { catalog },
    );
    expect(fed.code).toBe('OK');
    expect(fed.data).toMatchObject({
      directCharge: true,
      choreCount: 1,
      choreCapacityBound: false,
    });
    expect(fed.state.apiary[0]?.choreCount).toBe(1);
    const tool = findTool('get_action_capacity');
    if (tool === undefined) throw new Error('get_action_capacity missing');
    const capacity = tool.invoke(fed.state, {});
    expect(capacity.data).toMatchObject({
      apiaryChoreCapacity: {
        directCharge: true,
        choresThisPhaseByColony: { 'B-001': 1 },
      },
    });
    const quality = qualityRow(fed.state);
    expect(quality.choreCount).toBe(1);
  });

  test('HB-05 canonical pollination uses the shared forage-weather helper', () => {
    const inputs = {
      cropId: 'canola',
      effectiveHives: 8,
      acres: 4,
      tMinC: 14,
      tMaxC: 26,
      windMs: 2,
      precipMm: 1,
    };
    expect(canonicalPollinationFactor(inputs)).toBe(
      pollinationFactor({
        cropId: inputs.cropId,
        effectiveHives: inputs.effectiveHives,
        acres: inputs.acres,
        forageWeather: forageWeatherFactor({
          precipMm: inputs.precipMm,
          tMinC: inputs.tMinC,
          tMaxC: inputs.tMaxC,
          windMs: inputs.windMs,
        }),
      }),
    );
    expect(canonicalPollinationFactor(inputs)).toBeGreaterThanOrEqual(0.925);
    expect(canonicalPollinationFactor(inputs)).toBeLessThanOrEqual(1.075);
  });

  test('HB-06 siting geography is derived from landscape truth, not caller labels', () => {
    const base = established();
    const forged = manageBees(
      base,
      {
        action: 'place',
        colonyId: 'B-001',
        site: 'near_bloom',
        distanceToBloomKm: 0,
        waterDistanceKm: 0,
        shadePct: 100,
        windbreak: true,
      },
      { catalog },
    );
    expect(forged.code).toBe('OK');
    expect(forged.data).toMatchObject({
      geographyFactor: 1,
      placementFactor: 1.15,
      ignoredArgs: expect.arrayContaining([
        'distanceToBloomKm',
        'waterDistanceKm',
        'shadePct',
        'windbreak',
      ]),
    });
    expect(forged.state.apiary[0]?.geographyBasis).toMatchObject({
      source: 'catalog_default',
      distanceToBloomKm: 0,
      windbreak: false,
    });

    const fieldId = base.fields[0]?.id ?? '';
    const field = base.fields[0];
    const stand = createCropStand({
      cropId: 'canola',
      baseTempC: 10,
      gddTarget: 100,
      plantingDay: 60,
      plantingYear: 0,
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
    const linked = manageBees(
      {
        ...base,
        fields: base.fields.map((candidate) =>
          candidate.id === fieldId
            ? {
                ...candidate,
                cropStand: { ...stand, stage: 'flowering' as const },
              }
            : candidate,
        ),
        apiarySeams: [
          {
            colonyId: 'B-001',
            fieldId,
            waterCheckPassed: true,
            standPlanId: 'STAND-1',
          },
        ],
      },
      {
        action: 'place',
        colonyId: 'B-001',
        site: 'near_bloom',
        distanceToBloomKm: 5,
      },
      { catalog },
    );
    expect(linked.code).toBe('OK');
    expect(linked.state.apiary[0]?.geographyBasis).toMatchObject({
      source: 'landscape_seam',
      distanceToBloomKm: 0,
      waterDistanceKm: 0,
      windbreak: true,
    });
    expect(linked.data).toMatchObject({ ignoredArgs: ['distanceToBloomKm'] });
    expect(field).toBeDefined();
  });

  test('HB-07 crop pollination sensitivity matches the published vector', () => {
    expect(pollinationSensitivity('canola')).toBe(0.5);
    expect(pollinationSensitivity('sunflower')).toBe(0.5);
    expect(pollinationSensitivity('potato')).toBe(0);
    expect(pollinationSensitivity('alfalfa')).toBe(0.5);
    expect(pollinationSensitivity('pumpkin')).toBe(1);
    expect(pollinationSensitivity('corn')).toBe(0);
    expect(
      pollinationFactor({
        cropId: 'canola',
        effectiveHives: 4,
        acres: 2,
        forageWeather: 1,
      }),
    ).toBeLessThanOrEqual(1.075);
    expect(
      pollinationFactor({
        cropId: 'corn',
        effectiveHives: 0,
        acres: 2,
        forageWeather: 1,
      }),
    ).toBe(1);
  });

  test('HB-08 treatment applies catalog efficacy synchronously and ignores caller doses', () => {
    const base = atDay(established(), 42);
    const state: FarmState = {
      ...base,
      apiary: base.apiary.map((entry) => ({
        ...entry,
        colony: { ...entry.colony, miteLevel: 0.4, honeyKg: 0 },
      })),
      inventory: [
        {
          id: 'mite-lot',
          productId: 'mite-treatment',
          quantity: 2,
          unit: 'colony-treatment',
          valueCents: 1_600,
        },
      ],
    };
    const treated = manageBees(
      state,
      { action: 'treat', colonyId: 'B-001', inventoryLotId: 'mite-lot' },
      { catalog },
    );
    expect(treated.code).toBe('OK');
    expect(treated.data).toMatchObject({
      immediateEfficacyPct: 83,
      cumulativeEfficacyPct: 92,
      withdrawalDays: 56,
      treatmentDueDay: 84,
    });
    expect(dataOf(treated)['miteLevelAfterTreatment']).toBeCloseTo(0.068, 3);
    expect(treated.state.apiary[0]?.colony.miteLevel).toBeCloseTo(0.068, 3);
    expect(
      treated.state.apiary[0]?.miteTreatment?.immediateKnockdownApplied,
    ).toBe(true);

    const guardTool = findTool('get_bee_treatment_guard');
    if (guardTool === undefined) throw new Error('guard tool missing');
    const guard = guardTool.invoke(treated.state, { colonyId: 'B-001' });
    expect(guard.data).toMatchObject({ withdrawalDaysRemaining: 56 });

    const forged = manageBees(
      state,
      {
        action: 'treat',
        colonyId: 'B-001',
        inventoryLotId: 'mite-lot',
        efficacy: 0.1,
        withdrawalDays: 1,
      },
      { catalog },
    );
    expect(forged.data).toMatchObject({
      ignoredArgs: expect.arrayContaining(['efficacy', 'withdrawalDays']),
      miteLevelAfterTreatment: dataOf(treated)['miteLevelAfterTreatment'],
      withdrawalDays: 56,
    });
    const insideWithdrawal = manageBees(
      treated.state,
      { action: 'treat', colonyId: 'B-001', inventoryLotId: 'mite-lot' },
      { catalog },
    );
    expect(insideWithdrawal.code).toBe('TREATMENT_ACTIVE');
    expect(insideWithdrawal.state.inventory[0]?.quantity).toBe(1);
  });

  test('HB-09 a fresh forage cut is a dearth and eventually starves the colony', () => {
    expect(FORAGE_DEARTH_FLOOR).toBe(0.3);
    expect(
      bloomBonusForField({
        cropId: 'canola',
        hasStand: true,
        stage: 'flowering',
        cutOrdinal: 100,
        clockOrdinal: 120,
      }).nectarMultiplier,
    ).toBe(FORAGE_DEARTH_FLOOR);
    expect(
      bloomBonusForField({
        cropId: 'canola',
        hasStand: true,
        stage: 'flowering',
        cutOrdinal: 100,
        clockOrdinal: 146,
      }).nectarMultiplier,
    ).toBe(1.25);
    const starved = established().apiary[0] as NonNullable<
      FarmState['apiary'][number]
    >;
    expect(
      deriveWinterRisk({
        ...starved,
        forageDearthTicks: FORAGE_DEARTH_GRACE_TICKS + 1,
      }),
    ).toBe('medium');
    const alerted: FarmState = {
      ...established(),
      apiary: [
        {
          ...starved,
          forageDearthTicks: FORAGE_DEARTH_GRACE_TICKS + 1,
        },
      ],
    };
    expect(
      apiaryAlerts(alerted).some(
        (alert) => alert.id === 'apiary:starvation:B-001',
      ),
    ).toBe(true);
  });

  test('HB-11 caller fee is ignored and the state-derived offer fee is used', () => {
    const base = established();
    const offers = manageApiaryContracts(
      base,
      { action: 'offers' },
      { catalog },
    );
    const offer = (
      offers.data as {
        offers: readonly { offerId: string; feeCentsPerHive: number }[];
      }
    ).offers[0];
    if (offer === undefined) throw new Error('no pollination offer');
    const accepted = manageApiaryContracts(
      base,
      {
        action: 'accept_contract',
        offerId: offer.offerId,
        hiveCount: 1,
        feeCentsPerHive: 50_000,
      },
      { catalog },
    );
    expect(accepted.code).toBe('OK');
    expect(accepted.state.apiaryContracts?.[0]?.feeCentsPerHive).toBe(
      offer.feeCentsPerHive,
    );
    expect(() => assertStateInvariants(accepted.state)).not.toThrow();
  });

  test('HB-12 watering requires a finite positive volume within the cap', () => {
    const base = established();
    const depleted: FarmState = {
      ...base,
      apiary: base.apiary.map((entry) => ({
        ...entry,
        colony: { ...entry.colony, waterL: 0 },
      })),
    };
    const good = manageBees(
      depleted,
      { action: 'water', colonyId: 'B-001', quantityL: 4 },
      { catalog },
    );
    expect(good.code).toBe('OK');
    expect(dataOf(good)['newWaterL']).toBe(4);
    expect(dataOf(good)['costCents']).toBeGreaterThan(0);
    expect(dataOf(good)['waterHaulCostCents']).toBe(dataOf(good)['costCents']);
    for (const quantityL of [-100, 1e12, Number.NaN]) {
      const bad = manageBees(
        depleted,
        { action: 'water', colonyId: 'B-001', quantityL },
        { catalog },
      );
      expect(bad.code).toBe('VALIDATION_ERROR');
      expect(bad.state.apiary[0]?.colony.waterL).toBe(0);
    }
  });

  function floweringContractState(
    sprayOrder?: FarmState['workOrders'][number],
  ) {
    const base = buildStartingState(catalog);
    const fieldId = base.fields[0]?.id ?? '';
    const stand = createCropStand({
      cropId: 'pumpkin',
      baseTempC: 10,
      gddTarget: 100,
      plantingDay: 60,
      plantingYear: 0,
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
      ...base,
      apiary: [
        {
          colony: {
            id: 'B-001',
            healthPct: 100,
            population: 20_000,
            honeyKg: 5,
            miteLevel: 0.1,
          },
          valueCents: 25_000,
        },
      ],
      apiarySeams: [{ colonyId: 'B-001', fieldId }],
      fields: base.fields.map((field) =>
        field.id === fieldId
          ? {
              ...field,
              cropStand: {
                ...stand,
                gddAccrued: 100,
                stage: 'flowering' as const,
              },
            }
          : field,
      ),
      apiaryContracts: [
        {
          id: 'POLL-HB13',
          yearIndex: 0,
          startDay: 100,
          endDay: 101,
          feeCentsPerHive: 10_000,
          colonyIds: ['B-001'],
          acceptedYearIndex: 0,
          acceptedDay: 1,
          status: 'accepted' as const,
        },
      ],
      workOrders: sprayOrder === undefined ? [] : [sprayOrder],
    } satisfies FarmState;
  }

  function settleContract(state: FarmState, day: number): FarmState {
    return createApiarySystem(catalog.apiary).run(state, {
      completedClock: {
        yearIndex: 0,
        day,
        phase: 'night' as const,
        ticks: (day - 1) * PHASES.length + 3,
      },
      seed: 'hb13-settlement',
    });
  }

  test('HB-13 fee dock follows persisted bloom spray during the rental window', () => {
    const clean = settleContract(floweringContractState(), 101);
    const cleanContract = clean.apiaryContracts?.[0];
    expect(cleanContract).toMatchObject({
      status: 'settled',
      settlementKind: 'delivery',
      fulfilledColonies: 1,
      beekeeperFeeDockShare: 0,
      bloomSpray: false,
    });
    expect(cleanContract?.settlementCents).toBe(
      Math.round(10_000 * 1 * (cleanContract?.feeFactor ?? 0)),
    );

    const sprayOrder = {
      id: 'WO-SPRAY-HB13',
      operation: 'spray',
      fieldId: floweringContractState().fields[0]?.id ?? '',
      acres: 10,
      enterpriseId: 'field',
      machineId: null,
      operatorId: null,
      priority: 0,
      createdTick: 99 * PHASES.length,
      dueDay: 100,
      status: 'complete',
      progressPct: 100,
      totalDistanceKm: 0,
      remainingDistanceKm: 0,
      areaRateAcH: 1,
      startedTick: 99 * PHASES.length,
      lastProgressTick: 100 * PHASES.length,
      pausedReason: null,
      pausedDay: null,
      pausedYearIndex: null,
      effectData: {
        kind: 'spray_field',
        productId: 'insecticide',
        rateLPerAcre: 1,
      },
    } as unknown as FarmState['workOrders'][number];
    const sprayed = settleContract(floweringContractState(sprayOrder), 101);
    const sprayedContract = sprayed.apiaryContracts?.[0];
    expect(sprayedContract).toMatchObject({
      settlementKind: 'delivery',
      beekeeperFeeDockShare: 0.25,
      bloomSpray: true,
      sprayOrderId: 'WO-SPRAY-HB13',
    });
    expect(sprayedContract?.settlementCents).toBeLessThan(
      cleanContract?.settlementCents ?? 0,
    );
    expect(sprayedContract?.deliveryBasis).toContain('WO-SPRAY-HB13');
    expect(() => assertStateInvariants(sprayed)).not.toThrow();
  });
});

describe('honey-bee entity-readiness remediation (F-01..F-08)', () => {
  function withWorker(
    state: FarmState,
    workerId = 'W-BEE',
    patch: Record<string, unknown> = {},
  ): FarmState {
    return {
      ...state,
      labour: {
        workers: [
          {
            id: workerId,
            role: 'livestock',
            skill: 2,
            hourlyWageCents: 2_000,
            shiftHours: 8,
            fatigue: 0,
            payAccruedCents: 0,
            employed: true,
            ...patch,
          },
        ],
        wagesPayableCents: 0,
      },
    };
  }

  function withSyrup(state: FarmState, quantity: number): FarmState {
    return {
      ...state,
      inventory: [
        {
          id: 'syrup-lot',
          productId: 'sugar-syrup',
          quantity,
          unit: 'kg',
          valueCents: quantity * 120,
        },
        ...state.inventory,
      ],
    };
  }

  test('F-01 bee chores bind worker capacity and block once shift hours are spent', () => {
    const base = withSyrup(withWorker(established()), 40);
    let state = base;
    let lastCode = '';
    let lastState = base;
    for (let index = 1; index <= 9; index += 1) {
      const fed = manageBees(
        state,
        {
          action: 'feed',
          colonyId: 'B-001',
          inventoryLotId: 'syrup-lot',
          quantityKg: 1,
        },
        { catalog },
      );
      lastCode = fed.code;
      lastState = fed.state;
      if (index <= 8) {
        expect(fed.code).toBe('OK');
        expect(dataOf(fed)['workerId']).toBe('W-BEE');
        expect(dataOf(fed)['workerHours']).toBe(1);
        state = fed.state;
      }
    }
    expect(lastCode).toBe('WORKER_UNAVAILABLE');
    expect(lastState).toBe(state);
    expect(lastState.workerSeams?.[0]?.choreHoursToday).toBe(8);

    const secondWorker: FarmState = {
      ...state,
      labour: {
        ...state.labour,
        workers: [
          ...(state.labour?.workers ?? []),
          {
            id: 'W-BEE-2',
            role: 'livestock',
            skill: 2,
            hourlyWageCents: 2_000,
            shiftHours: 8,
            fatigue: 0,
            payAccruedCents: 0,
            employed: true,
          },
        ],
      },
    };
    const recovered = manageBees(
      secondWorker,
      {
        action: 'feed',
        colonyId: 'B-001',
        inventoryLotId: 'syrup-lot',
        quantityKg: 1,
      },
      { catalog },
    );
    expect(recovered.code).toBe('OK');
    expect(dataOf(recovered)['workerId']).toBe('W-BEE-2');
  });

  test('F-02 buy_livestock admits bees through schema validation and redirects to the apiary', async () => {
    const session = createSession(await createRun({ seed: 'hb-f02' }));
    const bees = await invokeTool(session, 'buy_livestock', {
      species: 'bees',
      head: 1,
    });
    expect(bees.code).toBe('USE_APIARY_TOOL');
    expect(bees.data).toMatchObject({
      enablingTool: 'manage_bees action=establish',
    });
    const layer = await invokeTool(session, 'buy_livestock', {
      species: 'layer',
      head: 1,
    });
    expect(layer.code).toBe('OK');
  });

  test('F-03 catalog winter feed target is the authoritative ration basis', () => {
    expect(catalog.apiary.colony.winter_feed_target_kg).toBe(27.22);
    expect(winterFeedRationKg(15)).toBe(15);
    const base = withSyrup(established(), 5);
    const fed = manageBees(
      base,
      {
        action: 'feed',
        colonyId: 'B-001',
        inventoryLotId: 'syrup-lot',
        quantityKg: 2,
      },
      { catalog },
    );
    expect(fed.code).toBe('OK');
    expect(dataOf(fed)['winterRationKg']).toBe(27.22);
  });

  test('F-04 get_apiary_quality publishes the effective seasonal mite growth', () => {
    const state = atDay(established(), 190);
    const tool = findTool('get_apiary_quality');
    if (tool === undefined) throw new Error('get_apiary_quality missing');
    const result = tool.invoke(state, {});
    const row = (
      result.data as {
        colonies: readonly {
          varroaSeasonFactor: number;
          miteDynamics: {
            catalogDailyMiteGrowth: number;
            seasonalGain: number;
            effectiveDailyMiteGrowth: number;
          };
        }[];
      }
    ).colonies[0];
    expect(row).toBeDefined();
    expect(row?.miteDynamics.catalogDailyMiteGrowth).toBeCloseTo(0.001, 5);
    expect(row?.miteDynamics.seasonalGain).toBe(MITE_SEASONAL_GAIN);
    expect(row?.miteDynamics.effectiveDailyMiteGrowth).toBeCloseTo(
      0.001 * MITE_SEASONAL_GAIN * (row?.varroaSeasonFactor ?? 0),
      4,
    );
    expect(row?.miteDynamics.effectiveDailyMiteGrowth).toBeGreaterThan(0.001);
  });

  test('F-05 apiary capability failures return dedicated codes', () => {
    const base = withSyrup(established(), 20);
    const inactive: FarmState = {
      ...base,
      apiary: base.apiary.map((entry) => ({
        ...entry,
        colony: { ...entry.colony, population: 0 },
      })),
    };
    expect(
      manageBees(
        inactive,
        {
          action: 'feed',
          colonyId: 'B-001',
          inventoryLotId: 'syrup-lot',
          quantityKg: 1,
        },
        { catalog },
      ).code,
    ).toBe('COLONY_INACTIVE');

    const queenright = base;
    expect(
      manageBees(
        queenright,
        { action: 'requeen', colonyId: 'B-001', inventoryLotId: 'queen-lot' },
        { catalog },
      ).code,
    ).toBe('COLONY_NOT_QUEENLESS');

    const earlySplit = withSplitLot(base);
    const blocked = manageBees(
      earlySplit,
      { action: 'split', colonyId: 'B-001', inventoryLotId: 'split-lot' },
      { catalog },
    );
    expect(blocked.code).toBe('SPLIT_NOT_READY');
    expect(
      (dataOf(blocked)['splitBlockers'] as readonly string[] | undefined)?.some(
        (blocker) => blocker.includes('too early'),
      ),
    ).toBe(true);
  });

  test('F-06 assertApiaryContracts is exported from the invariants hub', () => {
    expect(typeof assertApiaryContracts).toBe('function');
  });

  test('F-07 splitGate enforces an early-season nectar window bound', () => {
    const base = withSplitLot(established());
    const ready = atDay(
      {
        ...base,
        apiary: base.apiary.map((colonyEntry) => ({
          ...colonyEntry,
          colony: { ...colonyEntry.colony, population: 12_000, healthPct: 90 },
          syrupReserveKg: 6,
        })),
      },
      30,
    );
    const entry = ready.apiary[0] as FarmState['apiary'][number];
    const early = splitGate(entry, ready.clock.ticks, {
      requeening_recovery_days: 25,
      nectar_season_start_day: 60,
    });
    expect(early.ready).toBe(false);
    expect(
      early.blockers.some((blocker) => blocker.includes('too early')),
    ).toBe(true);
    const inSeason = splitGate(
      { ...entry, lastSplitTick: undefined },
      atDay(ready, 120).clock.ticks,
      { requeening_recovery_days: 25, nectar_season_start_day: 60 },
    );
    expect(inSeason.ready).toBe(true);
    const handlerEarly = manageBees(
      ready,
      { action: 'split', colonyId: 'B-001', inventoryLotId: 'split-lot' },
      { catalog },
    );
    expect(handlerEarly.code).toBe('SPLIT_NOT_READY');
    const handlerInSeason = manageBees(
      atDay(ready, 120),
      { action: 'split', colonyId: 'B-001', inventoryLotId: 'split-lot' },
      { catalog },
    );
    expect(handlerInSeason.code).toBe('OK');
  });

  test('F-08 hive valuation basis is published and tick does not double-count', () => {
    const founded = manageBees(
      buildStartingState(catalog),
      { action: 'establish' },
      { catalog },
    );
    expect(founded.code).toBe('OK');
    expect(dataOf(founded)).toMatchObject({
      hivePurchaseCents: 25_000,
      hiveValueCents: 20_000,
      hiveValuationBasis: 'health-weighted',
    });
    const ticked = createApiarySystem(catalog.apiary).run(founded.state, {
      completedClock: {
        yearIndex: 0,
        day: 1,
        phase: 'night' as const,
        ticks: 3,
      },
      seed: 'hb-f08',
    });
    const row = qualityRow(ticked);
    expect(row.hiveValueCents).toBeGreaterThan(19_000);
    expect(row.hiveValueCents).toBeLessThan(25_000);
  });

  test('a dead-colony accepted contract settles booking-only without minting a delivery fee', () => {
    const base = established();
    const dead: FarmState = {
      ...base,
      apiary: base.apiary.map((entry) => ({
        ...entry,
        colony: { ...entry.colony, population: 0 },
      })),
      apiaryContracts: [
        {
          id: 'POLL-DEAD',
          yearIndex: 0,
          startDay: 100,
          endDay: 101,
          feeCentsPerHive: 10_000,
          colonyIds: ['B-001'],
          acceptedYearIndex: 0,
          acceptedDay: 1,
          status: 'accepted' as const,
        },
      ],
    };
    const settled = createApiarySystem(catalog.apiary).run(dead, {
      completedClock: {
        yearIndex: 0,
        day: 101,
        phase: 'night' as const,
        ticks: 100 * PHASES.length + 3,
      },
      seed: 'hb-dead-contract',
    });
    const contract = settled.apiaryContracts?.[0];
    expect(contract).toMatchObject({
      status: 'settled',
      settlementKind: 'booking',
      fulfilledColonies: 0,
    });
    expect(contract?.settlementCents).toBe(Math.round(10_000 * 0.25));
  });

  test('HB-14 withdrawal and mite-treatment split guards stay distinct', () => {
    const ready = atDay(
      withSplitLot({
        ...established(),
        apiary: established().apiary.map((entry) => ({
          ...entry,
          colony: { ...entry.colony, population: 20_000, healthPct: 90 },
          syrupReserveKg: 10,
        })),
      }),
      120,
    );
    const withdrawn: FarmState = {
      ...ready,
      apiary: ready.apiary.map((entry) => ({
        ...entry,
        honeyWithdrawalUntilTick: ready.clock.ticks + 40,
      })),
    };
    const withdrawnResult = manageBees(
      withdrawn,
      { action: 'split', colonyId: 'B-001', inventoryLotId: 'split-lot' },
      { catalog },
    );
    expect(withdrawnResult.code).toBe('SPLIT_NOT_READY');
    expect(dataOf(withdrawnResult)['splitBlockers']).toContain(
      'colony is inside a treatment withdrawal',
    );
    expect(withdrawnResult.state).toBe(withdrawn);

    const treated: FarmState = {
      ...ready,
      apiary: ready.apiary.map((entry) => ({
        ...entry,
        miteTreatment: {
          startedAtTick: ready.clock.ticks,
          startingMiteLevel: entry.colony.miteLevel,
          accumulatedMiteGrowth: 0,
          immediateKnockdownApplied: true,
        },
      })),
    };
    const treatedResult = manageBees(
      treated,
      { action: 'split', colonyId: 'B-001', inventoryLotId: 'split-lot' },
      { catalog },
    );
    expect(treatedResult.code).toBe('LABEL_VIOLATION');
    expect(dataOf(treatedResult)['reason']).toBe(
      'cannot split a colony during mite treatment',
    );
    expect(treatedResult.state).toBe(treated);
  });

  test('HB-15 split recovery blocker names its completion day and reopens on it', () => {
    const ready = atDay(
      withSplitLot({
        ...established(),
        apiary: established().apiary.map((entry) => ({
          ...entry,
          colony: { ...entry.colony, population: 20_000, healthPct: 90 },
          syrupReserveKg: 10,
        })),
      }),
      120,
    );
    const split = manageBees(
      ready,
      { action: 'split', colonyId: 'B-001', inventoryLotId: 'split-lot' },
      { catalog },
    );
    expect(split.code).toBe('OK');
    const parent = split.state.apiary.find(
      (entry) => entry.colony.id === 'B-001',
    );
    expect(parent?.lastSplitTick).toBe(ready.clock.ticks + 25 * 4);
    const blocked = manageBees(
      split.state,
      { action: 'split', colonyId: 'B-001', inventoryLotId: 'split-lot' },
      { catalog },
    );
    expect(blocked.code).toBe('SPLIT_NOT_READY');
    const blockers = (dataOf(blocked)['splitBlockers'] ??
      []) as readonly string[];
    expect(blockers).toContain('split recovery completes on day 145');
    expect(blockers.some((blocker) => blocker.includes('until day'))).toBe(
      false,
    );
    expect(
      splitGate(
        parent as FarmState['apiary'][number],
        ready.clock.ticks + 25 * 4,
        {
          requeening_recovery_days: 25,
          nectar_season_start_day: 60,
        },
      ).ready,
    ).toBe(true);
  });

  test('HB-16 read paths and handler agree on the catalog recovery window', () => {
    const longerWindowCatalog = {
      ...catalog,
      apiary: {
        ...catalog.apiary,
        colony: { ...catalog.apiary.colony, requeening_recovery_days: 40 },
      },
    };
    const ready = atDay(
      withSplitLot({
        ...established(),
        apiary: established().apiary.map((entry) => ({
          ...entry,
          colony: { ...entry.colony, population: 20_000, healthPct: 90 },
          syrupReserveKg: 10,
        })),
      }),
      120,
    );
    const split = manageBees(
      ready,
      { action: 'split', colonyId: 'B-001', inventoryLotId: 'split-lot' },
      { catalog: longerWindowCatalog },
    );
    expect(split.code).toBe('OK');
    const parent = split.state.apiary.find(
      (entry) => entry.colony.id === 'B-001',
    );
    expect(parent?.lastSplitTick).toBe(ready.clock.ticks + 40 * 4);
    const withinWindow = atDay(split.state, 150);
    expect(
      apiaryAlerts(withinWindow, longerWindowCatalog.apiary.colony).some(
        (alert) => alert.id === 'apiary:split:B-001',
      ),
    ).toBe(false);
    const handlerWithin = manageBees(
      withinWindow,
      { action: 'split', colonyId: 'B-001', inventoryLotId: 'split-lot' },
      { catalog: longerWindowCatalog },
    );
    expect(handlerWithin.code).toBe('SPLIT_NOT_READY');
    expect(dataOf(handlerWithin)['splitBlockers']).toContain(
      'split recovery completes on day 160',
    );
    const afterWindow = atDay(split.state, 161);
    expect(
      apiaryAlerts(afterWindow, longerWindowCatalog.apiary.colony).some(
        (alert) => alert.id === 'apiary:split:B-001',
      ),
    ).toBe(true);
  });
});
