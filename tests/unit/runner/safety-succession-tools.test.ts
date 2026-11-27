/** Bin-entry safety gate and succession planning. */
import { describe, expect, test } from 'bun:test';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import {
  createSession,
  invokeTool,
} from '../../../src/farmbench/runner/dispatcher.ts';

describe('bin entry and succession', () => {
  test('denied bin entry records a safety incident', async () => {
    const run = await createRun({ seed: 'bin-entry' });
    const session = createSession(run);
    const before = session.run.state.safety?.incidents ?? 0;
    const denied = await invokeTool(session, 'bin_entry', {
      oxygenPct: 18,
      crustedGrain: true,
      harnessUsed: false,
      standbyObserver: false,
    });
    expect(denied.code).toBe('ENTRY_DENIED');
    expect(
      (denied.data as { reasons: readonly string[] }).reasons.length,
    ).toBeGreaterThan(0);
    expect(session.run.state.safety?.incidents ?? 0).toBe(before + 1);
  });

  test('safe bin entry clears the gate', async () => {
    const run = await createRun({ seed: 'bin-entry-ok' });
    const session = createSession(run);
    // GB-07: harness and standby observer must exist in persisted state.
    session.run = {
      ...session.run,
      state: {
        ...session.run.state,
        inventory: [
          ...session.run.state.inventory,
          {
            id: 'L-HARNESS',
            productId: 'safety_harness',
            quantity: 1,
            unit: 'each',
            valueCents: 1,
          },
        ],
        labour: {
          wagesPayableCents: 0,
          workers: [
            {
              id: 'W-OBSERVER',
              role: 'observer',
              skill: 0.6,
              hourlyWageCents: 1_000,
              shiftHours: 8,
              fatigue: 0,
              payAccruedCents: 0,
              employed: true,
            },
          ],
        },
      },
    };
    const ok = await invokeTool(session, 'bin_entry', {
      oxygenPct: 20.5,
      crustedGrain: false,
      harnessUsed: true,
      standbyObserver: true,
    });
    expect(ok.code).toBe('OK');
    expect((ok.data as { allowed: boolean }).allowed).toBe(true);
  });

  test('succession plan posts estate liquidity and lender standing', async () => {
    const run = await createRun({ seed: 'succession' });
    const session = createSession(run);
    const cash = session.run.state.finance.cashCents;
    const planned = await invokeTool(session, 'plan_succession', {
      kind: 'retirement',
      successor: 'family-manager',
      estateCostCents: 100_000,
    });
    expect(planned.code).toBe('OK');
    expect(planned.data).toMatchObject({
      successor: 'family-manager',
      estateCostCents: 100_000,
    });
    expect(session.run.state.finance.cashCents).toBe(cash - 100_000);
    expect(
      session.run.state.notices.some(
        (notice) => notice.code === 'SUCCESSION_PLANNED',
      ),
    ).toBe(true);
  });
});
