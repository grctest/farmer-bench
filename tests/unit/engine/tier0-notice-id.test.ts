/** Tier-0 notice-id regressions: repeated same-day notices must not crash the next tick. */
import { describe, expect, test } from 'bun:test';
import { uniqueNoticeId } from '../../../src/farmbench/core/ids.ts';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import {
  MAX_PERSISTED_NOTICES,
  pruneNoticeHistory,
} from '../../../src/farmbench/engine/notice-retention.ts';
import {
  assertNoticeStableIdReemission,
  noticeDedupReport,
} from '../../../src/farmbench/engine/state/invariants-notice-dedup.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import { runTick } from '../../../src/farmbench/engine/tick.ts';
import {
  createSession,
  invokeTool,
} from '../../../src/farmbench/runner/dispatcher.ts';

// @lat: [[unit-engine#Engine unit tests#tier0-notice-id]]
describe('unique notice ids', () => {
  test('suffixes repeated bases and leaves unused bases untouched', () => {
    const notices = [{ id: 'NOTICE-0-1' }, { id: 'NOTICE-0-1-2' }];
    expect(uniqueNoticeId('NOTICE-0-1', notices)).toBe('NOTICE-0-1-3');
    expect(uniqueNoticeId('NOTICE-9-9', notices)).toBe('NOTICE-9-9');
  });

  test('two rationed input orders on one day keep notice ids unique', async () => {
    const run = await createRun({ seed: 'tier0-notice-ids' });
    const session = createSession({
      ...run,
      state: {
        ...run.state,
        finance: { ...run.state.finance, cashCents: 10_000_000 },
        supplyShocks: {
          records: [
            {
              id: 'SHOCK-NOTICE-1',
              shockId: 'fertilizer_crunch',
              category: 'fertilizer',
              status: 'active',
              startedYearIndex: 0,
              startedDay: 1,
              expiresYearIndex: 1,
              expiresDay: 1,
              severity: 0.8,
              rationingPct: 50,
            },
          ],
        },
      },
    });
    const first = await invokeTool(session, 'order_input', {
      product: 'fertilizer-n',
      quantity: 100,
    });
    const second = await invokeTool(session, 'order_input', {
      product: 'fertilizer-n',
      quantity: 100,
    });
    expect(first.code).toBe('PARTIAL_FILL');
    expect(second.code).toBe('PARTIAL_FILL');
    const etaNotices = session.run.state.notices.filter(
      (notice) => notice.code === 'INPUT_ETA_REVISED',
    );
    expect(etaNotices).toHaveLength(2);
    expect(new Set(etaNotices.map((notice) => notice.id)).size).toBe(2);
    const advanced = await invokeTool(session, 'end_phase', {});
    expect(advanced.ok).toBe(true);
  });

  test('collision suffixes are distinct events, not re-emission twins', () => {
    const notices = [{ id: 'NOTICE-X' }, { id: 'NOTICE-X-2' }];
    expect(noticeDedupReport(notices).suffixedTwins).toEqual([]);
    expect(() =>
      assertNoticeStableIdReemission('NOTICE-X', notices),
    ).not.toThrow();
  });

  test('an explicit event key that changed id is still caught', () => {
    const notices = [
      { id: 'NOTICE-X', eventKey: 'EVENT-X' },
      { id: 'NOTICE-X-2', eventKey: 'EVENT-X' },
    ];
    expect(noticeDedupReport(notices).suffixedTwins).toHaveLength(1);
    expect(() => assertNoticeStableIdReemission('EVENT-X', notices)).toThrow(
      /changed its notice id/,
    );
  });

  test('the Night tick bounds retained notice history', async () => {
    const run = await createRun({ seed: 'notice-retention' });
    const many = Array.from(
      { length: MAX_PERSISTED_NOTICES + 25 },
      (_, index) => ({
        id: `N-RET-${String(index).padStart(4, '0')}`,
        day: (index % 365) + 1,
        yearIndex: 0,
        phase: 'morning' as const,
        code: 'ROUTINE_EVENT',
        message: `retained notice ${index}`,
      }),
    );
    const nightState = {
      ...run.state,
      clock: { ...run.state.clock, phase: 'night' as const },
      notices: many,
    } as FarmState;
    expect(pruneNoticeHistory(nightState).notices).toHaveLength(
      MAX_PERSISTED_NOTICES,
    );
    const next = runTick(nightState, [], undefined, undefined, {
      allowPartialSystems: true,
      validate: false,
    });
    expect(next.notices).toHaveLength(MAX_PERSISTED_NOTICES);
    expect(next.notices[0]?.id).toBe(many[25]?.id);
  });
});
