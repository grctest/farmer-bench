/** Round-114 agent-2 sweep: resignation risk on the crew readiness slice. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../src/farmbench/catalog/loader.ts';
import { buildObservation } from '../../src/farmbench/engine/observe.ts';
import { buildStartingState } from '../../src/farmbench/engine/scenario.ts';

const catalog = await loadCatalogBundle();

function workerState(fatigue: number, payrollOverdueDays: number) {
  const base = buildStartingState(catalog);
  return {
    ...base,
    labour: {
      ...(base.labour ?? {}),
      workers: [
        {
          id: 'W-1',
          role: 'farmhand',
          skill: 1,
          hourlyWageCents: 1800,
          shiftHours: 8,
          fatigue,
          payAccruedCents: 0,
          employed: true,
          morale: 50,
        },
      ],
      payrollOverdueDays,
    },
  };
}

function riskOf(state: unknown): number | undefined {
  const observation = buildObservation(state as never, {});
  return (
    observation as unknown as {
      readiness?: { crew?: readonly { resignationRisk?: number }[] };
    }
  ).readiness?.crew?.[0]?.resignationRisk;
}

describe('crew resignation risk projection', () => {
  test('publishes fatigue-driven resignation risk', () => {
    expect(riskOf(workerState(60, 0))).toBe(0.6);
  });

  test('adds the late-pay uplift when payroll is overdue', () => {
    expect(riskOf(workerState(60, 1))).toBe(0.85);
  });
});
