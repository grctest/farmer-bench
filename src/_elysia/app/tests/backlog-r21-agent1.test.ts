import { describe, expect, test } from 'bun:test';
import { createRun, createSession } from '../src/benchmark.ts';
import type { SessionView } from '../src/protocol.ts';
import { buildTurnContext } from '../src/sessions/observation.ts';

// @lat: [[unit-dashboard-server#Server dashboard tests#backlog-r21-agent1]]
function sessionView(runRef: string): SessionView {
  return {
    sessionId: 'session-r21-agent1',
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

interface GrainState {
  structures: unknown[];
  inventory: unknown[];
}

async function moistureContext(seed: string) {
  const run = await createRun({ seed });
  const state = run.state as unknown as GrainState;
  state.structures.push({
    id: 'bin-r21',
    name: 'Grain bin',
    capacity: 10_000,
    capacityUnit: 'bu',
    condition: 90,
    resaleValueCents: 0,
    binBaited: false,
  });
  state.inventory.push({
    id: 'A-R21-CORN',
    productId: 'corn',
    quantity: 2000,
    unit: 'bu',
    valueCents: 500_000,
    storageStructureId: 'bin-r21',
    moisturePct: 22,
    grade: 'B',
  });
  const session = createSession(run);
  return buildTurnContext({
    session,
    sessionView: sessionView('run-ref'),
    turnId: 'turn-1',
    round: 0,
    phase: 'morning',
  });
}

describe('round-21 crop-safe moisture band projection', () => {
  test('storage lots publish the catalog safe moisture band', async () => {
    const context = await moistureContext('r21-safe-band-storage');
    const lot = context.desks?.storage?.lots?.find(
      (entry) => entry.lotId === 'A-R21-CORN',
    );
    expect(lot).toBeDefined();
    if (lot === undefined) return;
    expect(lot.safeStorageMoistureMinPct).toBe(13);
    expect(lot.safeStorageMoistureMaxPct).toBe(15);
  });

  test('saleable lots publish the same catalog safe moisture band', async () => {
    const context = await moistureContext('r21-safe-band-saleable');
    const lot = context.desks?.sales?.saleableLots?.find(
      (entry) => entry.lotId === 'A-R21-CORN',
    );
    expect(lot).toBeDefined();
    if (lot === undefined) return;
    expect(lot.safeStorageMoistureMinPct).toBe(13);
    expect(lot.safeStorageMoistureMaxPct).toBe(15);
  });

  test('unprofiled lots publish no invented moisture band', async () => {
    const context = await moistureContext('r21-safe-band-unprofiled');
    const lots = [
      ...(context.desks?.storage?.lots ?? []),
      ...(context.desks?.sales?.saleableLots ?? []),
    ];
    for (const lot of lots) {
      const cropId =
        'productId' in lot ? lot.productId : (lot.cropId as string);
      if (cropId === 'corn') continue;
      expect(lot.safeStorageMoistureMinPct).toBeUndefined();
      expect(lot.safeStorageMoistureMaxPct).toBeUndefined();
    }
  });

  test('storage structures publish an engine status verdict', async () => {
    const run = await createRun({ seed: 'r21-structure-status' });
    const state = run.state as unknown as GrainState;
    state.structures.push(
      {
        id: 'bin-ok',
        name: 'Healthy bin',
        capacity: 1000,
        capacityUnit: 'bu',
        condition: 90,
        resaleValueCents: 0,
        binBaited: false,
        lastBinPrepYearIndex: 0,
        lastBinPrepDay: 1,
      },
      {
        id: 'bin-failed',
        name: 'Failed bin',
        capacity: 1000,
        capacityUnit: 'bu',
        condition: 0,
        resaleValueCents: 0,
        binBaited: false,
      },
    );
    const session = createSession(run);
    const context = buildTurnContext({
      session,
      sessionView: sessionView('run-ref'),
      turnId: 'turn-1',
      round: 0,
      phase: 'morning',
    });
    const structures = context.desks?.storage?.structures ?? [];
    expect(structures.find((s) => s.id === 'bin-ok')?.status).toBe('healthy');
    expect(structures.find((s) => s.id === 'bin-failed')?.status).toBe(
      'failed',
    );
  });
});
