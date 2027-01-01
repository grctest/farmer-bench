/** Focused regressions for standing-derived premiums, terms and observation. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../src/farmbench/catalog/loader.ts';
import { getBuyerStanding } from '../src/farmbench/engine/buyer-standing.ts';
import { clockAtTick } from '../src/farmbench/engine/clock.ts';
import { COOP_DELIVERY_BUYER_ID } from '../src/farmbench/engine/coop.ts';
import { createCompetitorArenaState } from '../src/farmbench/engine/competitor-arena.ts';
import {
  creditRateSpreadPct,
  DEFAULT_PRIME_PCT,
} from '../src/farmbench/engine/credit.ts';
import { interestAccrualNight } from '../src/farmbench/engine/finance/lending-night.ts';
import {
  accrueInterest,
  borrowOperatingLine,
} from '../src/farmbench/engine/finance.ts';
import { buildSalesObservationSlices } from '../src/farmbench/engine/observe-views.ts';
import {
  adjustReputation,
  COUNTERPARTY,
  defaultCounterpartyReputation,
  processorReputationKey,
  reputationPriceMultiplier,
  reputationTermsMultiplier,
  resolveProcessorReputationKey,
} from '../src/farmbench/engine/reputation.ts';
import { buildStartingState } from '../src/farmbench/engine/scenario.ts';
import type { FarmState } from '../src/farmbench/engine/state/types.ts';
import { advancedSystemsToolEntries } from '../src/farmbench/tools/registry/advanced-systems.ts';
import { communityToolEntries } from '../src/farmbench/tools/registry/community.ts';
import { marketsToolEntries } from '../src/farmbench/tools/registry/markets.ts';
import type { OrderedToolDefinition } from '../src/farmbench/tools/registry-types.ts';

// @lat: [[unit-root#Top-level tests#standing-pricing]]
const SEED = 'standing-pricing';
const catalog = await loadCatalogBundle();

function baseState(): FarmState {
  return buildStartingState(catalog);
}

function invoke(
  entries: readonly OrderedToolDefinition[],
  name: string,
  state: FarmState,
  args: Record<string, unknown>,
) {
  const entry = entries.find((candidate) => candidate.tool.name === name);
  if (entry === undefined) throw new TypeError(`missing tool ${name}`);
  return entry.tool.invoke(state, args, { catalog, seed: SEED });
}

function dataOf(result: { data?: unknown }): Record<string, unknown> {
  return typeof result.data === 'object' && result.data !== null
    ? (result.data as Record<string, unknown>)
    : {};
}

describe('T03-04 standing pricing', () => {
  test('neutral standing stays a bit-identical no-op', () => {
    const state = baseState();
    expect(processorReputationKey()).toBe(COUNTERPARTY.processor);
    expect(resolveProcessorReputationKey(state, 'unknown')).toBe(
      COUNTERPARTY.processor,
    );
    expect(reputationTermsMultiplier(50)).toBe(1);
    const standing = getBuyerStanding(
      state,
      processorReputationKey('prairie_processing'),
    );
    expect(standing.priceMultiplier).toBe(1);
    expect(standing.termsMultiplier).toBe(1);
    const processorOnly: FarmState = {
      ...state,
      reputation: {
        counterparties: {
          processor:
            state.reputation?.counterparties[COUNTERPARTY.processor] ??
            defaultCounterpartyReputation(),
        },
      },
    };
    const rows =
      buildSalesObservationSlices(processorOnly, false)?.buyerStanding
        ?.counterparties ?? [];
    const processorRow = rows.find(
      (row) => row.counterpartyId === COUNTERPARTY.processor,
    );
    expect(processorRow?.priceMultiplier).toBe(reputationPriceMultiplier(50));
    expect(
      (processorRow as unknown as { termsMultiplier: number } | undefined)
        ?.termsMultiplier,
    ).toBe(1);
    const buyerTerms = (buildSalesObservationSlices(state, false)?.buyerTerms ??
      {}) as Record<string, unknown>;
    expect(buyerTerms['processorStandingKey']).toBe(
      'processor:prairie_processing',
    );
    expect(buyerTerms['processorPriceMultiplier']).toBe(1);
    expect(buyerTerms['processorTermsMultiplier']).toBe(1);
  });

  test('co-op premium follows the published buyer-standing band', () => {
    function withCoopStanding(standing: number): FarmState {
      const base = baseState();
      const reputation = adjustReputation(
        base,
        COUNTERPARTY.coopContract,
        standing - 50,
        'standing-pricing co-op standing',
        base.clock,
      );
      return {
        ...reputation,
        extendedSystems: {
          ...reputation.extendedSystems,
          coop: { equityCents: 100_000, membershipShares: 1 },
          marketSalePaths: {
            contracts: 0,
            ...(reputation.extendedSystems?.marketSalePaths ?? {}),
            counterpartyStanding: { [COOP_DELIVERY_BUYER_ID]: standing },
          },
        },
        scheduled: [
          ...reputation.scheduled,
          {
            id: 'DELIVERY-T03-COOP',
            kind: 'delivery' as const,
            dueDay: reputation.clock.day,
            dueYearIndex: reputation.clock.yearIndex,
            amountCents: null,
            productId: 'elevator',
            rankedBuyerId: COOP_DELIVERY_BUYER_ID,
            quantity: 100,
            unit: 'bu',
          },
        ],
        inventory: [
          ...reputation.inventory,
          {
            id: 'L-T03-COOP',
            productId: 'corn',
            quantity: 100,
            unit: 'bu' as const,
            valueCents: 50_000,
            grade: 'US No. 1',
            moisturePct: 14,
          },
        ],
      };
    }
    const deliver = (state: FarmState) =>
      invoke(communityToolEntries, 'deliver_to_coop', state, {
        lotId: 'L-T03-COOP',
        bushels: 100,
      });

    const neutral = deliver(withCoopStanding(50));
    expect(neutral.code).toBe('OK');
    expect(dataOf(neutral)['premiumPct']).toBe(0);

    const friendly = deliver(withCoopStanding(75));
    expect(friendly.code).toBe('OK');
    const data = dataOf(friendly);
    expect(getBuyerStanding(withCoopStanding(75), COOP_DELIVERY_BUYER_ID).score).toBe(75);
    expect(data['premiumEligible']).toBe(true);
    expect(data['premiumThresholdBand']).toBe('friendly');
    expect(data['premiumPct']).toBe(
      catalog.markets.channels.find((channel) => channel.id === 'coop_contract')
        ?.price_premium_pct ?? 0,
    );
    expect(data['premiumCents']).toBeGreaterThan(0);
  });

  test('processor sale resolves a per-id key and applies terms to settlement lag', () => {
    const state: FarmState = {
      ...baseState(),
      livestock: [
        { id: 'H-T03-PROC', speciesId: 'layer', head: 10, valueCents: 0 },
      ],
    };
    const sell = (candidate: FarmState) =>
      invoke(marketsToolEntries, 'send_to_processing', candidate, {
        species: 'layer',
        headCount: 10,
      });

    const neutral = dataOf(sell(state));
    expect(neutral['processorStandingKey']).toBe(
      'processor:prairie_processing',
    );
    expect(neutral['processorStandingTermsMultiplier']).toBe(1);
    expect(neutral['processorSettlementLagDays']).toBe(7);
    expect(neutral['pickupDay']).toBe(state.clock.day + 7);

    const high = sell(
      adjustReputation(
        state,
        processorReputationKey('prairie_processing'),
        50,
        'standing-pricing test',
      ),
    );
    expect(high.code).toBe('OK');
    const data = dataOf(high);
    expect(data['processorStandingTermsMultiplier']).toBe(1.1);
    expect(data['processorSettlementLagDays']).toBe(6);
    expect(data['pickupDay']).toBe(state.clock.day + 6);
    expect(data['payoutCents']).toBeGreaterThan(Number(neutral['payoutCents']));
  });

  test('open_negotiation resolves the landlord key from the lease subject', () => {
    const base = baseState();
    const agreements = [
      {
        leaseId: 'LEASE-OTHER',
        acres: 80,
        annualRentCents: 500_000,
        installments: [1, 2] as const,
        noticeDay: 1,
        renewalDay: 1,
        terminated: false,
        landlordId: 'landlord-hansen',
      },
      {
        leaseId: 'LEASE-T03',
        acres: 40,
        annualRentCents: 250_000,
        installments: [1, 2] as const,
        noticeDay: 1,
        renewalDay: 1,
        terminated: false,
        landlordId: 'landlord-orchard',
      },
    ];
    const scored = adjustReputation(
      adjustReputation(base, 'landlord-hansen', 40, 'standing-pricing test'),
      'landlord-orchard',
      -20,
      'standing-pricing test',
    );
    const state: FarmState = {
      ...scored,
      leases: { agreements },
      inventory: [
        ...scored.inventory,
        {
          id: 'LEASE-T03',
          productId: 'corn',
          quantity: 100,
          unit: 'bu' as const,
          valueCents: 50_000,
        },
      ],
    };
    const result = invoke(
      advancedSystemsToolEntries,
      'open_negotiation',
      state,
      {
        profileId: 'neg-landlord-standard',
        counterpartyKind: 'landlord',
        subjectKind: 'lease',
        subjectId: 'LEASE-T03',
      },
    );
    expect(result.code).toBe('OK');
    const data = dataOf(result);
    expect(data['resolvedReputationKey']).toBe('landlord-orchard');
    expect(data['relationshipScore']).toBe(30);
  });

  test('every catalog competitor contests the shared elevator slots', () => {
    if (catalog.competitors === undefined) {
      throw new TypeError('missing competitor catalog');
    }
    const arena = createCompetitorArenaState(catalog.competitors, SEED);
    const owners = (arena.elevatorSlots ?? [])
      .map((slot) => slot.ownerId)
      .filter((owner): owner is string => owner !== undefined);
    expect(new Set(owners).size).toBe(catalog.competitors.competitors.length);
    expect([...new Set(owners)].sort()).toEqual(
      catalog.competitors.competitors.map((entry) => entry.id).sort(),
    );
    // Pooled NPC demand is capped below capacity to keep the farm's share.
    expect(arena.elevatorSlots?.[0]?.bookedUnits).toBe(4_000);
    expect(arena.elevatorSlots?.[0]?.bookedUnits).toBeLessThan(
      arena.elevatorSlots?.[0]?.capacityUnits ?? 0,
    );
  });

  test('lender reputation terms price interest with a neutral no-op', () => {
    const clock = clockAtTick(0);
    const opening: FarmState = {
      ...baseState(),
      clock,
      programsState: { applications: [], funds: {} },
    };
    // A real draw keeps debt and the operating-line ledger consistent; a
    // fabricated debtCents alone fails the debt/ledger invariant.
    const state: FarmState = borrowOperatingLine(
      opening,
      opening.finance.operatingLineCents,
    );
    const ctx = { clock, seed: SEED, inspectionProbability: 0.1 };
    const neutralBps = Math.round(
      (DEFAULT_PRIME_PCT + creditRateSpreadPct('B')) * 100,
    );
    const expected = accrueInterest(state, neutralBps, 1, clock);
    const neutral = interestAccrualNight(state, ctx);
    expect(neutral.finance.debtCents).toBe(expected.finance.debtCents);
    const low = interestAccrualNight(
      adjustReputation(state, 'lender', -30, 'standing-pricing test'),
      ctx,
    );
    expect(low.finance.debtCents).toBeGreaterThan(neutral.finance.debtCents);
  });
});
