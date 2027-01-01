/** Round-195 agent-2 sweep: land auctions show the engine reserve guide, not the catalog reserve. */
import { describe, expect, test } from 'bun:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { loadCatalogBundle } from '../../farmbench/catalog/loader.ts';
import {
  bindObservationCatalog,
  buildSalesObservationSlices,
} from '../../farmbench/engine/observe-views.ts';
import { buildStartingState } from '../../farmbench/engine/scenario.ts';
import type { FarmState } from '../../farmbench/engine/state/types.ts';
import type { TurnContext } from '../src/api/types.ts';
import { LandDesk } from '../src/components/game/land-desk.tsx';

const catalog = await loadCatalogBundle();

describe('land auction reserve guidance', () => {
  test('observation publishes the engine soil/cycle reserve guide', () => {
    const base = buildStartingState(catalog);
    const auction = catalog.landAuctions.auctions[0];
    const parcel = catalog.parcels.parcels.find(
      (candidate) => candidate.id === auction?.parcel_id,
    );
    if (auction === undefined || parcel === undefined) {
      throw new Error('catalog has no auction/parcel pair');
    }
    const state: FarmState = {
      ...base,
      landAuctions: {
        lots: [
          {
            id: auction.id,
            parcelId: auction.parcel_id,
            kind: auction.kind,
            acres: parcel.acres,
            openingBidCents: auction.opening_bid_cents,
            ...(auction.reserve_price_cents === null
              ? {}
              : { reservePriceCents: auction.reserve_price_cents }),
            ...(auction.rent_cents_per_acre === null
              ? {}
              : { rentCentsPerAcre: auction.rent_cents_per_acre }),
            opensYearIndex: base.clock.yearIndex,
            opensDay: auction.opens_day,
            closesYearIndex: base.clock.yearIndex,
            closesDay: auction.closes_day,
            status: 'open',
          },
        ],
      },
    } as FarmState;
    bindObservationCatalog(catalog);
    const lots =
      buildSalesObservationSlices(state, false)?.auctions?.land ?? [];
    const lot = lots.find((candidate) => candidate.lotId === auction.id);
    expect(typeof lot?.engineReserveCentsPerAcre).toBe('number');
    expect(lot?.engineReserveCentsPerAcre).toBeGreaterThan(0);
  });

  test('the land desk renders the guide and withholds the exact reserve', () => {
    const context = {
      session: { day: 10, yearIndex: 0 },
      fields: [],
      records: [],
      deadlines: [],
      alerts: [],
      notices: [],
      desks: {
        sales: {
          auctions: {
            land: [
              {
                lotId: 'auction_hill_quarter_rent',
                parcelId: 'hill_quarter_160',
                kind: 'rent',
                status: 'open',
                openingBidCents: 26_000,
                reserveCents: 4_480_000,
                reserveCentsPerAcre: 28_000,
                engineReserveCentsPerAcre: 3_500,
                windowStatus: 'open',
                isOpen: true,
                daysUntilClose: 10,
              },
            ],
          },
        },
      },
    } as unknown as TurnContext;
    const text = renderToStaticMarkup(
      createElement(LandDesk, {
        context,
        actions: [],
        onOpenAction: () => undefined,
        detail: undefined,
      }),
    );
    expect(text).toContain('Reserve guide /ac');
    expect(text).toContain('$35.00');
    expect(text).not.toContain('$44,800.00');
    expect(text).not.toContain('$280.00');
  });
});
