/**
 * Wave A observation contract: the settlement-derived field explain block
 * (P-02-1) and provisional pest labelling with post-spray resistance
 * feedback (P-02-5).
 */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { fieldMoaResistance } from '../../../src/farmbench/engine/agronomy.ts';
import { canonicalPollinationFactor } from '../../../src/farmbench/engine/agronomy-field-weather.ts';
import {
  activePollinationContractColonyIds,
  effectiveHives,
  rentedHivesForField,
} from '../../../src/farmbench/engine/bees.ts';
import { applyCropWorkOrderCompletion } from '../../../src/farmbench/engine/crop-completion.ts';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import { buildObservation } from '../../../src/farmbench/engine/observe.ts';
import {
  PROVISIONAL_PEST_LABEL,
  pestForecastAlerts,
  pestProfileDisclosure,
} from '../../../src/farmbench/engine/observe-alerts.ts';
import {
  PEST_PROFILES,
  pestObservationAlerts,
} from '../../../src/farmbench/engine/pests.ts';
import {
  type CropStand,
  createCropStand,
} from '../../../src/farmbench/engine/phenology.ts';
import type { WorkOrderState } from '../../../src/farmbench/engine/scheduler/work-orders.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import { dailyWeather } from '../../../src/farmbench/engine/weather.ts';
import { applyObservability } from '../../../src/farmbench/runner/observability.ts';

// @lat: [[unit-engine#Engine unit tests#enh-wave-a-explain-pest-labels]]
const catalog = await loadCatalogBundle();
const SEED = '1';

async function fixture(): Promise<{
  state: FarmState;
  field: FarmState['fields'][number];
}> {
  const run = await createRun({ seed: SEED, catalog });
  const field = run.state.fields[0];
  if (field === undefined) throw new Error('missing starting field');
  return { state: run.state, field };
}

function standFor(
  cropId: string,
  overrides: Partial<CropStand> = {},
): CropStand {
  const crop = catalog.crops.crops.find((candidate) => candidate.id === cropId);
  const gddTarget = crop?.gdd.to_maturity_c_days ?? 1_000;
  const yieldUnit = crop?.yield_ceiling?.unit.split('/')[0] ?? 'bu';
  return {
    ...createCropStand({
      cropId,
      baseTempC: crop?.gdd.base_c ?? 10,
      gddTarget,
      plantingDay: 90,
      plantingYear: 0,
      populationFactor: 1,
      seedQuality: 1,
      soilClassMultiplier: 1,
      plantingFitness: 1,
      yieldPotentialPerAcre: crop?.yield_ceiling?.quantity ?? 50,
      yieldUnit,
      valuation: {
        kind: 'annual',
        referencePriceCentsPerUnit: crop?.base_price?.amount_cents ?? 500,
        harvestCostCentsPerUnit: 0,
        expectedCutsPerYear: 1,
        standLifeYears: 1,
        establishmentCostCentsPerAcre: 0,
      },
    }),
    stage: 'mature',
    gddAccrued: gddTarget,
    biologicalYieldPerAcre: crop?.yield_ceiling?.quantity ?? 50,
    ...overrides,
  };
}

function orderFor(
  state: FarmState,
  fieldId: string,
  cropId: string,
): WorkOrderState {
  return {
    id: `WO-${cropId}-HARVEST`,
    operation: 'harvest',
    fieldId,
    acres: state.fields.find((field) => field.id === fieldId)?.acres ?? 0,
    machineId: null,
    operatorId: null,
    priority: 0,
    createdTick: state.clock.ticks,
    dueDay: null,
    status: 'complete',
    progressPct: 100,
    totalDistanceKm: 0,
    remainingDistanceKm: 0,
    areaRateAcH: 0,
    startedTick: state.clock.ticks,
    lastProgressTick: state.clock.ticks,
    pausedReason: null,
    pausedDay: null,
    pausedYearIndex: null,
    effectData: { kind: 'harvest_crop', cropId },
  };
}

function sprayOrder(
  state: FarmState,
  fieldId: string,
  id: string,
): WorkOrderState {
  return {
    ...orderFor(state, fieldId, 'corn'),
    id,
    operation: 'spray',
    effectData: {
      kind: 'spray_field',
      productId: 'test-herbicide',
      rateLPerAcre: 1,
    },
  };
}

