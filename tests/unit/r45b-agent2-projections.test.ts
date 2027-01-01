/** Round-45b agent-2 sweep: engine-state projections rendered on owning desks. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../src/farmbench/catalog/loader.ts';
import { createAgronomySystem, fieldMoaResistanceDetail } from '../../src/farmbench/engine/agronomy.ts';
import { createRun } from '../../src/farmbench/engine/facade.ts';
import { buildObservation } from '../../src/farmbench/engine/observe.ts';
import { createCropStand } from '../../src/farmbench/engine/phenology.ts';
import { buildStartingState } from '../../src/farmbench/engine/scenario.ts';
import { runTick } from '../../src/farmbench/engine/tick.ts';

const catalog = await loadCatalogBundle();

function sprayOrder(
  id: string,
  fieldId: string,
  tick: number,
  productId = 'herbicide-broadleaf',
) {
  return {
    id,
    operation: 'spray',
    fieldId,
    acres: 10,
    machineId: null,
    operatorId: null,
    priority: 0,
    createdTick: 0,
    dueDay: null,
    status: 'complete',
    progressPct: 100,
    lastProgressTick: tick,
    effectData: {
      kind: 'spray_field',
      productId,
      rateLPerAcre: 1,
      modeOfAction: 'herbicide',
    },
  };
}

describe('field spray-resistance preview', () => {
  test('publishes streak, current factor and the next same-mode factor', () => {
    const base = buildStartingState(catalog);
    const field = base.fields[0];
    if (field === undefined) throw new Error('missing starter field');
    const workOrders = [
      sprayOrder('WO-S1', field.id, (10 - 1) * 4),
      sprayOrder('WO-S2', field.id, (20 - 1) * 4),
    ];
    const detail = fieldMoaResistanceDetail(workOrders as never, field.id);
    expect(detail.lastMode).toBe('herbicide');
    expect(detail.sameModeStreak).toBe(2);
    expect(detail.lastModeResistance).toBeGreaterThan(0);

    const context = buildObservation(
      { ...base, workOrders } as never,
      {},
    );
    const row = context.fields.find((entry) => entry.id === field.id) as
      | {
          sprayResistance?: {
            sameModeResistance: number;
            sameModeStreak?: number;
            lastModeResistance?: number;
            nextSameModeFactor?: number;
            nextSameModeBasis?: string;
          };
        }
      | undefined;
    expect(row?.sprayResistance?.sameModeStreak).toBe(2);
    expect(row?.sprayResistance?.lastModeResistance).toBeGreaterThan(0);
    expect(row?.sprayResistance?.nextSameModeFactor).toBeGreaterThanOrEqual(
      row?.sprayResistance?.lastModeResistance ?? 0,
    );
    expect(row?.sprayResistance?.nextSameModeBasis).toBeDefined();
  });

  test('omits the preview when no spray has been recorded', () => {
    const base = buildStartingState(catalog);
    const context = buildObservation(base, {});
    const row = context.fields[0] as {
      sprayResistance?: { nextSameModeFactor?: number };
    };
    expect(row.sprayResistance?.nextSameModeFactor).toBeUndefined();
  });
});

function cornStand() {
  return createCropStand({
    cropId: 'corn',
    baseTempC: 10,
    gddTarget: 1425,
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
      referencePriceCentsPerUnit: 460,
      harvestCostCentsPerUnit: 92,
      expectedCutsPerYear: 1,
      standLifeYears: 1,
      establishmentCostCentsPerAcre: 0,
    },
  });
}

describe('replant recommendation clears on a recovered stand', () => {
  test('a thin stand recommends replant then clears when population recovers', async () => {
    const run = await createRun({ seed: 'r45b-replant' });
    const field = run.state.fields[0];
    if (field === undefined) throw new Error('missing starter field');
    const thin = {
      ...cornStand(),
      emergedPlantsPerAcre: 10_000,
      targetPlantsPerAcre: 32_000,
    };
    const thinState = {
      ...run.state,
      clock: {
        ...run.state.clock,
        day: 65,
        phase: 'night' as const,
        ticks: (65 - 1) * 4 + 3,
      },
      fields: [{ ...field, cropStand: thin }, ...run.state.fields.slice(1)],
    };
    const afterThin = runTick(thinState as never, [createAgronomySystem(10)], {
      seed: 'r45b-replant',
    }, undefined, { allowPartialSystems: true });
    expect(afterThin.fields[0]?.cropStand?.replantRecommended).toBe(true);

    const recovered = {
      ...afterThin,
      clock: {
        ...afterThin.clock,
        phase: 'night' as const,
        ticks: afterThin.clock.ticks + 3,
      },
      fields: [
        {
          ...afterThin.fields[0],
          cropStand: {
            ...afterThin.fields[0]?.cropStand,
            emergedPlantsPerAcre: 32_000,
          },
        },
        ...afterThin.fields.slice(1),
      ],
    };
    const afterRecovered = runTick(
      recovered as never,
      [createAgronomySystem(10)],
      { seed: 'r45b-replant' },
    undefined, { allowPartialSystems: true });
    expect(afterRecovered.fields[0]?.cropStand?.replantRecommended).toBe(false);
  });
});
