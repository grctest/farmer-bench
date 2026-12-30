/** Acquired and zoned fields carry grid truth and appear in the grid tick. */
import { beforeEach, describe, expect, test } from 'bun:test';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import { createCropStand } from '../../../src/farmbench/engine/phenology.ts';
import {
  applyGridTickToState,
  gridQualityFactorFor,
  lastGridTickStats,
  resetGridTickStore,
} from '../../../src/farmbench/engine/spatial/grid-tick.ts';
import {
  createSession,
  invokeTool,
} from '../../../src/farmbench/runner/dispatcher.ts';

const PARCEL_ID = 'crp_ready_strip_35';

beforeEach(() => {
  resetGridTickStore();
});

describe('spatial grid acquisition', () => {
  test('buy_land and define_management_zones attach grid truth', async () => {
    const session = createSession(
      await createRun({ seed: 'spatial-grid-buy' }),
    );
    const bought = await invokeTool(session, 'buy_land', {
      parcelId: PARCEL_ID,
    });
    expect(bought.code).toBe('OK');
    const fieldId = (bought.data as { fieldId: string }).fieldId;
    const field = session.run.state.fields.find(
      (candidate) => candidate.id === fieldId,
    );
    expect(field?.gridRef?.fieldId).toBe(fieldId);

    const zoned = await invokeTool(session, 'define_management_zones', {
      fieldId,
      plan: [
        { id: 'Z-01', acres: 17.5 },
        { id: 'Z-02', acres: 17.5 },
      ],
    });
    expect(zoned.code).toBe('OK');
    const zonedField = session.run.state.fields.find(
      (candidate) => candidate.id === fieldId,
    );
    expect(zonedField?.zones?.length).toBe(2);
    expect(zonedField?.gridRef?.fieldId).toBe(fieldId);

    const stateWithStand = {
      ...session.run.state,
      clock: {
        ...session.run.state.clock,
        phase: 'night' as const,
        ticks: session.run.state.clock.day * 4 - 1,
      },
      fields: session.run.state.fields.map((candidate) =>
        candidate.id === fieldId
          ? {
              ...candidate,
              cropStand: createCropStand({
                cropId: 'corn',
                baseTempC: 10,
                gddTarget: 1425,
                plantingDay: 1,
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
              }),
            }
          : candidate,
      ),
    };
    const ticked = applyGridTickToState(stateWithStand, session.run.seed, {
      ...stateWithStand.clock,
    });
    expect(lastGridTickStats().some((stat) => stat.fieldId === fieldId)).toBe(
      true,
    );
    expect(ticked.gridQuality?.fields[fieldId]).toBeDefined();
    expect(gridQualityFactorFor(ticked, fieldId)).toBeGreaterThan(0);
  });

  test('create_lease attaches a grid reference to the leased field', async () => {
    const session = createSession(
      await createRun({ seed: 'spatial-grid-lease' }),
    );
    const result = await invokeTool(session, 'create_lease', {
      parcelId: 'river_bottom_80',
    });
    expect(result.code).toBe('OK');
    const fieldId = (result.data as { fieldId: string }).fieldId;
    const field = session.run.state.fields.find(
      (candidate) => candidate.id === fieldId,
    );
    expect(field?.gridRef?.fieldId).toBe(fieldId);
  });
});
