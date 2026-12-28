/** Round-362f agent-2 sweep: the latest complaint delta sits beside the counterparty name. */
import { describe, expect, test } from 'bun:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import type { EntityRecordView } from '../src/api/types.ts';
import { CounterpartyPanel } from '../src/components/game/counterparty-panel.tsx';

const community = {
  standing: {
    complaintChain: [
      { neighbourId: 'NPC-1', standingDelta: -6, day: 4, kind: 'drift' },
    ],
  },
  neighbours: [
    { id: 'NPC-1', kind: 'neighbour', name: 'Hansen', standing: 60 },
  ],
  reputation: [],
};

describe('complaint delta beside the counterparty name', () => {
  test('renders the latest complaint standing delta in the row', () => {
    const html = renderToStaticMarkup(
      createElement(CounterpartyPanel, {
        records: [] as EntityRecordView[],
        community,
        actions: [] as never,
        onOpenAction: () => undefined,
      }),
    );
    expect(html).toContain('Hansen');
    expect(html).toContain('-6 standing');
  });
});
