/** Round-272 agent-2 sweep: the lowest-efficacy beneficial row is framed as the lowest band. */
import { describe, expect, test } from 'bun:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import type { TurnContext } from '../src/api/types.ts';
import { PestDesk } from '../src/components/game/pest-desk.tsx';
import { harnessContext } from '../src/dev/dialog-context.ts';

describe('beneficial planner lowest band', () => {
  test('marks the lowest efficacy row and explains the band', () => {
    const base = harnessContext();
    const context = {
      ...base,
      records: [
        {
          id: 'SC-1',
          kind: 'pest_scout',
          label: 'Scouting record',
          fields: { pestId: 'aphid' },
        },
      ],
      desks: {
        ...(base.desks ?? {}),
        beneficials: {
          profiles: [
            {
              id: 'ladybug',
              name: 'Lady beetles',
              targetPestIds: ['aphid'],
              efficacy: 0.6,
              costCentsPerAcre: 500,
              persistenceDays: 20,
            },
            {
              id: 'lacewing',
              name: 'Lacewings',
              targetPestIds: ['aphid'],
              efficacy: 0.25,
              costCentsPerAcre: 400,
              persistenceDays: 15,
            },
          ],
        },
      },
    } as unknown as TurnContext;
    const markup = renderToStaticMarkup(
      createElement(PestDesk, {
        context,
        detail: undefined,
        actions: [],
        onOpenAction: () => undefined,
      }),
    );
    expect(markup).toContain('lowest band');
  });
});
