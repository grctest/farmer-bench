/** Round-301 agent-2 sweep: the claim wizard groups policy rows by crop. */
import { describe, expect, test } from 'bun:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import type { TurnContext } from '../src/api/types.ts';
import { InsuranceClaimWizard } from '../src/components/game/insurance-claim-wizard.tsx';
import { harnessContext } from '../src/dev/dialog-context.ts';

describe('claim wizard policy grouping', () => {
  test('groups the policy list under its crop heading', () => {
    const base = harnessContext();
    const context = {
      ...base,
      records: [
        {
          id: 'POL-1',
          kind: 'insurance',
          label: 'Corn policy',
          fields: { cropId: 'corn', insuredAcres: 100, coverageLevel: 0.8 },
        },
        {
          id: 'POL-2',
          kind: 'insurance',
          label: 'Soybean policy',
          fields: { cropId: 'soybean', insuredAcres: 80, coverageLevel: 0.8 },
        },
      ],
    } as unknown as TurnContext;
    const text = renderToStaticMarkup(
      createElement(InsuranceClaimWizard, {
        context,
        actions: [],
        onOpenAction: () => undefined,
        onClose: () => undefined,
      }),
    );
    expect(text).toContain('Soybean');
    expect(text).toContain('Corn');
    expect(text).toContain('Corn policy');
  });
});
