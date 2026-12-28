/** Round-347 agent-2 sweep: fast-bearing teaching and the block's next harvest year. */
import { describe, expect, test } from 'bun:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import type { TurnContext } from '../src/api/types.ts';
import { PerennialDesk } from '../src/components/game/perennial-desk.tsx';
import { harnessContext } from '../src/dev/dialog-context.ts';
import { blockPlan } from '../src/game/perennial-plan.ts';

describe('perennial fast-bearing teaching', () => {
  test('names the next harvest year from the published block field', () => {
    const plan = blockPlan(
      {
        id: 'F-001',
        kind: 'perennialBlock',
        fields: {
          fieldId: 'F-001',
          cropId: 'strawberry',
          yearsToBearing: 1,
          nextHarvestYearIndex: 1,
        },
      },
      10,
    );
    const line = plan.lines.find((entry) => entry.label === 'Next harvest year');
    expect(line?.value).toBe('Year 1');
  });

  test('mentions the fast-bearing profile in the empty-state permanently', () => {
    const base = harnessContext();
    const context = {
      ...base,
      desks: {
        ...(base.desks ?? {}),
        catalogues: {
          ...(base.desks?.catalogues ?? {}),
          perennialCrops: [
            { id: 'strawberry', label: 'Strawberry planting', bearingAgeYears: 1 },
            { id: 'apple', label: 'Apple orchard', bearingAgeYears: 4 },
          ],
        },
      },
    } as unknown as TurnContext;
    const html = renderToStaticMarkup(
      createElement(PerennialDesk, {
        context,
        detail: undefined,
        actions: [],
        onOpenAction: () => undefined,
      }),
    );
    expect(html).toContain('fast-bearing');
    expect(html).toContain('Strawberry planting');
    expect(html).toContain('bears in year 1');
  });
});
