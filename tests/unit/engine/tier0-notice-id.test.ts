/** Tier-0 notice-id regressions: repeated same-day notices must not crash the next tick. */
import { describe, expect, test } from 'bun:test';
import { uniqueNoticeId } from '../../../src/farmbench/core/ids.ts';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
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
});
