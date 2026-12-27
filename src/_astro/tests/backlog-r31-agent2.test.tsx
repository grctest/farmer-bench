/** Round-31 boundary/probe projections: posting-by-posting cash table. */
import { describe, expect, test } from 'bun:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import type { TurnContext } from '../src/api/types.ts';
import { IntegrityDesk } from '../src/components/game/integrity-desk.tsx';

// @lat: [[unit-dashboard-web#Web dashboard tests#backlog-r31-agent2]]
describe('integrity desk posting cash table', () => {
  test('renders cash before, delta and after for a ledger posting', () => {
    const markup = renderToStaticMarkup(
      createElement(IntegrityDesk, {
        context: {
          turnId: 't',
          session: { sessionId: 's', day: 3, yearIndex: 0, phase: 'morning' },
          records: [],
          alerts: [],
          deadlines: [],
          finance: {
            cashCents: 100_000,
            debtCents: 0,
            operatingLineCents: 0,
            navCents: 100_000,
          },
          desks: {
            ledger: {
              trialBalance: [
                { accountId: 'cash', type: 'asset', balanceCents: 100_000 },
              ],
              postings: [
                {
                  id: 'POST-1',
                  memo: 'Seed purchase',
                  day: 3,
                  phase: 'morning',
                  tick: 7,
                  entries: [
                    {
                      accountId: 'seed',
                      direction: 'debit',
                      amountCents: 5000,
                    },
                    {
                      accountId: 'cash',
                      direction: 'credit',
                      amountCents: 5000,
                    },
                  ],
                  cashDeltaCents: -5000,
                  cashBeforeCents: 105_000,
                  cashAfterCents: 100_000,
                },
              ],
              postingTotal: 1,
              cashAccountCents: 100_000,
              cashOnHandCents: 100_000,
              closed: false,
              asOfDay: 3,
              asOfTick: 7,
              bankruptcyReason: null,
            },
          },
          tools: [],
          roundBudget: { used: 0, left: 3, max: 3 },
        } as unknown as TurnContext,
        detail: undefined,
        actions: [],
        onOpenAction: () => undefined,
        defaultTab: 'money',
      }),
    );
    expect(markup).toContain('Cash before $1,050.00');
    expect(markup).toContain('after $1,000.00');
    expect(markup).toContain('-$50.00');
  });
});
