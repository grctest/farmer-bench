/** Round-223 agent-2 sweep: RecoveryLedger carries its explanatory footer. */
import { describe, expect, test } from 'bun:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { RecoveryLedger } from '../src/components/game/disaster-desk.tsx';

describe('recovery ledger footer', () => {
  test('states the shared ceiling rule beneath the ledger rows', () => {
    const text = renderToStaticMarkup(
      createElement(RecoveryLedger, {
        recovery: {
          ceilingCents: 120_000,
          postedCents: 70_000,
          remainingCents: 50_000,
          sources: [
            { source: 'aid', postedCents: 20_000, enablingTool: 'claim_disaster_aid' },
            { source: 'insurance', postedCents: 50_000, enablingTool: 'file_insurance_claim' },
          ],
        },
      }),
    );
    expect(text).toContain(
      'Recovery posts against this one shared ceiling per event, field and',
    );
    expect(text).toContain('aid and insurance draw from it');
  });
});
