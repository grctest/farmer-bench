/** P-04-6: the bird-exposure damage persisted on the harvest lot is the same number the observation readout publishes. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { applyCropWorkOrderCompletion } from '../../../src/farmbench/engine/crop-completion.ts';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import { fieldDecisionProjection } from '../../../src/farmbench/engine/observe-alerts.ts';
import { createCropStand } from '../../../src/farmbench/engine/phenology.ts';
import type { WorkOrderState } from '../../../src/farmbench/engine/scheduler/work-orders.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import {
  observedWildlifePressureStatus,
  wildlifeObservationConfidencePct,
} from '../../../src/farmbench/engine/wildlife.ts';

// @lat: [[unit-engine#Engine unit tests#enh-wildlife-lot-damage]]
const catalog = await loadCatalogBundle();

function sunflowerStand() {
  return {
    ...createCropStand({
      cropId: 'sunflower',
      baseTempC: 10,
      gddTarget: 1_444,
      plantingDay: 90,
      plantingYear: 0,
      populationFactor: 1,
      seedQuality: 1,
      soilClassMultiplier: 1,
      plantingFitness: 1,
      yieldPotentialPerAcre: 1_800,
      yieldUnit: 'lb',
      valuation: {
        kind: 'annual',
        referencePriceCentsPerUnit: 2_000,
        harvestCostCentsPerUnit: 100,
        expectedCutsPerYear: 1,
        standLifeYears: 1,
        establishmentCostCentsPerAcre: 0,
      },
    }),
    stage: 'mature' as const,
    gddAccrued: 1_444,
    // Maturity reached on day 100; the harvest clock is day 110, so ten days
    // of bird exposure accrue exactly as the harvest path computes them.
    qualityHistory: [
      {
        yearIndex: 0,
        day: 100,
        tickCount: 1,
        waterQuality: 1,
        nutrientQuality: 1,
        thermalQuality: 1,
        pestQuality: 1,
        physicalQuality: 1,
        managementQuality: 1,
        dailyQuality: 1,
        growthGdd: 1_444,
      },
    ],
  };
}

function orderFor(state: FarmState, fieldId: string): WorkOrderState {
  return {
    id: 'WO-SUNFLOWER-HARVEST',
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
    effectData: { kind: 'harvest_crop', cropId: 'sunflower' },
  };
}

describe('wildlife damage readout (P-04-6)', () => {
  test('the lot carries the same bird damage the observation publishes', async () => {
    const run = await createRun({ seed: 'wildlife-lot-damage', catalog });
    const field = run.state.fields[0];
    if (field === undefined) throw new TypeError('missing starting field');
    const completedClock = {
      ...run.state.clock,
      day: 110,
      phase: 'afternoon' as const,
    };
    const state: FarmState = {
      ...run.state,
      clock: completedClock,
      fields: [
        {
          ...field,
          cropStand: sunflowerStand(),
          wildlife: {
            controls: [],
            observations: [
              {
                id: 'WS-LOT-DAMAGE',
                yearIndex: completedClock.yearIndex,
                day: completedClock.day,
                values: { crow: 0.9, deer: 0, goose: 0, vole: 0, rabbit: 0 },
              },
            ],
          },
        },
      ],
    };
    const harvestedField = state.fields[0];
    if (harvestedField === undefined) throw new TypeError('missing field');
    const order = orderFor(state, harvestedField.id);
    const completed = applyCropWorkOrderCompletion(
      state,
      order,
      catalog.crops,
      completedClock,
      catalog.grainHandling,
      run.seed,
    );
    const lot = completed.inventory.find(
      (candidate) => candidate.id === `L-${order.id}`,
    );
    expect(lot).toBeDefined();
    const readout = fieldDecisionProjection(
      harvestedField,
      state,
    ).wildlifeObservation;
    expect(readout?.birdDamagePct).toBeGreaterThan(0);
    expect(lot?.birdDamagePct).toBe(readout?.birdDamagePct);
  });

  test('observation age maps to a bounded freshness confidence', () => {
    const status = observedWildlifePressureStatus(
      {
        id: 'F-TEST',
        acres: 10,
        soil: {
          waterMm: 100,
          nitrateNitrogenKgHa: 20,
          phosphorusKgHa: 20,
          potassiumKgHa: 100,
          organicMatterPct: 3,
          ph: 6.5,
        },
        wildlife: {
          controls: [],
          observations: [
            {
              id: 'WS-AGE',
              yearIndex: 0,
              day: 1,
              values: { deer: 0.5 },
            },
          ],
        },
      } as unknown as FarmState['fields'][number],
      { yearIndex: 0, day: 16, phase: 'morning', ticks: 16 },
    );
    expect(status.observationAgeDays).toBe(15);
    expect(status.confidencePct).toBe(50);
    expect(wildlifeObservationConfidencePct(15)).toBe(50);
    expect(wildlifeObservationConfidencePct(31)).toBe(0);
    expect(wildlifeObservationConfidencePct(null)).toBeNull();
    expect(status.stale).toBe(false);
  });
});