function withStand(
  state: FarmState,
  field: FarmState['fields'][number],
  stand: CropStand,
  extra: Partial<FarmState['fields'][number]> = {},
): FarmState {
  return {
    ...state,
    fields: [
      { ...field, cropStand: stand, ...extra },
      ...state.fields.slice(1),
    ],
  };
}

describe('P-02-1 field explain block', () => {
  test('moisture, test weight and field-side damage equal the settled lot', async () => {
    const { state, field } = await fixture();
    const planted = withStand(state, field, standFor('corn'));
    const observation = buildObservation(planted, { seed: SEED });
    const explain = observation.fields.find(
      (row) => row.id === field.id,
    )?.explain;
    expect(explain).toBeDefined();

    const completed = applyCropWorkOrderCompletion(
      planted,
      orderFor(planted, field.id, 'corn'),
      catalog.crops,
      { ...planted.clock, phase: 'afternoon' },
      catalog.grainHandling,
      SEED,
    );
    const lot = completed.inventory.at(-1);
    expect(lot?.productId).toBe('corn');
    const report = lot?.harvestReport;
    expect(report).toBeDefined();

    // The explain block publishes the same numbers settlement wrote.
    expect(explain?.qualitySplit.moisturePct).toBe(lot?.moisturePct ?? null);
    expect(explain?.qualitySplit.testWeight).toBe(lot?.testWeight ?? null);
    const settledDamage =
      Math.round(
        (1 -
          (report?.harvestedYieldPerAcre ?? 0) /
            Math.max(1e-9, report?.biologicalYieldPerAcre ?? 0)) *
          1000,
      ) / 10;
    expect(explain?.qualitySplit.damagePct).toBe(settledDamage);
  });

  test('pollination equals the settlement pollination helper', async () => {
    const { state, field } = await fixture();
    const planted = withStand(state, field, standFor('soybean'));
    const observation = buildObservation(planted, { seed: SEED });
    const explain = observation.fields.find(
      (row) => row.id === field.id,
    )?.explain;
    expect(explain?.pollinationPct).toBeDefined();

    const harvestWeather = dailyWeather(SEED, planted.clock.day);
    const foragingIds = activePollinationContractColonyIds(
      planted.apiaryContracts,
      planted.clock.yearIndex,
      planted.clock.day,
    );
    const expected = canonicalPollinationFactor({
      cropId: 'soybean',
      effectiveHives:
        effectiveHives(planted.apiary, foragingIds) +
        rentedHivesForField(
          planted,
          field.id,
          planted.clock.yearIndex,
          planted.clock.day,
        ),
      acres: field.acres,
      tMinC: harvestWeather.tMinC,
      tMaxC: harvestWeather.tMaxC,
      windMs: harvestWeather.windMs,
      precipMm: harvestWeather.precipMm,
    });
    expect(explain?.pollinationPct).toBe(Math.round(expected * 10000) / 100);
  });

  test('degree-day bands are advisory-only and bounded', async () => {
    const { state, field } = await fixture();
    const planted = withStand(
      state,
      field,
      standFor('corn', { gddAccrued: 400 }),
    );
    const observation = buildObservation(planted, { seed: SEED });
    const explain = observation.fields.find(
      (row) => row.id === field.id,
    )?.explain;
    expect(explain).toBeDefined();
    expect(explain?.yieldLimiters.length).toBeLessThanOrEqual(8);
    const rootworm = explain?.yieldLimiters.find((row) =>
      row.factor.startsWith('corn_rootworm-degree-day-band'),
    );
    expect(rootworm).toBeDefined();
    expect(rootworm?.advisoryOnly).toBe(true);
    expect(rootworm?.source).toContain('550 DD');
    for (const row of explain?.yieldLimiters ?? []) {
      if (row.factor.endsWith('-degree-day-band')) {
        expect(row.advisoryOnly, row.factor).toBe(true);
      }
    }
  });

  test('explain stays inside the field record through observability transforms', async () => {
    const { state, field } = await fixture();
    const planted = withStand(state, field, standFor('corn'));
    const observation = buildObservation(planted, { seed: SEED });
    const noisy = applyObservability(observation, {
      level: 'noisy',
      seed: 'observability',
    });
    expect(
      (noisy as unknown as Record<string, unknown>)['explain'],
    ).toBeUndefined();
    for (const row of noisy.fields) {
      if (row.id !== field.id) continue;
      expect(row.explain).toEqual(
        observation.fields.find((entry) => entry.id === field.id)?.explain,
      );
    }
    const missing = applyObservability(observation, {
      level: 'missing',
      seed: 'observability',
    });
    expect(missing.observability?.level).toBe('missing');
    for (const row of missing.fields) {
      expect(row.explain === undefined || typeof row.explain === 'object').toBe(
        true,
      );
    }
  });
});

