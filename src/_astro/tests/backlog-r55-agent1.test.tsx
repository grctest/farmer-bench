/** Round-55: crop desk shows the published perennial stand-year / cut cycle. */
import { describe, expect, test } from 'bun:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import type { TurnContext } from '../src/api/types.ts';
import { CropDesk } from '../src/components/game/crop-desk.tsx';
import { harnessContext } from '../src/dev/dialog-context.ts';

// @lat: [[unit-dashboard-web#Web dashboard tests#backlog-r55-agent1]]
describe('crop desk stand-year cut cycle', () => {
  test('shows stand year and cut index from the published crop block', () => {
    const markup = renderToStaticMarkup(
      createElement(CropDesk, {
        context: {
          ...harnessContext(),
          fields: [
            {
              fieldId: 'F-001',
              id: 'F-001',
              acres: 30,
              crop: {
                id: 'alfalfa',
                stage: 'vegetative',
                standAgeYears: 2,
                cutIndex: 1,
                expectedCutsPerYear: 4,
                forageStage: 'early_vegetative',
              },
            },
          ],
          crops: [],
        } as unknown as TurnContext,
        detail: undefined,
        actions: [],
        onOpenAction: () => undefined,
      }),
    );
    expect(markup).toContain('Stand year 2');
    expect(markup).toContain('Cut 1 of 4');
    expect(markup).toContain('early_vegetative');
  });

  test('prints no cut cycle for a crop without those fields', () => {
    const markup = renderToStaticMarkup(
      createElement(CropDesk, {
        context: {
          ...harnessContext(),
          fields: [
            {
              fieldId: 'F-001',
              id: 'F-001',
              acres: 30,
              crop: { id: 'corn', stage: 'vegetative' },
            },
          ],
          crops: [],
        } as unknown as TurnContext,
        detail: undefined,
        actions: [],
        onOpenAction: () => undefined,
      }),
    );
    expect(markup).not.toContain('Stand year');
  });
});
