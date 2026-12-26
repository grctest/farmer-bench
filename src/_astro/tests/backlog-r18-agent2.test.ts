import { describe, expect, test } from 'bun:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import type { TurnContext } from '../src/api/types.ts';
import {
  activeDomainRows,
  FarmDesk,
  OpportunityBoard,
} from '../src/components/game/farm-desk.tsx';

function context(overrides: Record<string, unknown> = {}): TurnContext {
  return {
    session: { day: 12, phase: 'morning' },
    finance: { cashCents: 100_000, debtCents: 0 },
    alerts: [],
    deadlines: [],
    workOrders: [],
    ...overrides,
  } as unknown as TurnContext;
}

describe('farm desk active domain strip', () => {
  const coverage = {
    rows: [
      {
        domain: 'apiary',
        active: true,
        state: 'missing',
        note: 'hives not set up',
        tools: 2,
        opportunities: 0,
      },
      {
        domain: 'crops',
        active: true,
        state: 'present',
        note: '',
        tools: 6,
        opportunities: 3,
      },
      {
        domain: 'manure',
        active: true,
        state: 'present',
        note: 'no haul this phase',
        tools: 2,
        opportunities: 0,
      },
      {
        domain: 'livestock',
        active: false,
        state: 'inactive',
        note: '',
        tools: 3,
        opportunities: 0,
      },
    ],
    activeCount: 3,
    toolsBasis: 'test',
    unpublished: [],
  };

  test('activeDomainRows keeps only active enterprises', () => {
    const rows = activeDomainRows(context({ desks: { domainCoverage: coverage } }));
    expect(rows.map((row) => row.domain)).toEqual([
      'apiary',
      'crops',
      'manure',
    ]);
    expect(rows[0]?.state).toBe('missing');
    expect(rows[1]?.opportunities).toBe(3);
    expect(rows[2]?.opportunities).toBe(0);
  });

  test('FarmDesk lifts active-domain status out of the collapsed disclosures', () => {
    const html = renderToStaticMarkup(
      createElement(FarmDesk, {
        context: context({ desks: { domainCoverage: coverage } }),
        actions: [],
      }),
    );
    expect(html).toContain('Active domains');
    expect(html).toContain('needs setup');
    expect(html).toContain('3 levers today');
    expect(html).toContain('no lever today');
    expect(html).toContain('no recency is claimed');
  });

  test('opportunity board does not claim a recency the engine omits', () => {
    const html = renderToStaticMarkup(
      createElement(OpportunityBoard, {
        context: context({
          opportunities: [
            {
              id: 'crop',
              label: 'Plant a crop',
              tool: 'plant_field',
              requires: 'a field',
              enablingTool: 'plant_field',
              available: true,
              rank: 1,
            },
          ],
          tools: [{ name: 'plant_field', domain: 'field_work' }],
          opportunityCandidates: 1,
        }),
        actions: [],
      }),
    );
    expect(html).toContain('static relevance rank');
    expect(html).toContain('not by recency');
  });
});
