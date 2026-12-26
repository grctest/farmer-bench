import { describe, expect, test } from 'bun:test';
import { createRun, createSession } from '../src/benchmark.ts';
import type { SessionView } from '../src/protocol.ts';
import { buildTurnContext } from '../src/sessions/observation.ts';

// @lat: [[unit-dashboard-server#Server dashboard tests#backlog-r19-agent1]]
function sessionView(runRef: string): SessionView {
  return {
    sessionId: 'session-r19-agent1',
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
  dryer: unknown;
  dryingBatches: unknown;
}

async function dryingContext(seed: string) {
  const run = await createRun({ seed });
  const state = run.state as unknown as GrainState;
  state.dryer = {
    id: 'dryer-r19',
    capacityBuPerHour: 500,
    fuelLitresPerBu: 0.8,
    conditionPct: 90,
    outOfService: false,
    airTemperatureC: 45,
    fuelGallonsAvailable: 100,
  };
  state.dryingBatches = [
    {
      batchId: 'DRY-BATCH-R19',
      lotId: 'L-R19-CORN',
      startMoisturePct: 22,
      targetMoisturePct: 15,
      hours: 3.5,
      fuelUsedL: 20,
      status: 'drying',
    },
  ];
  state.structures.push({
    id: 'bin-r19',
    name: 'Grain bin',
    capacity: 10_000,
    capacityUnit: 'bu',
    condition: 90,
    resaleValueCents: 0,
    binBaited: false,
  });
  state.inventory.push({
    id: 'L-R19-CORN',
    productId: 'corn',
    quantity: 2000,
    unit: 'bu',
    valueCents: 500_000,
    storageStructureId: 'bin-r19',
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

describe('round-19 grain drying projection', () => {
  test('storage desk publishes a per-lot drying gate with safe band and estimate', async () => {
    const context = await dryingContext('r19-drying-gate');
    const lot = context.desks?.storage?.drying?.find(
      (entry) => entry.lotId === 'L-R19-CORN',
    );
    expect(lot).toBeDefined();
    if (lot === undefined) return;
    expect(lot.productId).toBe('corn');
    expect(lot.moisturePct).toBe(22);
    expect(lot.safeMinPct).toBe(13);
    expect(lot.safeMaxPct).toBe(15);
    expect(lot.targetMoisturePct).toBe(13);
    expect(lot.moisturePointsToSafePct).toBe(7);
    expect(lot.rateCentsPerBu).toBe(6);
    expect(lot.costCents).toBe(12_000);
    expect(lot.hours).toBe(4);
    expect(lot.fuelGallons).toBe(360);
    expect(lot.fuelGallonsPerPoint).toBeCloseTo(0.02, 5);
    expect(lot.maxBushelsPerPass).toBe(5000);
    expect(lot.maxHoursPerPass).toBe(10);
    expect(lot.capacityBuPerHour).toBe(500);
    expect(lot.enablingTool).toBe('manage_storage');
  });

  test('storage desk publishes the dryer asset, ceilings and persisted batch queue', async () => {
    const context = await dryingContext('r19-drying-queue');
    const storage = context.desks?.storage;
    expect(storage?.dryer?.id).toBe('dryer-r19');
    expect(storage?.dryer?.maxAirTemperatureC).toBe(60);
    expect(storage?.dryer?.dryBeanMaxAirTemperatureC).toBe(35);
    expect(storage?.dryingBatches?.length).toBe(1);
    const batch = storage?.dryingBatches?.[0];
    expect(batch?.batchId).toBe('DRY-BATCH-R19');
    expect(batch?.status).toBe('drying');
    expect(batch?.startMoisturePct).toBe(22);
    expect(batch?.targetMoisturePct).toBe(15);
    expect(batch?.hours).toBe(3.5);
    expect(batch?.fuelUsedL).toBe(20);
  });

  test('equipment desk carries the same drying batch queue and air ceiling', async () => {
    const context = await dryingContext('r19-equipment-dryer');
    expect(context.desks?.equipment?.dryer?.maxAirTemperatureC).toBe(60);
    expect(context.desks?.equipment?.dryingBatches?.length).toBe(1);
    expect(context.desks?.equipment?.dryingBatches?.[0]?.batchId).toBe(
      'DRY-BATCH-R19',
    );
  });

  test('non-bushel lots never get a drying gate', async () => {
    const context = await dryingContext('r19-drying-filter');
    const dryingIds = new Set(
      (context.desks?.storage?.drying ?? []).map((entry) => entry.lotId),
    );
    expect(dryingIds.has('L-R19-CORN')).toBe(true);
    for (const lot of context.desks?.storage?.lots ?? []) {
      if (lot.unit === 'bu') continue;
      expect(dryingIds.has(lot.lotId)).toBe(false);
    }
  });
});
