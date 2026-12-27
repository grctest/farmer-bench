/** Round-259 agent-2 sweep: amendment expiry is compared against the crop planting window. */
import { describe, expect, test } from 'bun:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { CropDesk } from '../src/components/game/crop-desk.tsx';
import { harnessContext } from '../src/dev/dialog-context.ts';

describe('amendment expiry versus planting window', () => {
  test('flags an amendment that expires before the crop planting window', () => {
    const base = harnessContext();
    const firstCropId = String(
      (base.crops[0] as Record<string, unknown>)['cropId'] ?? 'corn',
    );
    const crops = base.crops.map((crop, index) =>
      index === 0
        ? {
            ...(crop as Record<string, unknown>),
            plantingWindow: {
              start: { month: 4, day: 15 },
              end: { month: 5, day: 20 },
            },
          }
        : crop,
    );
    const fields = base.fields.map((field, index) =>
      index === 0
        ? {
            ...(field as Record<string, unknown>),
            crop: { cropId: firstCropId },
            amendmentProfile: {
              records: [
                {
                  id: 'AM-1',
                  amendmentId: 'lime',
                  name: 'Lime',
                  appliedYearIndex: 0,
                  appliedDay: 20,
                  durationDays: 30,
                  elapsedDays: 10,
                  remainingDays: 20,
                  active: true,
                },
              ],
            },
          }
        : field,
    );
    const html = renderToStaticMarkup(
      createElement(CropDesk, {
        context: { ...base, fields, crops },
        actions: [],
        onOpenAction: () => undefined,
        detail: undefined,
      }),
    );
    expect(html).toContain('before the planting window (day 105)');
  });
});
