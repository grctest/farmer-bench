import { describe, expect, test } from 'bun:test';
import { createRun, createSession } from '../src/benchmark.ts';
import type { SessionView } from '../src/protocol.ts';
import { buildTurnContext, redactSeeds } from '../src/sessions/observation.ts';

function sessionView(runRef: string): SessionView {
  return {
    sessionId: 'session-test',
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

describe('turn context desk projections', () => {
  test('projects bounded desk views alongside the flat context', async () => {
    const run = await createRun({ seed: 'desk-projection' });
    const session = createSession(run);
    const context = buildTurnContext({
      session,
      sessionView: sessionView('run-ref'),
      turnId: 'turn-1',
      round: 0,
      phase: 'morning',
    });
    expect(context.desks).toBeDefined();
    expect(Object.keys(context.desks ?? {}).length).toBeGreaterThan(0);
    expect(context.desks?.finance).toBeDefined();
    expect(context.desks?.community?.reputation).toBeDefined();
    expect(context.desks?.community?.regulatorStanding).toBeDefined();
    expect(JSON.stringify(context.desks)).not.toContain('"seed"');
  });
});

describe('typed machine and field-history projections', () => {
  test('machines carry fuel, calibration and service detail', async () => {
    const run = await createRun({ seed: 'machine-projection' });
    const session = createSession(run);
    const context = buildTurnContext({
      session,
      sessionView: sessionView('run-ref'),
      turnId: 'turn-1',
      round: 0,
      phase: 'morning',
    });
    for (const machine of context.machines) {
      expect(typeof machine.machineId).toBe('string');
      expect(typeof machine.condition).toBe('number');
      expect(typeof machine.resaleValueCents).toBe('number');
      if (machine.fuelPct !== undefined) {
        expect(machine.fuelPct).toBeGreaterThanOrEqual(0);
        expect(machine.fuelPct).toBeLessThanOrEqual(100);
      }
      for (const row of machine.calibration ?? []) {
        expect(typeof row.kind).toBe('string');
        expect(Number.isFinite(row.lastCalibratedDayOrdinal)).toBe(true);
      }
    }
    expect(JSON.stringify(context.machines)).not.toContain('"seed"');
  });

  test('field history is bounded to four seasons with a diversity index', async () => {
    const run = await createRun({ seed: 'history-projection' });
    const session = createSession(run);
    const context = buildTurnContext({
      session,
      sessionView: sessionView('run-ref'),
      turnId: 'turn-1',
      round: 0,
      phase: 'morning',
    });
    const rows = context.desks?.crop?.fieldHistory ?? [];
    expect(rows.length).toBeGreaterThan(0);
    expect(rows.length).toBeLessThanOrEqual(40);
    for (const row of rows) {
      expect(row.seasons.length).toBeLessThanOrEqual(4);
      expect(row.distinctCrops).toBe(
        new Set(row.seasons.map((season) => season.cropId)).size,
      );
      if (row.diversityIndex !== undefined) {
        expect(row.diversityIndex).toBeGreaterThanOrEqual(0);
        expect(row.diversityIndex).toBeLessThanOrEqual(1);
      }
    }
  });
});

describe('market, flower and forage projections', () => {
  test('market desk exposes bounded closes and a spike multiplier', async () => {
    const run = await createRun({ seed: 'market-projection' });
    const session = createSession(run);
    const context = buildTurnContext({
      session,
      sessionView: sessionView('run-ref'),
      turnId: 'turn-1',
      round: 0,
      phase: 'morning',
    });
    const market = context.desks?.market;
    expect(market).toBeDefined();
    expect(market?.recentCloses.length).toBeLessThanOrEqual(40);
    for (const close of market?.recentCloses ?? []) {
      expect(Number.isInteger(close.day)).toBe(true);
      expect(Object.keys(close.pricesCents).length).toBeLessThanOrEqual(64);
    }
    for (const event of market?.events ?? []) {
      expect(typeof event.eventId).toBe('string');
      expect(['low', 'medium', 'high']).toContain(event.severity);
    }
    expect(market?.futuresCurve.length).toBeLessThanOrEqual(8);
    for (const curve of market?.futuresCurve ?? []) {
      expect(curve.spotCents).toBeGreaterThan(0);
      for (const point of curve.points) {
        expect(point.quoteCents).toBeGreaterThan(0);
        expect(point.deliveryDay).toBeGreaterThanOrEqual(1);
        expect(point.deliveryDay).toBeLessThanOrEqual(365);
      }
    }
  });

  test('equipment desk exposes forage lots with bounded risk fields', async () => {
    const run = await createRun({ seed: 'forage-projection' });
    const session = createSession(run);
    const context = buildTurnContext({
      session,
      sessionView: sessionView('run-ref'),
      turnId: 'turn-1',
      round: 0,
      phase: 'morning',
    });
    for (const lot of context.desks?.equipment?.forageLots ?? []) {
      expect(typeof lot.lotId).toBe('string');
      expect(typeof lot.moisturePct).toBe('number');
      if (lot.combustionRiskPct !== undefined) {
        expect(lot.combustionRiskPct).toBeGreaterThanOrEqual(0);
      }
    }
  });
});

describe('pest profile projection', () => {
  test('lists crop-relevant profiles with a provisional flag', async () => {
    const run = await createRun({ seed: 'pest-projection' });
    const session = createSession(run);
    const context = buildTurnContext({
      session,
      sessionView: sessionView('run-ref'),
      turnId: 'turn-1',
      round: 0,
      phase: 'morning',
    });
    const rows = context.desks?.pest?.fieldPests ?? [];
    for (const row of rows) {
      expect(typeof row.fieldId).toBe('string');
      expect(row.profiles.length).toBeGreaterThan(0);
      for (const profile of row.profiles) {
        expect(typeof profile.profileId).toBe('string');
        expect(typeof profile.provisional).toBe('boolean');
        expect(profile.actionThreshold).toBeGreaterThanOrEqual(0);
        expect(profile.maxYieldLossPct).toBeGreaterThanOrEqual(0);
      }
    }
  });
});

describe('dryer and rotation projections', () => {
  test('rotation verdicts carry the engine interval and penalty', async () => {
    const run = await createRun({ seed: 'rotation-projection' });
    const session = createSession(run);
    const context = buildTurnContext({
      session,
      sessionView: sessionView('run-ref'),
      turnId: 'turn-1',
      round: 0,
      phase: 'morning',
    });
    for (const row of context.desks?.crop?.fieldHistory ?? []) {
      if (row.rotation === undefined) continue;
      expect(typeof row.rotation.cropId).toBe('string');
      expect(row.rotation.requiredIntervalYears).toBeGreaterThanOrEqual(0);
      expect(row.rotation.penaltyFactor).toBeLessThanOrEqual(1);
      expect(row.rotation.penaltyFactor).toBeGreaterThanOrEqual(0.7);
      expect(Array.isArray(row.rotation.reasons)).toBe(true);
    }
  });

  test('dryer asset is bounded and typed when persisted', async () => {
    const run = await createRun({ seed: 'dryer-projection' });
    const session = createSession(run);
    const context = buildTurnContext({
      session,
      sessionView: sessionView('run-ref'),
      turnId: 'turn-1',
      round: 0,
      phase: 'morning',
    });
    const dryer = context.desks?.equipment?.dryer;
    if (dryer !== undefined) {
      expect(typeof dryer.id).toBe('string');
      expect(dryer.capacityBuPerHour).toBeGreaterThan(0);
      expect(dryer.fuelLitresPerBu).toBeGreaterThan(0);
    }
  });
});

describe('seed redaction', () => {
  const runSeed = 'run-2026-12-11-7f3c2a9e-blind';

  test('the run seed never appears and seedbank state survives', async () => {
    const run = await createRun({ seed: runSeed });
    const field = run.state.fields[0] as { weedSeedbank?: number } | undefined;
    if (field === undefined) throw new Error('opening state has no field');
    field.weedSeedbank = 0.62;
    const session = createSession(run);
    const context = buildTurnContext({
      session,
      sessionView: sessionView('run-ref'),
      turnId: 'turn-1',
      round: 0,
      phase: 'morning',
    });
    const projected = JSON.stringify(context);
    expect(projected).not.toContain(runSeed);
    expect(projected).toContain('seedQuality');
    const alerts = context.alerts as readonly {
      readonly id?: string;
      readonly data?: Readonly<Record<string, unknown>>;
    }[];
    const projection = alerts.find((alert) =>
      alert.id?.startsWith('weed_projection:'),
    );
    expect(projection).toBeDefined();
    expect(projection?.data?.['persistedSeedbank']).toBe(0.62);
    expect(projection?.data?.['projectedSeedbank']).toBeGreaterThan(0);
  });

  test('only RNG seed keys are dropped from the projection', () => {
    const redacted = redactSeeds({
      seed: runSeed,
      rngSeed: runSeed,
      rng_seed: runSeed,
      runSeed,
      weatherSeed: runSeed,
      seedbank: 0.42,
      seedLots: [{ id: 'LOT-1' }],
      seedUnits: 12,
      seedQuality: 0.9,
    }) as Record<string, unknown>;
    for (const key of ['seed', 'rngSeed', 'runSeed', 'weatherSeed']) {
      expect(redacted[key]).toBeUndefined();
    }
    expect(redacted['seedbank']).toBe(0.42);
    expect(redacted['seedLots']).toEqual([{ id: 'LOT-1' }]);
    expect(redacted['seedUnits']).toBe(12);
    expect(redacted['seedQuality']).toBe(0.9);
  });
});
