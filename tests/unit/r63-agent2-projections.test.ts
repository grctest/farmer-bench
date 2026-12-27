/** Round-63 agent-2 sweep: land-auction neighbour bid projection. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../src/farmbench/catalog/loader.ts';
import { buildStartingState } from '../../src/farmbench/engine/scenario.ts';
import { collectEntityRecords } from '../../src/_elysia/app/src/sessions/records.ts';
import { auctionRows } from '../../src/_astro/src/game/land-plan.ts';

const catalog = await loadCatalogBundle();

describe('land auction neighbour bids', () => {
  test('publishes top neighbour bid and bid count on the lot record', () => {
    const base = buildStartingState(catalog);
    const state = {
      ...base,
      clock: { ...base.clock, yearIndex: 0, day: 10, phase: 'morning' as const },
      neighbours: [
        {
          id: 'N-1',
          name: 'Hansen',
          kind: 'farm' as const,
          acres: 120,
          distanceKm: 4,
          bearing: 'north' as const,
          sensitiveCrop: false,
          waterBody: false,
          standing: 80,
          complaints: 0,
        },
        {
          id: 'N-2',
          name: 'Orchard',
          kind: 'farm' as const,
          acres: 80,
          distanceKm: 12,
          bearing: 'east' as const,
          sensitiveCrop: false,
          waterBody: false,
          standing: 55,
          complaints: 0,
        },
      ],
      landAuctions: {
        lots: [
          {
            id: 'LOT-1',
            parcelId: 'P-1',
            kind: 'sale' as const,
            acres: 80,
            openingBidCents: 600_000,
            reservePriceCents: 640_000,
            opensYearIndex: 0,
            opensDay: 8,
            closesYearIndex: 0,
            closesDay: 13,
            status: 'open' as const,
          },
        ],
        renegotiations: [],
      },
    };
    const records = collectEntityRecords(state as never);
    const lot = records.find((record) => record.id === 'LOT-1');
    expect(lot?.fields?.['topNeighbourBidCentsPerAcre']).toBeGreaterThan(0);
    expect(lot?.fields?.['neighbourBidCount']).toBe(2);
    const rows = auctionRows(records);
    const row = rows.find((entry) => entry.id === 'LOT-1');
    expect(row?.topNeighbourBidCentsPerAcre).toBe(
      lot?.fields?.['topNeighbourBidCentsPerAcre'],
    );
    expect(row?.neighbourBidCount).toBe(2);
  });
});
