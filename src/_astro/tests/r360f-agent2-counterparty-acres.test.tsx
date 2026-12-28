/** Round-360f agent-2 sweep: counterparty rows carry the published acreage. */
import { describe, expect, test } from 'bun:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import type { EntityRecordView } from '../src/api/types.ts';
import { CounterpartyPanel } from '../src/components/game/counterparty-panel.tsx';
import { counterparties } from '../src/game/counterparty-plan.ts';

const community = {
  neighbours: [
    { id: 'NPC-1', kind: 'landlord', name: 'Hansen', acres: 120, standing: 70 },
  ],
};

describe('counterparty acreage', () => {
  test('reads acres from the community neighbour row', () => {
    const rows = counterparties([] as EntityRecordView[], community);
    const neighbour = rows.find((row) => row.id === 'NPC-1');
    expect(neighbour?.acres).toBe(120);
    expect(neighbour?.name).toBe('Hansen');
  });

  test('renders the acreage beside the counterparty name', () => {
    const html = renderToStaticMarkup(
      createElement(CounterpartyPanel, {
        records: [] as EntityRecordView[],
        community,
        actions: [] as never,
        onOpenAction: () => undefined,
      }),
    );
    expect(html).toContain('Hansen');
    expect(html).toContain('120 ac');
  });
});
