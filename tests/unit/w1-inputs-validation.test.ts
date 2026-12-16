/** W1 input-order regressions: refuge bounds and ETA-revision notices. */
import { describe, expect, test } from 'bun:test';
import { createRun } from '../../src/farmbench/engine/facade.ts';
import {
  createSession,
  invokeTool,
} from '../../src/farmbench/runner/dispatcher.ts';

// @lat: [[unit#Unit test suite#w1-inputs-validation]]
function rationShock(shockId: string, rationingPct: number) {
  return {
    id: 'SHOCK-W1',
    shockId,
    category: 'fertilizer',
    status: 'active',
    startedYearIndex: 0,
    startedDay: 1,
    expiresYearIndex: 1,
    expiresDay: 1,
    severity: 0.8,
    rationingPct,
  } as const;
}

async function sessionWith(
  seed: string,
  records?: readonly ReturnType<typeof rationShock>[],
) {
  const run = await createRun({ seed });
  return createSession({
    ...run,
    state: {
      ...run.state,
      finance: { ...run.state.finance, cashCents: 10_000_000 },
      ...(records === undefined ? {} : { supplyShocks: { records } }),
    },
  });
}

describe('w1 input validation', () => {
  test('invalid refuge bounds are rejected without throwing', async () => {
    const session = await sessionWith('w1-refuge-bounds');
    const noticesBefore = session.run.state.notices.length;
    const scheduledBefore = session.run.state.scheduled.length;
    for (const args of [
      {
        product: 'seed-corn',
        quantity: 100,
        refugeAcres: 1,
        refugeTotalAcres: 0,
      },
      {
        product: 'seed-corn',
        quantity: 100,
        refugeAcres: -1,
        refugeTotalAcres: 100,
      },
      {
        product: 'seed-corn',
        quantity: 100,
        refugeAcres: 101,
        refugeTotalAcres: 100,
      },
    ]) {
      const rejected = await invokeTool(session, 'order_input', args);
      expect(rejected.code).toBe('VALIDATION_ERROR');
      const data = rejected.data as Record<string, unknown>;
      expect(data['enablingTool']).toBe('order_input');
      expect(data['acceptedBand']).toBeDefined();
    }
    expect(session.run.state.notices).toHaveLength(noticesBefore);
    expect(session.run.state.scheduled).toHaveLength(scheduledBefore);
  });

  test('neutral rationing short fill emits an ETA-revision notice naming no shock', async () => {
    for (const records of [undefined, [rationShock('neutral_crunch', 100)]]) {
      const session = await sessionWith('w1-eta-neutral', records);
      const ordered = await invokeTool(session, 'order_input', {
        product: 'fertilizer-n',
        quantity: 100,
      });
      expect(ordered.code).toBe('PARTIAL_FILL');
      const notices = session.run.state.notices.filter(
        (notice) => notice.code === 'INPUT_ETA_REVISED',
      );
      expect(notices).toHaveLength(1);
      expect(notices[0]?.message).not.toContain('neutral_crunch');
    }
  });

  test('a rationed order still emits an ETA revision naming the shock', async () => {
    const session = await sessionWith('w1-eta-rationed', [
      rationShock('fertilizer_crunch', 50),
    ]);
    const ordered = await invokeTool(session, 'order_input', {
      product: 'fertilizer-n',
      quantity: 100,
    });
    expect(ordered.code).toBe('PARTIAL_FILL');
    const notices = session.run.state.notices.filter(
      (notice) => notice.code === 'INPUT_ETA_REVISED',
    );
    expect(notices).toHaveLength(1);
    expect(notices[0]?.message).toContain('fertilizer_crunch');
  });
});
