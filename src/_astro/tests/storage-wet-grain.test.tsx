import { describe, expect, test } from 'bun:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import type { TurnContext } from '../src/api/types.ts';
import { lotHoldReason, StorageDesk } from '../src/components/game/storage-desk.tsx';

// @lat: [[unit-dashboard-web#Web dashboard tests#storage-wet-grain]]
function context(): TurnContext {
  return {
    turnId: 't-1',
    session: { day: 10, yearIndex: 0, phase: 'morning', roundsLeft: 4 },
    observation: undefined,
    weather: { today: null, days: [] },
    alerts: [],
    deadlines: [],
    fields: [],
    herds: [],
    workOrders: [],
    machines: [],
    workers: [],
    housings: [],
    inventory: [],
    crops: [],
    products: [{ productId: 'corn', name: 'Corn' }],
    records: [],
    marketPrices: [],
    finance: { cashCents: 0, debtCents: 0, operatingLineCents: 0 },
    tools: [],
    roundBudget: { used: 0, left: 3, max: 3 },
    desks: {
      storage: {
        active: true,
        structures: [],
        lots: [
          {
            lotId: 'L-1',
            productId: 'corn',
            quantity: 100,
            unit: 'bu',
            moisturePct: 18,
            safeStorageMoistureMinPct: 13,
            safeStorageMoistureMaxPct: 15,
          },
        ],
        alerts: [],
        unpublished: [],
        binEntrySafety: {
          oxygenPct: 21,
          safeOxygenPct: 21,
          oxygenSource: 'engine_safe_air_default',
          crustedGrain: false,
          harnessUsed: true,
          standbyObserver: false,
          harnessSource: 'persisted_ppe_stock',
          observerSource: 'none',
        },
      },
    },
  } as unknown as TurnContext;
}

describe('storage desk wet grain alert', () => {
  test('flags a lot above the safe storage moisture band', () => {
    const html = renderToStaticMarkup(
      createElement(StorageDesk, {
        context: context(),
        actions: [],
        onOpenAction: () => undefined,
      }),
    );
    expect(html).toContain('WET_GRAIN');
    expect(html).toContain('above the 15% safe storage max');
    expect(html).toContain('Cover: not tracked');
    expect(html).toContain('Bin entry checklist');
    expect(html).toContain('Crusted grain: no');
  });

  test('renders baled forage storage authority, grade and sale block', () => {
    const base = context() as unknown as Record<string, unknown>;
    base['desks'] = {
      storage: (base['desks'] as Record<string, unknown>)['storage'],
      equipment: {
        forageLots: [
          {
            lotId: 'FORAGE-LOT-1',
            inventoryLotId: 'INV-FORAGE-1',
            fieldId: 'F-1',
            cropId: 'alfalfa',
            moisturePct: 26,
            qualityPct: 70,
            quantityKg: 500,
            valueCentsPerKg: 20,
            storageId: 'barn',
            storageLabel: 'barn',
            storageMonthlyLossPct: 1.5,
            grade: 'fair',
            daysStored: 12,
            saleBlockedReason: 'WET_BALING_COMBUSTION_RISK',
          },
        ],
      },
    };
    const html = renderToStaticMarkup(
      createElement(StorageDesk, {
        context: base as unknown as TurnContext,
        actions: [],
        onOpenAction: () => undefined,
      }),
    );
    expect(html).toContain('Baled forage');
    expect(html).toContain('1.5%/mo loss');
    expect(html).toContain('fair');
    expect(html).toContain('WET_BALING_COMBUSTION_RISK');
    expect(html).toContain('12 d stored');
  });

  test('reads the published quarantine hold instead of guessing from grade', () => {
    expect(lotHoldReason({ quarantined: true })).toBe('quarantined');
    expect(lotHoldReason({ holdReason: 'feed_hazard' })).toBe('feed_hazard');
    expect(lotHoldReason({})).toBeUndefined();
  });
});
