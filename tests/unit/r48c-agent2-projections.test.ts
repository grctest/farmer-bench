/** Round-48c agent-2 sweep: land-auction countdown on the entity record. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../src/farmbench/catalog/loader.ts';
import { buildStartingState } from '../../src/farmbench/engine/scenario.ts';
import { collectEntityRecords } from '../../src/_elysia/app/src/sessions/records.ts';
import { auctionRows } from '../../src/_astro/src/game/land-plan.ts';

const catalog = await loadCatalogBundle();

describe('land auction countdown', () => {
  test('derives daysUntilClose on the lot record and its auction row', () => {
    const base = buildStartingState(catalog);
    const state = {
      ...base,
      clock: { ...base.clock, yearIndex: 0, day: 10, phase: 'morning' as const },
      landAuctions: {
        lots: [
          {
            id: 'LOT-1',
            parcelId: 'P-1',
            kind: 'sale' as const,
            acres: 80,
            openingBidCents: 100_000,
            reservePriceCents: 150_000,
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
    expect(lot?.fields?.['daysUntilClose']).toBe(3);
    expect(lot?.fields?.['isOpen']).toBe(true);
    const rows = auctionRows(records);
    expect(rows.find((row) => row.id === 'LOT-1')?.daysUntilClose).toBe(3);
  });
});
