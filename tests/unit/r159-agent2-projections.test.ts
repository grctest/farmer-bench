/** Round-159 agent-2 sweep: apiary hold countdown and treatment source. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../src/farmbench/catalog/loader.ts';
import { buildObservation } from '../../src/farmbench/engine/observe.ts';
import { buildStartingState } from '../../src/farmbench/engine/scenario.ts';

const catalog = await loadCatalogBundle();

function apiaryState() {
  const base = buildStartingState(catalog);
  return {
    ...base,
    clock: { ...base.clock, ticks: 100 },
    apiary: [
      {
        colony: {
          id: 'COL-1',
          healthPct: 85,
          population: 20_000,
          honeyKg: 12,
          miteLevel: 0.4,
          waterL: 10,
        },
        valueCents: 25_000,
        syrupReserveKg: 0,
        honeyWithdrawalUntilTick: 140,
        miteTreatment: {
          startedAtTick: 80,
          startingMiteLevel: 0.4,
          accumulatedMiteGrowth: 0.05,
          immediateKnockdownApplied: true,
        },
      },
    ],
  };
}

describe('apiary withdrawal hold projection', () => {
  test('publishes holdCountdown and the treatment start tick', () => {
    const observation = buildObservation(apiaryState() as never, {});
    const hive = (
      observation as unknown as {
        apiary?: readonly {
          holdCountdown?: {
            holdUntilTick: number | null;
            ticksRemaining: number | null;
          };
          miteDynamics?: { treatmentStartedAtTick?: number };
        }[];
      }
    ).apiary?.[0];
    expect(hive?.holdCountdown?.holdUntilTick).toBe(140);
    expect(hive?.holdCountdown?.ticksRemaining).toBe(40);
    expect(hive?.miteDynamics?.treatmentStartedAtTick).toBe(80);
  });

  test('leaves the hold countdown empty when no withdrawal is recorded', () => {
    const base = buildStartingState(catalog);
    const state = {
      ...base,
      apiary: [
        {
          colony: {
            id: 'COL-2',
            healthPct: 85,
            population: 20_000,
            honeyKg: 12,
            miteLevel: 0.1,
            waterL: 10,
          },
          valueCents: 25_000,
          syrupReserveKg: 0,
        },
      ],
    };
    const observation = buildObservation(state as never, {});
    const hive = (
      observation as unknown as {
        apiary?: readonly {
          holdCountdown?: { holdUntilTick: number | null };
        }[];
      }
    ).apiary?.[0];
    expect(hive?.holdCountdown?.holdUntilTick).toBeNull();
  });
});
