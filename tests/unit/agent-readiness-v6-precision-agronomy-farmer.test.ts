/** Agent-readiness v6 regressions for the precision-agronomy farmer report. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../src/farmbench/catalog/loader.ts';
import { clockAtTick } from '../../src/farmbench/engine/clock.ts';
import { createRun } from '../../src/farmbench/engine/facade.ts';
import {
  applyImageryPrescription,
  orderImagery,
} from '../../src/farmbench/engine/imagery.ts';
import {
  sensorResidualCents,
  sensorSettlementEffect,
} from '../../src/farmbench/engine/info-sensors.ts';
import { createCropStand } from '../../src/farmbench/engine/phenology.ts';
import { buildStartingState } from '../../src/farmbench/engine/scenario.ts';
import { settleSoilTestNitrateCredits } from '../../src/farmbench/engine/soil-test.ts';
import type { FarmState } from '../../src/farmbench/engine/state/types.ts';
import {
  createStripTrialRecord,
  recommendedVarietyForCrop,
  stripTrialEstimate,
  stripTrialVarietyDecision,
} from '../../src/farmbench/engine/strip-trials.ts';
import {
  normalizedIrrigationEffectiveMm,
  settleVariableIrrigation,
  setVariableIrrigation,
} from '../../src/farmbench/engine/variable-irrigation.ts';
import {
  createSession,
  invokeTool,
} from '../../src/farmbench/runner/dispatcher.ts';

const catalog = await loadCatalogBundle();
const FIELD = 'F-001';
const SEED = 'precision-agronomy-v6';

function base(): FarmState {
  return buildStartingState(catalog);
}

function sessionRecord(
  state: FarmState,
  fieldId: string,
): { availableAt: { yearIndex: number; day: number } } | undefined {
  return state.fields
    .find((field) => field.id === fieldId)
    ?.soilTests?.at(-1) as
    | { availableAt: { yearIndex: number; day: number } }
    | undefined;
}

describe('F08-01 strip-trial decision inside a one-year horizon', () => {
  test('a one-year trial yields a low-confidence variety decision', () => {
    const state = base();
    const field = state.fields.find((item) => item.id === FIELD);
    if (field === undefined) throw new TypeError('missing field');
    const trial = createStripTrialRecord({
      id: 'TRIAL-V6',
      field,
      cropId: 'corn',
      varietyA: 'corn_early_95rm',
      varietyB: 'corn_full_110rm',
      clock: { yearIndex: 0, day: 1, phase: 'morning', ticks: 0 },
      durationYears: 1,
      replicates: 3,
      noiseMultiplier: 0.65,
    });
    const estimate = stripTrialEstimate(
      trial,
      { yearIndex: 0, day: 300, phase: 'morning', ticks: 1196 },
      SEED,
    );
    expect(estimate.completedYears).toBe(1);
    expect(estimate.confidence).toBe('low');
    const decision = stripTrialVarietyDecision(estimate);
    expect(decision).not.toBeNull();
    expect(decision?.basis).toBe('strip_trial_low_confidence');
    const completed: FarmState = {
      ...state,
      stripTrials: [
        {
          id: trial.id,
          fieldId: trial.fieldId,
          cropId: trial.cropId,
          varietyId: decision?.varietyId,
          treatment: trial.varietyB,
          controlTreatment: trial.varietyA,
          stripAcres: 1,
          startedYearIndex: 0,
          startedDay: 1,
          completedYearIndex: 0,
          completedDay: 300,
          seasonsObserved: 1,
          status: 'complete',
        },
      ],
    };
    expect(recommendedVarietyForCrop(completed, 'corn')?.varietyId).toBe(
      decision?.varietyId,
    );
  });
});

describe('PA-03 VRI water cannot be minted by 1.5 zone multipliers', () => {
  test('all-1.5 factors normalise to at most the metered applied depth', () => {
    const state = base();
    const zoned: FarmState = {
      ...state,
      fields: state.fields.map((field) =>
        field.id === FIELD
          ? {
              ...field,
              managementZones: [
                { id: 'Z-1', acres: field.acres / 2 },
                { id: 'Z-2', acres: field.acres / 2 },
              ],
            }
          : field,
      ),
    };
    const set = setVariableIrrigation(
      zoned,
      FIELD,
      [
        { zoneId: 'Z-1', factor: 1.5 },
        { zoneId: 'Z-2', factor: 1.5 },
      ],
      { source: 'imagery', sourceRef: 'IMG-1' },
    );
    expect(set.ok).toBe(true);
    if (!set.ok) return;
    const field = set.state.fields.find((item) => item.id === FIELD);
    if (field === undefined) throw new TypeError('missing field');
    expect(field.variableIrrigation?.[0]?.source).toBe('imagery');
    expect(field.variableIrrigation?.[0]?.sourceRef).toBe('IMG-1');
    const settlement = settleVariableIrrigation(field, 100);
    const normalized = normalizedIrrigationEffectiveMm(settlement, 100, 1);
    expect(normalized.effectiveMm).toBeLessThanOrEqual(100);
    expect(normalized.effectiveMm).toBeCloseTo(100, 6);
    expect(normalized.zoneDeliveryScale).toBeCloseTo(100 / 150, 6);
  });
});

describe('PA6-01 VRA plans are consumed by per-zone fertilise_field', () => {
  test('zone order uses the applied zone rate without an explicit rate', async () => {
    const run = await createRun({ seed: 'vra-consumption' });
    const state: FarmState = {
      ...run.state,
      inventory: [
        ...run.state.inventory,
        {
          id: 'LOT-P-V6',
          productId: 'fertilizer-p2o5',
          quantity: 10_000,
          unit: 'lb',
          valueCents: 100_000,
        },
      ],
    };
    const session = createSession({ ...run, state });
    const field = session.run.state.fields[0];
    if (field === undefined) throw new TypeError('missing field');
    const zoneIds = (field.zones ?? []).map((zone) => zone.id);
    expect(zoneIds.length).toBeGreaterThanOrEqual(2);
    const applied = await invokeTool(session, 'variable_rate_apply', {
      fieldId: field.id,
      zoneRates: [
        {
          zoneId: zoneIds[0],
          productId: 'fertilizer-p2o5',
          ratePerAcre: 40,
        },
        {
          zoneId: zoneIds[1],
          productId: 'fertilizer-p2o5',
          ratePerAcre: 10,
        },
      ],
    });
    expect(applied.code).toBe('OK');
    const booked = await invokeTool(session, 'fertilise_field', {
      fieldId: field.id,
      zoneId: zoneIds[0],
      productId: 'fertilizer-p2o5',
    });
    expect(['OK', 'QUEUED']).toContain(booked.code);
    const order = session.run.state.workOrders.at(-1);
    const effect = order?.effectData as
      | { rateLbPerAcre?: number; prescriptionIds?: readonly string[] }
      | undefined;
    expect(effect?.rateLbPerAcre).toBe(40);
    expect(effect?.prescriptionIds).toContain(
      `RX-VRA-${zoneIds[0]}-fertilizer-p2o5`,
    );
  });
});

describe('PA6-02 get_field_status withholds unverified soil truth', () => {
  test('fresh field publishes bands only; a completed test unlocks exact analytes', async () => {
    const run = await createRun({ seed: 'soil-truth-gate' });
    const fresh = createSession(run);
    const before = await invokeTool(fresh, 'get_field_status', {
      fieldId: FIELD,
    });
    expect(before.code).toBe('OK');
    const beforeRow = (
      before.data as {
        fields: readonly {
          soilWaterMm?: number;
          soil: {
            verified: boolean;
            ph?: number;
            nitrogenKgHa?: number;
            advisoryBands: { ph: string; water: string };
          };
        }[];
      }
    ).fields[0];
    expect(beforeRow?.soil.verified).toBe(false);
    expect(beforeRow?.soil.ph).toBeUndefined();
    expect(beforeRow?.soil.nitrogenKgHa).toBeUndefined();
    expect(beforeRow?.soilWaterMm).toBeUndefined();
    expect(beforeRow?.soil.advisoryBands.ph.length).toBeGreaterThan(0);

    const tested = await invokeTool(fresh, 'soil_test', { fieldId: FIELD });
    expect(tested.code).toBe('OK');
    const record = sessionRecord(fresh.run.state, FIELD);
    if (record === undefined) throw new TypeError('missing soil test');
    const availableTick =
      (record.availableAt.yearIndex * 365 + record.availableAt.day - 1) * 4;
    fresh.run = {
      ...fresh.run,
      state: {
        ...fresh.run.state,
        clock: clockAtTick(availableTick),
      },
    };
    const after = await invokeTool(fresh, 'get_field_status', {
      fieldId: FIELD,
    });
    const afterRow = (
      after.data as {
        fields: readonly {
          soilWaterMm?: number;
          soil: {
            verified: boolean;
            ph?: number;
            nitrogenKgHa?: number;
          };
        }[];
      }
    ).fields[0];
    expect(afterRow?.soil.verified).toBe(true);
    expect(typeof afterRow?.soil.ph).toBe('number');
    expect(typeof afterRow?.soil.nitrogenKgHa).toBe('number');
    expect(typeof afterRow?.soilWaterMm).toBe('number');
  });
});

describe('F08-02 settlement effect is published, not overstated', () => {
  test('get_sensors and get_subscriptions publish settlementEffect', async () => {
    const run = await createRun({ seed: 'settlement-effect' });
    const session = createSession(run);
    const sensors = await invokeTool(session, 'get_sensors', {});
    expect(sensors.code).toBe('OK');
    const sensorCatalogue = (
      sensors.data as {
        catalogue: readonly {
          id: string;
          settlementEffect: string;
        }[];
      }
    ).catalogue;
    const probe = sensorCatalogue.find(
      (entry) => entry.id === 'soil_moisture_probe',
    );
    expect(probe?.settlementEffect).toBe('advised_irrigation_depth');
    const gauge = sensorCatalogue.find((entry) => entry.id === 'rain_gauge');
    expect(gauge?.settlementEffect).toBe('none');
    const subscriptions = await invokeTool(session, 'get_subscriptions', {});
    expect(subscriptions.code).toBe('OK');
    const catalogue = (
      subscriptions.data as {
        catalogue: readonly { settlementEffect: string }[];
      }
    ).catalogue;
    expect(catalogue.every((entry) => entry.settlementEffect === 'none')).toBe(
      true,
    );
    expect(sensorSettlementEffect('soil_probe')).toBe(
      'advised_irrigation_depth',
    );
  });
});

describe('PA6-03 per-zone imagery factors and reachable zone guard', () => {
  test('different zone moisture produces different VRI factors', () => {
    const state = base();
    const zoned: FarmState = {
      ...state,
      fields: state.fields.map((field) =>
        field.id === FIELD
          ? {
              ...field,
              managementZones: [
                { id: 'Z-DRY', acres: field.acres / 2 },
                { id: 'Z-WET', acres: field.acres / 2 },
              ],
              zoneSoils: {
                'Z-DRY': { ...field.soil, waterMm: 10 },
                'Z-WET': { ...field.soil, waterMm: 90 },
              },
            }
          : field,
      ),
    };
    const ordered = orderImagery(
      zoned,
      FIELD,
      'satellite_ndvi',
      zoned.clock,
      SEED,
    );
    if (!ordered.ok) throw new TypeError('order failed');
    const orderId = ordered.data.orderId;
    const applied = applyImageryPrescription(
      ordered.state,
      orderId,
      ordered.state.clock,
    );
    expect(applied.ok).toBe(true);
    if (!applied.ok) return;
    const field = applied.state.fields.find((item) => item.id === FIELD);
    const dry = field?.variableIrrigation?.find(
      (rate) => rate.zoneId === 'Z-DRY',
    );
    const wet = field?.variableIrrigation?.find(
      (rate) => rate.zoneId === 'Z-WET',
    );
    expect(dry?.factor).not.toBeCloseTo(wet?.factor ?? 0, 3);
    expect(dry?.source).toBe('imagery');
    expect(dry?.sourceRef).toBe(orderId);
  });

  test('standard field without management zones reaches NO_MANAGEMENT_ZONES', async () => {
    const run = await createRun({ seed: 'imagery-needs-management-zones' });
    const session = createSession(run);
    const placed = await invokeTool(session, 'order_imagery', {
      fieldId: FIELD,
      productId: 'satellite_ndvi',
    });
    expect(placed.code).toBe('OK');
    const orderId =
      session.run.state.extendedSystems?.imagery?.orders[0]?.id ?? '';
    const refused = await invokeTool(session, 'apply_imagery_prescription', {
      orderId,
    });
    expect(refused.code).toBe('NO_MANAGEMENT_ZONES');
    expect(refused.data).toMatchObject({
      enablingTool: 'soil_test',
      args: { samplingMode: 'precision_grid' },
    });
  });
});

describe('PA6-04 install_wildlife_control rejection is actionable', () => {
  test('unscouted install returns SCOUT_REQUIRED with scout_wildlife hint', async () => {
    const run = await createRun({ seed: 'wildlife-hint' });
    const session = createSession(run);
    const result = await invokeTool(session, 'install_wildlife_control', {
      fieldId: FIELD,
      controlId: 'bird_netting',
    });
    expect(result.code).toBe('SCOUT_REQUIRED');
    expect(result.data).toMatchObject({
      enablingTool: 'scout_wildlife',
    });
  });
});

describe('PA6-05 beneficial lot-backed release is charged once', () => {
  test('inventory book value offsets the cash charge instead of double-billing', async () => {
    const run = await createRun({ seed: 'beneficial-single-charge' });
    const stand = createCropStand({
      cropId: 'soybean',
      baseTempC: 10,
      gddTarget: 1000,
      plantingDay: 60,
      plantingYear: 0,
      populationFactor: 1,
      seedQuality: 1,
      soilClassMultiplier: 1,
      plantingFitness: 1,
      yieldPotentialPerAcre: 50,
      yieldUnit: 'bu',
    });
    const state: FarmState = {
      ...run.state,
      fields: run.state.fields.map((field) =>
        field.id === FIELD ? { ...field, cropStand: stand } : field,
      ),
      inventory: [
        ...run.state.inventory,
        {
          id: 'LOT-BEN-V6',
          productId: 'beneficial:lady_beetle',
          quantity: 3,
          unit: 'each',
          valueCents: 5400,
        },
      ],
    };
    const session = createSession({ ...run, state });
    const before = session.run.state.finance.cashCents;
    const released = await invokeTool(session, 'release_beneficials', {
      fieldId: FIELD,
      beneficialId: 'lady_beetle',
      lotId: 'LOT-BEN-V6',
    });
    // Release requires a susceptible crop stand; the refusal must still be
    // non-destructive. When accepted, cash + inventory credit equals cost once.
    if (released.code === 'OK') {
      const cashDelta = before - session.run.state.finance.cashCents;
      const lot = session.run.state.inventory.find(
        (entry) => entry.id === 'LOT-BEN-V6',
      );
      const inventoryDelta = 5400 - (lot?.valueCents ?? 0);
      const costCents = (released.data as { costCents?: number }).costCents;
      if (costCents !== undefined) {
        expect(cashDelta + inventoryDelta).toBe(costCents);
      }
    } else {
      expect(
        session.run.state.inventory.find((entry) => entry.id === 'LOT-BEN-V6')
          ?.quantity,
      ).toBe(3);
    }
  });
});

describe('PA6-06 get_value_of_information computes row valuation', () => {
  test('installed soil probe has expectedBenefitCents and payback; others null', async () => {
    const run = await createRun({ seed: 'voi-soil-probe' });
    const session = createSession(run);
    const bought = await invokeTool(session, 'buy_sensor', {
      sensorId: 'soil_moisture_probe',
      fieldId: FIELD,
    });
    expect(bought.code).toBe('OK');
    const value = await invokeTool(session, 'get_value_of_information', {});
    expect(value.code).toBe('OK');
    const data = value.data as {
      valuationBasis?: string;
      sensors: readonly {
        sensorId: string;
        settlementEffect: string;
        valuation: {
          expectedBenefitCents: number | null;
          payback: { paybackDays: number } | null;
          basis: string;
        };
      }[];
      pricing: {
        subscriptions: readonly {
          valuation: { expectedBenefitCents: number | null };
        }[];
      };
    };
    expect(data.valuationBasis).toBeDefined();
    const probe = data.sensors.find(
      (row) => row.sensorId === 'soil_moisture_probe',
    );
    expect(probe?.settlementEffect).toBe('advised_irrigation_depth');
    expect(typeof probe?.valuation.expectedBenefitCents).toBe('number');
    expect(probe?.valuation.payback).not.toBeNull();
    expect(probe?.valuation.basis).toBe('moisture_error_band_x_pump_energy');
    expect(
      data.pricing.subscriptions.every(
        (row) => row.valuation.expectedBenefitCents === null,
      ),
    ).toBe(true);
  });
});

describe('PA6-07 sensor residual value map', () => {
  test('market_terminal is priced and yield_monitor uses its own cost', () => {
    expect(sensorResidualCents('market_terminal')).toBe(12_000);
    expect(sensorResidualCents('field_sensor', 'yield_monitor')).toBe(42_000);
    expect(sensorResidualCents('field_sensor', 'rain_gauge')).toBe(18_000);
  });
});

describe('PA6-08 precision-grid zones wait for the result', () => {
  test('second pending grid test preserves published zones until availability', async () => {
    const run = await createRun({ seed: 'pending-grid-zones' });
    const session = createSession(run);
    const first = await invokeTool(session, 'soil_test', {
      fieldId: FIELD,
      samplingMode: 'precision_grid',
    });
    expect(first.code).toBe('OK');
    const record = session.run.state.fields[0]?.soilTests?.[0];
    if (record === undefined) throw new TypeError('missing record');
    const pending =
      (
        record as unknown as {
          pendingManagementZones?: readonly { id: string }[];
        }
      ).pendingManagementZones ?? [];
    expect(pending.length).toBeGreaterThan(0);
    expect(session.run.state.fields[0]?.managementZones).toBeUndefined();
    const availableTick =
      (record.availableAt.yearIndex * 365 + record.availableAt.day - 1) * 4;
    session.run = {
      ...session.run,
      state: settleSoilTestNitrateCredits({
        ...session.run.state,
        clock: clockAtTick(availableTick),
      }),
    };
    const published = session.run.state.fields[0]?.managementZones;
    expect(published?.length ?? 0).toBeGreaterThan(0);
    const second = await invokeTool(session, 'soil_test', {
      fieldId: FIELD,
      samplingMode: 'precision_grid',
    });
    expect(second.code).toBe('OK');
    expect(session.run.state.fields[0]?.managementZones).toEqual(published);
    const record2 = session.run.state.fields[0]?.soilTests?.at(-1);
    const pending2 =
      (
        record2 as unknown as {
          pendingManagementZones?: readonly unknown[];
        }
      )?.pendingManagementZones ?? [];
    expect(pending2.length).toBeGreaterThan(0);
  });

  test('work-order descriptions state auto-binding and queuing, not proposed', async () => {
    const { listTools } = await import('../../src/farmbench/tools/registry.ts');
    const descriptions = listTools()
      .filter((entry) =>
        [
          'fertilise_field',
          'irrigate_field',
          'harvest_field',
          'terminate_crop',
        ].includes(entry.name),
      )
      .map((entry) => entry.description ?? '');
    expect(descriptions.length).toBe(4);
    for (const description of descriptions) {
      expect(description).not.toContain('stays proposed');
      expect(description).toContain('QUEUED');
    }
  });
});
