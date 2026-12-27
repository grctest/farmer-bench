/** Round-47 agent-2 sweep: desk-level observe-views projections. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../src/farmbench/catalog/loader.ts';
import { buildObservation } from '../../src/farmbench/engine/observe.ts';
import { advancePowerNight } from '../../src/farmbench/engine/power-system.ts';
import { buildStartingState } from '../../src/farmbench/engine/scenario.ts';

const catalog = await loadCatalogBundle();

describe('drainage waterway projection', () => {
  test('publishes waterway/wet-spot fractions and the outlet set day', () => {
    const base = buildStartingState(catalog);
    const field = base.fields[0];
    if (field === undefined) throw new Error('missing starter field');
    const state = {
      ...base,
      fields: [
        {
          ...field,
          drainage: {
            acres: field.acres,
            tileInstalled: true,
            tile: null,
            wetSpotFraction: 0.08,
            waterwayFraction: 0.12,
            waterwayCondition: 0.9,
            outletBlocked: false,
            outletControl: 'controlled' as const,
            outletSetDay: 24,
          },
        },
        ...base.fields.slice(1),
      ],
    };
    const observation = buildObservation(state as never, {});
    const row = observation.fields.find((entry) => entry.id === field.id) as
      | {
          waterwayFraction?: number;
          wetSpotFraction?: number;
          outletSetDay?: number;
          outletControl?: string;
        }
      | undefined;
    expect(row?.waterwayFraction).toBe(0.12);
    expect(row?.wetSpotFraction).toBe(0.08);
    expect(row?.outletSetDay).toBe(24);
    expect(row?.outletControl).toBe('controlled');
  });
});

describe('grid restoration receipt', () => {
  test('records the outage cause, length, fuel and cost when the grid returns', () => {
    const base = buildStartingState(catalog);
    const state = {
      ...base,
      extendedSystems: {
        ...base.extendedSystems,
        power: {
          gridUp: false,
          generatorKw: 40,
          generatorFuelL: 100,
          autoTransfer: true,
          outageDaysRemaining: 1,
          cause: 'storm',
          outageNights: 1,
          outageFuelUsedL: 4,
          outageFuelCostCents: 1200,
        },
      },
    };
    const restored = advancePowerNight(state as never);
    const power = restored.extendedSystems?.power as
      | {
          gridUp: boolean;
          lastOutage?: {
            cause: string;
            nights: number;
            generatorFuelUsedL: number;
            fuelCostCents: number;
          };
        }
      | undefined;
    expect(power?.gridUp).toBe(true);
    expect(power?.lastOutage?.cause).toBe('storm');
    expect(power?.lastOutage?.nights).toBe(2);
    expect(power?.lastOutage?.generatorFuelUsedL).toBeGreaterThan(4);
    expect(power?.lastOutage?.fuelCostCents).toBeGreaterThan(1200);
  });
});
