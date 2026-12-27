/** Round-184 agent-2 sweep: dead-stock carcass rows on the Manure waste board. */
import { describe, expect, test } from 'bun:test';
import { createElement, type ComponentProps } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import type { TurnContext } from '../src/api/types.ts';
import { ManureDesk } from '../src/components/game/manure-desk.tsx';

function contextWithCarcass(disposed: boolean): TurnContext {
  return {
    records: [],
    deadlines: [],
    alerts: [],
    notices: [],
    session: { day: 10, yearIndex: 0 },
    desks: {
      manure: {
        facilities: [],
        storageKinds: [],
        windrows: [],
        applications: [],
        mmp: {
          planFiled: true,
          annualUpdateDue: false,
          annualUpdateOverdue: false,
          overduePenaltyCents: 0,
          recordCount: 0,
          thresholdAu: 500,
          initialFeePaid: false,
          anniversaryMonth: null,
        },
        carcass: [
          {
            herdId: 'H-7',
            deathDay: 9,
            deadlineHours: 24,
            disposed,
            daysSinceDeath: 1,
            enablingTool: 'dispose_dead_stock',
          },
        ],
        unpublished: [],
      },
    },
  } as unknown as TurnContext;
}

const actions = [
  {
    id: 'dispose',
    toolName: 'dispose_dead_stock',
    label: 'Dispose dead stock',
    description: 'Dispose of a dead animal',
    available: true,
    propertyKeys: [],
  },
] as unknown as ComponentProps<typeof ManureDesk>['actions'];

describe('manure dead-stock carcass rows', () => {
  test('renders the herd, deadline and dispose action', () => {
    const text = renderToStaticMarkup(
      createElement(ManureDesk, {
        context: contextWithCarcass(false),
        actions,
        onOpenAction: () => undefined,
        detail: undefined,
      }),
    );
    expect(text).toContain('Dead stock');
    expect(text).toContain('H 7');
    expect(text).toContain('not disposed');
    expect(text).toContain('24 h disposal deadline');
    expect(text).toContain('Dispose dead stock');
  });

  test('a disposed carcass shows its state without the action', () => {
    const text = renderToStaticMarkup(
      createElement(ManureDesk, {
        context: contextWithCarcass(true),
        actions,
        onOpenAction: () => undefined,
        detail: undefined,
      }),
    );
    expect(text).toContain('disposed');
    expect(text).not.toContain('not disposed');
    expect(text).not.toContain('Dispose dead stock');
  });
});
