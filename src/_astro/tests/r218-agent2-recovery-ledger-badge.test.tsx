/** Round-218 agent-2 sweep: completion-style badge when the recovery ceiling is reached. */
import { describe, expect, test } from 'bun:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { RecoveryLedger } from '../src/components/game/disaster-desk.tsx';

describe('recovery ledger ceiling badge', () => {
  test('reads as completion, not an error, once the ceiling is reached', () => {
    const text = renderToStaticMarkup(
      createElement(RecoveryLedger, {
        recovery: {
          ceilingCents: 120_000,
          postedCents: 120_000,
          remainingCents: 0,
          sources: [
            { source: 'aid', postedCents: 20_000, enablingTool: 'claim_disaster_aid' },
            { source: 'insurance', postedCents: 100_000, enablingTool: 'file_insurance_claim' },
          ],
        },
      }),
    );
    expect(text).toContain('ceiling reached - recovery complete');
    expect(text).not.toContain('data-variant="destructive"');
  });

  test('still shows remaining room while the ceiling is open', () => {
    const text = renderToStaticMarkup(
      createElement(RecoveryLedger, {
        recovery: {
          ceilingCents: 120_000,
          postedCents: 70_000,
          remainingCents: 50_000,
          sources: [],
        },
      }),
    );
    expect(text).toContain('$500.00 room left');
  });
});
