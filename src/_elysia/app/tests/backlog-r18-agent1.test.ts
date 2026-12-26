import { describe, expect, test } from 'bun:test';
import { createRun, createSession } from '../src/benchmark.ts';
import type { SessionView } from '../src/protocol.ts';
import { buildTurnContext } from '../src/sessions/observation.ts';

// @lat: [[unit-dashboard-server#Server dashboard tests#backlog-r18-agent1]]
function sessionView(runRef: string): SessionView {
  return {
    sessionId: 'session-r18-agent1',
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

describe('round-18 dealer machine projection', () => {
  test('used and lease listings publish condition, hours and lease term', async () => {
    const run = await createRun({ seed: 'r18-dealer-machines' });
    const session = createSession(run);
    const context = buildTurnContext({
      session,
      sessionView: sessionView('run-ref'),
      turnId: 'turn-1',
      round: 0,
      phase: 'morning',
    });
    const dealer = context.desks?.equipment?.dealerMachines ?? [];
    const used = dealer.filter(
      (machine) => machine.usedPriceCents !== undefined,
    );
    const leased = dealer.filter(
      (machine) => machine.leaseCentsPerMonth !== undefined,
    );
    expect(used.length).toBeGreaterThan(0);
    expect(leased.length).toBeGreaterThan(0);
    for (const machine of used) {
      expect(machine.usedCondition).toBe(58);
      expect(machine.usedEngineHours).toBe(2000);
    }
    for (const machine of leased) {
      expect(machine.leaseTermMonths).toBe(12);
    }
    const newOnly = dealer.filter(
      (machine) =>
        machine.usedPriceCents === undefined &&
        machine.leaseCentsPerMonth === undefined,
    );
    for (const machine of newOnly) {
      expect(machine.usedCondition).toBeUndefined();
      expect(machine.usedEngineHours).toBeUndefined();
      expect(machine.leaseTermMonths).toBeUndefined();
    }
  });

  test('flower coolers publish capacity and spoilage factor per held lot', async () => {
    const run = await createRun({ seed: 'r18-flower-cooler' });
    const state = run.state as unknown as {
      structures: unknown[];
      inventory: unknown[];
    };
    state.structures.push({
      id: 'r18-cooler',
      name: 'Flower cooler',
      capacity: 2400,
      capacityUnit: 'bunch',
      condition: 80,
      resaleValueCents: 300000,
      bunchCapacity: 2400,
      holdingTempC: 3.5,
      holdingRhPct: 92.5,
    });
    state.inventory.push({
      id: 'L-R18-FLOWER',
      productId: 'sunflower_flowers',
      quantity: 10,
      unit: 'bunch',
      valueCents: 500,
      grade: 'A',
      flowerGrade: 'Fancy',
      moisturePct: null,
      wetHoldingHours: 0,
      storageStructureId: 'r18-cooler',
    });
    const session = createSession(run);
    const context = buildTurnContext({
      session,
      sessionView: sessionView('run-ref'),
      turnId: 'turn-1',
      round: 0,
      phase: 'morning',
    });
    const cooler = context.desks?.flowerCooler?.[0];
    expect(cooler?.structureId).toBe('r18-cooler');
    expect(cooler?.capacityBunches).toBe(2400);
    expect(cooler?.heldBunches).toBe(10);
    expect(cooler?.remainingBunches).toBe(2390);
    expect(cooler?.spoilageFactor).toBe(1);
    const lot = context.desks?.storage?.lots.find(
      (entry) => entry.lotId === 'L-R18-FLOWER',
    );
    expect(lot?.spoilageFactor).toBe(1);
  });
});
