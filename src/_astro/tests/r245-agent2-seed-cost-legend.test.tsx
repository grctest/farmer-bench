/** Round-245 agent-2 sweep: the variety table explains the seed-cost sign and the missing dollar delta. */
import { describe, expect, test } from 'bun:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { CropDesk } from '../src/components/game/crop-desk.tsx';
import { harnessContext } from '../src/dev/dialog-context.ts';

describe('seed cost vs base legend', () => {
  test('names the sign meaning and the missing dollar delta', () => {
    const base = harnessContext();
    const crops = base.crops.map((crop, index) =>
      index === 0
        ? {
            ...(crop as Record<string, unknown>),
            varieties: [
              {
                id: 'var-1',
                name: 'Early test',
                maturityOffsetDays: -5,
                yieldPotentialPct: 102,
                diseaseResistancePct: 60,
                seedCostPremiumPct: -8,
              },
            ],
          }
        : crop,
    );
    const html = renderToStaticMarkup(
      createElement(CropDesk, {
        context: { ...base, crops },
        actions: [],
        onOpenAction: () => undefined,
        detail: undefined,
      }),
    );
    expect(html).toContain('Early test');
    expect(html).toContain(
      'a negative percentage is cheaper than the base variety',
    );
    expect(html).toContain(
      'a dollar delta is not published because the base seed price is not in the slice',
    );
  });
});