describe('P-02-5 provisional pest labels', () => {
  test('every provisional profile discloses its label wherever it is published', () => {
    for (const profile of Object.values(PEST_PROFILES)) {
      const disclosure = pestProfileDisclosure(profile);
      expect(disclosure.provisional).toBe(profile.provisional === true);
      if (profile.provisional === true) {
        expect(disclosure.label).toBe(PROVISIONAL_PEST_LABEL);
      } else {
        expect(disclosure.label).toBeUndefined();
      }
    }
  });

  test('the field pest desk labels a provisional profile and never settles it', async () => {
    const { state, field } = await fixture();
    const scouted = withStand(
      state,
      field,
      standFor('potato', {
        stage: 'emergence',
        gddAccrued: 50,
      }),
      {
        cropStand: standFor('potato', { stage: 'emergence', gddAccrued: 50 }),
        scoutingHistory: [
          {
            id: 'SCOUT-F-001-1-1-1',
            yearIndex: state.clock.yearIndex,
            day: state.clock.day,
            focus: 'pest' as const,
            pressure: 0.8,
            uncertainty: 0.08,
            source: 'walk' as const,
          },
        ],
      },
    );
    const observation = buildObservation(scouted, { seed: SEED });
    const read = observation.fields.find(
      (row) => row.id === field.id,
    )?.pestPressure;
    expect(read).toBeDefined();
    expect(read?.provisional).toBe(true);
    expect(read?.label).toBe(PROVISIONAL_PEST_LABEL);
    expect(read?.settlementInput).toBe(false);
    expect(read?.basis).toBe('advisory-projection');
    // The settlement-facing alert path excludes provisional profiles, so a
    // provisional-only stage produces no pest alert at all.
    const alerts = pestObservationAlerts(scouted);
    for (const alert of alerts) {
      const profile = Object.values(PEST_PROFILES).find((candidate) =>
        alert.message.startsWith(candidate.name),
      );
      if (profile?.provisional === true) {
        expect(alert.message).toContain(PROVISIONAL_PEST_LABEL);
      }
    }
  });

  test('forecast alerts never present a provisional profile without its label', async () => {
    const { state, field } = await fixture();
    for (let offset = 0; offset < 30; offset += 1) {
      const day = ((state.clock.day + offset - 1) % 365) + 1;
      const scouted = withStand(
        {
          ...state,
          clock: { ...state.clock, day },
        },
        field,
        standFor('potato', { stage: 'emergence', gddAccrued: 120 }),
      );
      for (const alert of pestForecastAlerts(scouted, SEED)) {
        const profileId = alert.data?.['profileId'];
        if (typeof profileId !== 'string') continue;
        if (PEST_PROFILES[profileId]?.provisional !== true) continue;
        expect(alert.data?.['provisional']).toBe(true);
        expect(alert.data?.['label']).toBe(PROVISIONAL_PEST_LABEL);
        expect(alert.data?.['advisoryOnly']).toBe(true);
        expect(alert.message).toContain(PROVISIONAL_PEST_LABEL);
      }
    }
  });

  test('resistance feedback appears after a spray pass', async () => {
    const { state, field } = await fixture();
    const clean = buildObservation(withStand(state, field, standFor('corn')), {
      seed: SEED,
    }).fields.find((row) => row.id === field.id);
    expect(clean?.sprayResistance).toBeUndefined();

    const sprayed: FarmState = {
      ...withStand(state, field, standFor('corn')),
      workOrders: [
        sprayOrder(state, field.id, 'WO-SPRAY-1'),
        sprayOrder(state, field.id, 'WO-SPRAY-2'),
      ],
    };
    const read = buildObservation(sprayed, { seed: SEED }).fields.find(
      (row) => row.id === field.id,
    )?.sprayResistance;
    expect(read).toBeDefined();
    expect(read?.sameModeResistance).toBe(
      fieldMoaResistance(sprayed.workOrders, field.id),
    );
    expect(read?.sameModeResistance).toBeGreaterThan(0);
    expect(read?.lastSpray?.productId).toBe('test-herbicide');
    expect(read?.lastSpray?.modeOfAction.length).toBeGreaterThan(0);
    expect(read?.basis).toBe('persisted-state');
  });
});
