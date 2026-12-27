/** Round 172: neighbours desk renders published community equipment loans. */
import { describe, expect, test } from 'bun:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import type { TurnContext } from '../src/api/types.ts';
import { NeighboursDesk } from '../src/components/game/neighbours-desk.tsx';
import { harnessContext } from '../src/dev/dialog-context.ts';

// @lat: [[unit-dashboard-web#Web dashboard tests#r172-agent3-equipment-loans]]
describe('community equipment loans', () => {
  test('renders the loan machine, direction and due day', () => {
    const base = harnessContext() as unknown as TurnContext;
    const html = renderToStaticMarkup(
      createElement(NeighboursDesk, {
        context: {
          ...base,
          machines: [{ machineId: 'M-1', name: 'Loader' }],
          desks: {
            ...(base.desks ?? {}),
            community: {
              equipmentLoans: [
                {
                  id: 'LOAN-1',
                  machineId: 'M-1',
                  neighbourId: 'NPC-1',
                  direction: 'lend',
                  dueDay: 50,
                  status: 'on_loan',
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
    expect(html).toContain('Equipment loans');
    expect(html).toContain('Loader');
    expect(html).toContain('due day 50');
  });
});
