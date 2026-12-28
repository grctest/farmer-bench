/** Round-49: canopy conditions (wetness, susceptibility, pressure) reach pest desk. */
import { describe, expect, test } from 'bun:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import type { TurnContext } from '../src/api/types.ts';
import { PestDesk } from '../src/components/game/pest-desk.tsx';
import { harnessContext } from '../src/dev/dialog-context.ts';

// @lat: [[unit-dashboard-web#Web dashboard tests#backlog-r49-agent1]]
function renderDesk(fieldPest: Record<string, unknown>): string {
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
                    leafWetnessThresholdHours: 12,
                  },
                ],
                ...fieldPest,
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

describe('pest desk canopy conditions', () => {
  test('shows leaf wetness, canopy susceptibility and infection pressure', () => {
    const markup = renderDesk({
      leafWetnessHours: 14,
      infectionPressure: 0.3,
      canopySusceptibility: 0.65,
    });
    expect(markup).toContain('Canopy conditions');
    expect(markup).toContain('14 h');
    expect(markup).toContain('12 h threshold');
    expect(markup).toContain('65%');
    expect(markup).toContain('Infection pressure');
  });

  test('omits the block when no canopy conditions are published', () => {
    const markup = renderDesk({});
    expect(markup).not.toContain('Canopy conditions');
  });

  test('marks a scouted target as present on its profile chip', () => {    const markup = renderToStaticMarkup(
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
                      present: true,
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
    expect(markup).toContain('present');
  });

  test('shows the predicted flowering day on the field pest card', () => {
    const markup = renderDesk({ predictedFloweringDay: 215 });
    expect(markup).toContain('predicted flowering day 215');
  });
});
