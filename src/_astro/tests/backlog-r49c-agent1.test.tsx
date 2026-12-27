/** Round-49c: the crop desk shows per-variety planted acres and seed need. */
import { describe, expect, test } from 'bun:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import type { TurnContext } from '../src/api/types.ts';
import { CropDesk } from '../src/components/game/crop-desk.tsx';
import { harnessContext } from '../src/dev/dialog-context.ts';

// @lat: [[unit-dashboard-web#Web dashboard tests#backlog-r49c-agent1]]
describe('crop desk per-variety seed need', () => {
  test('shows planted acres and seed needed for the planted variety', () => {
    const markup = renderToStaticMarkup(
      createElement(CropDesk, {
        context: {
          ...harnessContext(),
          fields: [
            {
              fieldId: 'F-001',
              id: 'F-001',
              acres: 40,
              crop: { id: 'corn', stage: 'vegetative', varietyId: 'corn_pioneer' },
            },
          ],
          crops: [
            {
              cropId: 'corn',
              name: 'Corn',
              seedRateQuantity: 32000,
              seedRateUnit: 'seeds/ac',
              varieties: [
                {
                  id: 'corn_pioneer',
                  name: 'Pioneer 1234',
                  maturityOffsetDays: -3,
                  yieldPotentialPct: 4,
                  diseaseResistancePct: 2,
                  seedCostPremiumPct: 5,
                },
              ],
            },
          ],
        } as unknown as TurnContext,
        detail: undefined,
        actions: [],
        onOpenAction: () => undefined,
      }),
    );
    expect(markup).toContain('Pioneer 1234');
    expect(markup).toContain('40 ac planted');
    expect(markup).toContain('seed 1280000 seeds');
  });
});
