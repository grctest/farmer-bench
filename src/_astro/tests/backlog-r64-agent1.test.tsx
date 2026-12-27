/** Round-64: the crop desk names the rotation wait-until year and alternative. */
import { describe, expect, test } from 'bun:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import type { TurnContext } from '../src/api/types.ts';
import { CropDesk } from '../src/components/game/crop-desk.tsx';
import { harnessContext } from '../src/dev/dialog-context.ts';

// @lat: [[unit-dashboard-web#Web dashboard tests#backlog-r64-agent1]]
describe('crop desk rotation refusal copy', () => {
  test('renders wait-until year and an alternative crop', () => {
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
          desks: {
            crop: {
              fieldHistory: [
                {
                  fieldId: 'F-001',
                  seasons: ['corn'],
                  distinctCrops: 1,
                  rotation: {
                    cropId: 'potato',
                    accepted: false,
                    rejected: true,
                    requiredIntervalYears: 3,
                    consecutiveYears: 1,
                    reasons: ['potato should wait 3 years; only 1 elapsed'],
                    advice: 'rotate potato to another crop',
                    waitUntilYearIndex: 12,
                    alternativeCropId: 'soybean',
                  },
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
    expect(markup).toContain('Wait until year 13');
    expect(markup).toContain('plant Soybean instead');
  });
});
