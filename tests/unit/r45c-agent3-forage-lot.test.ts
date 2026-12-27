/** Round 45c: forage lot grade and sale-block reason on the desk projection. */
import { describe, expect, test } from 'bun:test';
import { createRun, createSession } from '../../src/farmbench/index.ts';
import { buildTurnContext } from '../../src/_elysia/app/src/sessions/observation.ts';
import type { SessionView } from '../../src/_elysia/app/src/protocol.ts';

// @lat: [[unit#Unit test suite#r45c-agent3-forage-lot]]
const base = await createRun({ seed: 'r45c-forage-lot' });

function sessionView(runRef: string): SessionView {
  return {
    sessionId: 'session-r45c-forage',
    runRef,
    mode: 'manual',
    status: 'awaiting_turn',
    participant: 'local',
    seedVisible: false,
    day: 1,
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

describe('forage lot projection', () => {
  test('joins inventory grade and publishes the engine sale block reason', async () => {
    const field = base.state.fields[0];
    if (field === undefined) throw new Error('missing field');
    const lot = {
      id: 'FORAGE-LOT-1',
      inventoryLotId: 'INV-FORAGE-1',
      fieldId: field.id,
      cropId: 'alfalfa',
      storageId: 'barn',
      harvestedYearIndex: 0,
      harvestedDay: 1,
      moisturePct: 26,
      qualityPct: 70,
      quantityKg: 500,
      valueCentsPerKg: 20,
      depleted: false,
    };
    const state = {
      ...base.state,
      inventory: [
        ...base.state.inventory,
        {
          id: 'INV-FORAGE-1',
          productId: 'hay',
          quantity: 500,
          unit: 'kg',
          valueCents: 10_000,
          grade: 'fair',
        },
      ],
      extendedSystems: {
        ...base.state.extendedSystems,
        forage: {
          fields: [],
          lots: [lot],
          tests: [],
          lotSequence: 1,
        },
      },
    };
    const session = createSession(base);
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
    const row = context.desks?.equipment?.forageLots?.[0];
    expect(row?.inventoryLotId).toBe('INV-FORAGE-1');
    expect(row?.grade).toBe('fair');
    expect(row?.saleBlockedReason).toBe('WET_BALING_COMBUSTION_RISK');
    expect(row?.daysStored).toBeGreaterThanOrEqual(0);
  });
});
