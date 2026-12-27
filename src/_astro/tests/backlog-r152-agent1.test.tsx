/** Round-152: pest desk profile cards publish threshold, cost and condition facts. */
import { describe, expect, test } from 'bun:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import type { TurnContext } from '../src/api/types.ts';
import { PestDesk } from '../src/components/game/pest-desk.tsx';
import { harnessContext } from '../src/dev/dialog-context.ts';

// @lat: [[unit-dashboard-web#Web dashboard tests#backlog-r152-agent1]]
function renderDesk(): string {
  return renderToStaticMarkup(
    createElement(PestDesk, {
      context: {
        ...harnessContext(),
        fields: [{ fieldId: 'F-001', id: 'F-001', cropId: 'corn' }],
        desks: {
          pest: {
            fieldPests: [
              {
                fieldId: 'F-001',
                cropId: 'corn',
                profiles: [
                  {
                    profileId: 'gray_leaf_spot',
                    name: 'Gray leaf spot',
                    kind: 'disease',
                    actionThreshold: 0.2,
                    maxYieldLossPct: 0.18,
                    provisional: false,
                    treatmentCostCentsPerAcre: 1000,
                    treatmentEfficacy: 0.65,
                    susceptibleStages: ['vt', 'r1'],
                    degreeDayThreshold: 450,
                    leafWetnessThresholdHours: 12,
                  },
                ],
              },
            ],
          },
        },
      } as unknown as TurnContext,
      detail: undefined,
      actions: [],
      onOpenAction: () => undefined,
    }),
  );
}

describe('pest desk profile facts', () => {
  test('renders the published threshold, treatment cost, efficacy and condition facts', () => {
    const markup = renderDesk();
    expect(markup).toContain('threshold 20%');
    expect(markup).toContain('up to 18% loss');
    expect(markup).toContain('treatment $10.00/ac');
    expect(markup).toContain('65% efficacy');
    expect(markup).toContain('stages vt, r1');
    expect(markup).toContain('450 °C·d');
    expect(markup).toContain('12 h leaf wetness');
  });
});
