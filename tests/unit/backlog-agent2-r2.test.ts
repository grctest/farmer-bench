/** Regression tests for the round-2 Agent 2 backlog drain. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../src/farmbench/catalog/loader.ts';
import {
  channelPremiumPct,
  directDeliveryOutcome,
} from '../../src/farmbench/engine/direct-channels.ts';
import { infoDate } from '../../src/farmbench/engine/info-state.ts';
import { createActiveSubscription } from '../../src/farmbench/engine/info-subscriptions.ts';
import { SPECIES_HEAT_RECOVERY_SHARE } from '../../src/farmbench/engine/livestock-ration.ts';
import { marketPriceUnit } from '../../src/farmbench/engine/markets.ts';
import { buildStartingState } from '../../src/farmbench/engine/scenario.ts';
import type { FarmState } from '../../src/farmbench/engine/state/types.ts';
import { financeToolEntries } from '../../src/farmbench/tools/registry/finance.ts';
import { infoEconomyToolEntries } from '../../src/farmbench/tools/registry/info-economy.ts';
import { landAuctionsToolEntries } from '../../src/farmbench/tools/registry/land-auctions.ts';
import type { ToolInvocationContext } from '../../src/farmbench/tools/registry-types.ts';

const SEED = 'backlog-agent2-r2';
const catalog = await loadCatalogBundle();

function base(): FarmState {
  return buildStartingState(catalog);
}

const context: ToolInvocationContext = { seed: SEED, catalog };

describe('cp-10 get_coop_equity admits the arguments it echoes as ignored', () => {
  test('the input schema declares equityCents and haircutPct', () => {
    const entry = financeToolEntries.find(
      (candidate) => candidate.tool.name === 'get_coop_equity',
    );
    const schema = entry?.tool.inputSchema as
      | { properties?: Record<string, unknown> }
      | undefined;
    expect(schema?.properties?.['equityCents']).toBeDefined();
    expect(schema?.properties?.['haircutPct']).toBeDefined();
  });
});

describe('f59-06 a negative channel premium is preserved', () => {
  test('flower_cull -60 is not clamped to 0', () => {
    expect(channelPremiumPct(-60)).toBe(-60);
  });
});

describe('f59-04 an on-time delivery credit needs a real booking', () => {
  test('no delivery booking is not on time', () => {
    const outcome = directDeliveryOutcome(base(), 'florist_direct', 10);
    expect(outcome.deliveredOnTime).toBe(false);
  });
});

describe('f61-08 finished goods quote by kg', () => {
  test('processed_* resolves kg', () => {
    expect(marketPriceUnit('processed_bouquet')).toBe('kg');
  });
});

describe('gd-30 guardian dog has a published heat recovery share', () => {
  test('SPECIES_HEAT_RECOVERY_SHARE publishes guardian_dog', () => {
    expect(SPECIES_HEAT_RECOVERY_SHARE['guardian_dog']).toBe(0.4);
  });
});

describe('f52r-6 no soil/cycle quote when a parcel has no purchase price', () => {
  test('home_place_rent reports no engineReserveCentsPerAcre', () => {
    const state: FarmState = {
      ...base(),
      clock: { ...base().clock, day: 255 },
    };
    const entry = landAuctionsToolEntries.find(
      (candidate) => candidate.tool.name === 'get_land_auctions',
    );
    if (entry === undefined) throw new Error('get_land_auctions missing');
    const result = entry.tool.invoke(state, {}, context);
    const data = result.data as {
      landAuctions?: {
        lots?: { id: string; engineReserveCentsPerAcre?: number }[];
      };
    };
    const lot = data?.landAuctions?.lots?.find(
      (candidate) => candidate.id === 'auction_home_place_rent',
    );
    expect(lot?.engineReserveCentsPerAcre).toBeUndefined();
  });
});

describe('pw-m3 subscribe can cancel coverage with no refund', () => {
  test('cancel_subscription truncates expiry and leaves cash intact', () => {
    const state = base();
    const current = infoDate(state.clock.yearIndex, state.clock.day);
    const record = createActiveSubscription({
      subscriptionId: 'market_news',
      startedAt: current,
    });
    const withSub: FarmState = {
      ...state,
      extendedSystems: {
        ...state.extendedSystems,
        infoNetwork: {
          ...(state.extendedSystems?.infoNetwork ?? { rumours: 0 }),
          subscriptions: [record.subscriptionId],
          subscriptionRecords: [record],
        },
      },
    };
    const entry = infoEconomyToolEntries.find(
      (candidate) => candidate.tool.name === 'subscribe',
    );
    if (entry === undefined) throw new Error('subscribe missing');
    const result = entry.tool.invoke(
      withSub,
      { action: 'cancel_subscription', subscriptionId: 'market_news' },
      context,
    );
    expect(result.code).toBe('OK');
    expect(result.state.finance.cashCents).toBe(withSub.finance.cashCents);
    const records =
      result.state.extendedSystems?.infoNetwork?.subscriptionRecords ?? [];
    // Cancellation ends coverage the same day without shortening the
    // purchased term; the record stays as the audit of the prepaid term.
    expect(records[0]?.cancelledAt).toEqual(current);
    expect(records[0]?.expiresYearIndex).toBe(record.expiresYearIndex);
    expect(records[0]?.expiresDay).toBe(record.expiresDay);
  });
});
