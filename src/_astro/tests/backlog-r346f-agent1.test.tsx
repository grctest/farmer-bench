/** Round-346f: manure desk shows a digestate inventory card from blocked lots. */
import { describe, expect, test } from 'bun:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { ManureDesk } from '../src/components/game/manure-desk.tsx';
import { harnessContext } from '../src/dev/dialog-context.ts';

// @lat: [[unit-dashboard-web#Web dashboard tests#backlog-r346f-agent1]]
describe('manure desk digestate inventory', () => {
  test('renders a digestate inventory card for blocked digestate lots', () => {
    const base = harnessContext();
    const markup = renderToStaticMarkup(
      createElement(ManureDesk, {
        context: {
          ...base,
          desks: {
            ...base.desks,
            sales: {
              ...(base.desks?.sales ?? {}),
              saleableLots: [
                {
                  lotId: 'LOT-DIG-1',
                  cropId: 'digestate',
                  quantity: 1200,
                  unit: 'kg',
                  grade: null,
                  basePriceCentsPerUnit: 0,
                  netQuoteCentsPerUnit: 0,
                  sellable: false,
                  blockedReason: 'digestate is applied to fields rather than sold',
                  blockedTool: 'apply_digestate',
                  moisturePct: null,
                  testWeightLbPerBu: null,
                },
              ],
            },
          },
        },
        detail: undefined,
        actions: [],
        onOpenAction: () => undefined,
      }),
    );
    expect(markup).toContain('Digestate inventory');
    expect(markup).toContain('LOT-DIG-1');
    expect(markup).toContain('1200 kg');
    expect(markup).toContain('digestate is applied to fields rather than sold');
  });
});
