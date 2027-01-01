import { describe, expect, test } from 'bun:test';
import { createRun, createSession } from '../src/benchmark.ts';
import type { SessionView } from '../src/protocol.ts';
import { buildTurnContext } from '../src/sessions/observation.ts';

// @lat: [[unit-dashboard-server#Server dashboard tests#domain-coverage]]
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

const REAL_DOMAINS = new Set([
  'farm',
  'livestock',
  'apiary',
  'bees',
  'machinery',
  'storage',
  'manure',
  'aquaculture',
  'land',
]);

describe('domain capability desk slice', () => {
  test('rows cover the active enterprises with engine state and no invented domain', async () => {
    const run = await createRun({ seed: 'domain-coverage' });
    const session = createSession(run);
    const context = buildTurnContext({
      session,
      sessionView: sessionView('run-ref'),
      turnId: 'turn-1',
      round: 0,
      phase: 'morning',
    });
    const coverage = context.desks?.domainCoverage;
    expect(coverage).toBeDefined();
    if (coverage === undefined) return;
    const active = new Set(context.domains ?? []);
    expect(coverage.activeCount).toBe(active.size);
    for (const row of coverage.rows) {
      expect(REAL_DOMAINS.has(row.domain)).toBe(true);
      expect(Number.isInteger(row.tools)).toBe(true);
      expect(row.tools).toBeGreaterThanOrEqual(0);
      expect(Number.isInteger(row.toolsTotal)).toBe(true);
      expect(row.toolsTotal ?? 0).toBeGreaterThanOrEqual(row.tools);
      expect(Number.isInteger(row.opportunities)).toBe(true);
      expect(row.opportunities).toBeGreaterThanOrEqual(0);
      expect(Number.isInteger(row.opportunitiesTotal)).toBe(true);
      expect(row.opportunitiesTotal ?? 0).toBeGreaterThanOrEqual(
        row.opportunities,
      );
      if (row.active) {
        expect(['present', 'missing']).toContain(row.state);
      } else {
        expect(row.state).toBe('inactive');
      }
    }
    for (const domain of active) {
      expect(coverage.rows.some((row) => row.domain === domain)).toBe(true);
    }
    expect(
      coverage.rows.some((row) => row.domain === 'farm' && row.active),
    ).toBe(true);
    expect(coverage.toolsBasis).toContain('morning');
    expect(coverage.unpublished.map((entry) => entry.field)).toContain(
      'checked',
    );
    expect(coverage.unpublished.map((entry) => entry.field)).toContain(
      'overnight chores',
    );
    expect(JSON.stringify(coverage)).not.toContain('seed');
  });
});
