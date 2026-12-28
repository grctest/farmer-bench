/** Round-360c agent-2 sweep: the pest desk warns about the bloom bee hazard before a spray is chosen. */
import { describe, expect, test } from 'bun:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import type { TurnContext } from '../src/api/types.ts';
import { PestDesk } from '../src/components/game/pest-desk.tsx';
import { harnessContext } from '../src/dev/dialog-context.ts';

function renderDesk(hiveRisk: boolean): string {
  return renderToStaticMarkup(
    createElement(PestDesk, {
      context: {
        ...harnessContext(),
        fields: [
          {
            fieldId: 'F-001',
            id: 'F-001',
            cropId: 'corn',
            pollination: { bloomSprayHiveRisk: hiveRisk },
          },
        ],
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

describe('bee hazard pre-spray warning', () => {
  test('shows the pre-spray warning next to the field header', () => {
    const markup = renderDesk(true);
    expect(markup).toContain('Pre-spray warning');
    expect(markup).toContain('foraging hives are beside this field at bloom');
  });

  test('omits the warning when the field reports no hive risk', () => {
    expect(renderDesk(false)).not.toContain('Pre-spray warning');
  });
});
