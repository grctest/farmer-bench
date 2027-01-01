/** Round-86 agent-2 sweep: prevented-planting factor in the insurance desk. */
import { describe, expect, test } from 'bun:test';
import type { SessionView } from '../../src/_elysia/app/src/protocol.ts';
import { buildTurnContext } from '../../src/_elysia/app/src/sessions/observation.ts';
import { buildSalesObservationSlices } from '../../src/farmbench/engine/observe-views.ts';
import { createRun, createSession } from '../../src/farmbench/index.ts';

function sessionView(runRef: string): SessionView {
  return {
    sessionId: 'session-r86',
    runRef,
    mode: 'manual',
    status: 'awaiting_turn',
    participant: 'local',
    seedVisible: false,
    day: 10,
    yearIndex: 0,
    horizonDays: 365,
    phase: 'morning',
    roundsLeft: 4,
    cashCents: 0,
    debtCents: 0,
    autonomyLabel: 'human',
    practice: false,
    resumable: false,
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
  };
}

describe('insurance prevented-planting factors', () => {
  test('publishes the guarantee share by crop for the recap and claim copy', async () => {
    const base = await createRun({ seed: 'r86-pp-factor' });
    const session = createSession(base);
    const state = {
      ...base.state,
      extendedSystems: {
        ...base.state.extendedSystems,
        insurance: {
          policies: [
            {
              policyId: 'POL-1',
              status: 'active',
              insuredAcres: 40,
              coverageYearIndex: 0,
              cropId: 'corn',
              coverageLevel: 0.8,
              unitStructure: 'enterprise',
              fields: ['F-001'],
              aph: 205,
              projectedPriceCents: 462,
              premiumCents: 51_400,
              subsidyPct: 0.62,
              salesClosingDay: 1,
              acreageReportDay: 1,
              premiumDueDay: 1,
            },
          ],
        },
      },
    };
    const patched = {
      ...session,
      run: { ...session.run, state },
    } as typeof session;
    const context = buildTurnContext({
      session: patched,
      sessionView: sessionView('run-ref'),
      turnId: 'turn-1',
      round: 0,
      phase: 'morning',
    });
    const factors = context.desks?.insurance?.preventedPlantingFactors;
    expect(factors?.find((row) => row.cropId === 'corn')?.factor).toBe(0.55);
    expect(factors?.find((row) => row.cropId === 'soybean')?.factor).toBe(0.6);
  });
});

describe('apiary honey capacity projection', () => {
  function honeyState(honeyKg: number) {
    return (async () => {
      const base = await createRun({ seed: 'r86-honey-cap' });
      return {
        ...base.state,
        apiary: [
          {
            colony: {
              id: 'COL-1',
              healthPct: 85,
              population: 20_000,
              honeyKg,
              miteLevel: 0.05,
              waterL: 10,
            },
            valueCents: 25_000,
            syrupReserveKg: 0,
          },
        ],
      };
    })();
  }

  test('publishes extraction, storage and buyer-channel capacity', async () => {
    const slices = buildSalesObservationSlices(
      (await honeyState(120)) as never,
      false,
    );
    const capacity = slices?.credentials?.honeyCapacity as
      | {
          extractionCapacityKg?: number;
          storageCapacityKg?: number;
          harvestableKg?: number;
          extractionBinding?: boolean;
          storageBinding?: boolean;
          buyerChannelCapacityLb?: number;
        }
      | undefined;
    expect(capacity?.extractionCapacityKg).toBe(200);
    expect(capacity?.storageCapacityKg).toBe(500);
    expect(capacity?.harvestableKg).toBe(120);
    expect(capacity?.extractionBinding).toBe(false);
    expect(capacity?.storageBinding).toBe(false);
    // A fresh apiary derives watch standing (score 54), so the channel cap is
    // the watch band's 100 lb, not the neutral 500 lb default.
    expect(capacity?.buyerChannelCapacityLb).toBe(100);
  });

  test('flags the binding gate when honey exceeds both ceilings', async () => {
    const slices = buildSalesObservationSlices(
      (await honeyState(600)) as never,
      false,
    );
    const capacity = slices?.credentials?.honeyCapacity as
      | {
          harvestableKg?: number;
          extractionBinding?: boolean;
          storageBinding?: boolean;
        }
      | undefined;
    expect(capacity?.harvestableKg).toBe(200);
    expect(capacity?.extractionBinding).toBe(true);
    expect(capacity?.storageBinding).toBe(true);
  });
});
