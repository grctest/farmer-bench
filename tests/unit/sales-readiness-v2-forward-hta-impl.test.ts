/** Regression tests for forward/HTA/basis/min-price sales readiness fixes. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../src/farmbench/catalog/loader.ts';
import { createRun } from '../../src/farmbench/engine/facade.ts';
import {
  contractFeeBandMenu,
  settleDueForwardContracts,
  signForwardContract,
} from '../../src/farmbench/engine/marketing-contracts.ts';
import type { ForwardMarketingContract } from '../../src/farmbench/engine/markets.ts';
import { buildObservation } from '../../src/farmbench/engine/observe.ts';
import { buildStartingState } from '../../src/farmbench/engine/scenario.ts';
import type { FarmState } from '../../src/farmbench/engine/state/types.ts';
import {
  createSession,
  invokeTool,
} from '../../src/farmbench/runner/dispatcher.ts';

const catalog = await loadCatalogBundle();

function withWetLot(
  state: FarmState,
  moisturePct: number,
  quantity = 100,
): FarmState {
  return {
    ...state,
    inventory: [
      ...state.inventory,
      {
        id: 'L-IMPL-WET',
        productId: 'corn',
        quantity,
        unit: 'bu' as const,
        valueCents: 50_000,
        grade: 'US No. 2' as const,
        moisturePct,
      },
    ],
  };
}

describe('forward contract sales-readiness regression', () => {
  test('get_market_offers publishes variants, fee bands and premium bps', async () => {
    const run = await createRun({ seed: 'impl-forward-offers' });
    const session = createSession(run);
    const offers = await invokeTool(session, 'get_market_offers', {});
    expect(offers.code).toBe('OK');
    const offerData = offers.data as unknown as {
      forwardOffers: Array<{
        crop: string;
        spotPriceCents: number;
        forwardPriceCents: number;
        forwardPremiumBps: number;
        variants: Record<string, Record<string, number>>;
      }>;
      feeBands: Array<{ kind: string; capBps?: number }>;
    };
    const corn = offerData.forwardOffers.find((row) => row.crop === 'corn');
    expect(corn?.forwardPremiumBps).toBe(450);
    expect(corn?.variants.forward?.priceCentsPerUnit).toBe(
      corn?.forwardPriceCents,
    );
    expect(corn?.variants.hta?.referencePriceCents).toBe(corn?.spotPriceCents);
    expect(corn?.variants.basis?.maxAbsBasisCentsPerBu).toBeGreaterThan(0);
    expect(corn?.variants.min_price?.floorLowCents).toBeLessThanOrEqual(
      corn?.variants.min_price?.floorHighCents ?? 0,
    );
    expect(corn?.variants.min_price?.feeCapBps).toBe(150);
    expect(Array.isArray(offerData.feeBands)).toBe(true);
    const minPremium = offerData.feeBands.find(
      (band) => band.kind === 'minimum_price_premium',
    );
    expect(minPremium?.capBps).toBe(150);

    const terms = await invokeTool(session, 'get_contract_terms', {});
    expect(terms.code).toBe('OK');
    const termsData = terms.data as unknown as {
      contracts: unknown[];
      feeBands: unknown[];
    };
    expect(termsData.contracts).toEqual([]);
    expect(Array.isArray(termsData.feeBands)).toBe(true);
    expect(termsData.feeBands.length).toBe(contractFeeBandMenu().length);
  });

  test('signing surfaces the observation contract slice and auto-settle notice', () => {
    const base = buildStartingState(catalog);
    const signed = signForwardContract(base, {
      cropId: 'corn',
      buyer: 'spot_elevator',
      quantity: 100,
      unit: 'bu',
      basePriceCentsPerUnit: 500,
      deliveryDay: base.clock.day + 5,
      deliverySlot: 'morning',
    });
    expect(signed.code).toBe('OK');
    expect(
      signed.state.extendedSystems?.marketSalePaths?.contracts ?? 0,
    ).toBeGreaterThan(0);
    expect(
      Array.isArray((signed.data as { ignoredArgs?: unknown }).ignoredArgs),
    ).toBe(true);
    expect((signed.data as { ignoredArgs?: string[] }).ignoredArgs).toContain(
      'basePriceCentsPerUnit',
    );
    const observation = buildObservation(signed.state, { navCents: 0 });
    expect(observation.sales?.contracts?.feeBands?.length ?? 0).toBeGreaterThan(
      0,
    );
    const notice = signed.state.notices.find(
      (entry) => entry.code === 'CONTRACT_SIGNED',
    );
    expect(notice?.message).toContain('settles automatically');
    expect(notice?.enablingTool).toBe('get_contract_terms');
  });

  test('a lot above the severe gate but above the contract spec is excused', () => {
    const base = buildStartingState(catalog);
    const signed = signForwardContract(base, {
      cropId: 'corn',
      buyer: 'spot_elevator',
      quantity: 100,
      unit: 'bu',
      basePriceCentsPerUnit: 500,
      deliveryDay: base.clock.day,
      deliverySlot: 'evening',
      maxMoisturePct: 16,
    });
    if (signed.code !== 'OK') throw new Error(signed.code);
    const wet = withWetLot(signed.state, 24);
    const clock = { ...wet.clock, phase: 'evening' as const };
    const settled = settleDueForwardContracts(
      wet,
      clock,
      catalog.grainHandling,
    );
    const contract = settled.market?.contracts?.[0] as
      | ForwardMarketingContract
      | undefined;
    expect(contract?.moistureRejectedQuantity).toBe(100);
    expect(contract?.shortfallQuantity).toBe(0);
    expect(contract?.status).toBe('settled');
  });

  test('receipt and settlement expose fees, standing multiplier and buyback parts', () => {
    const base = buildStartingState(catalog);
    const signed = signForwardContract(base, {
      cropId: 'corn',
      buyer: 'spot_elevator',
      quantity: 100,
      unit: 'bu',
      basePriceCentsPerUnit: 500,
      deliveryDay: base.clock.day,
      deliverySlot: 'evening',
      type: 'min_price',
      floorPriceCentsPerUnit: 450,
    });
    if (signed.code !== 'OK') throw new Error(signed.code);
    expect(
      signed.state.market?.contracts?.[0]?.signingFeeCents,
    ).toBeGreaterThan(0);
    const settled = settleDueForwardContracts(
      withWetLot(signed.state, 14),
      { ...signed.state.clock, phase: 'evening' as const },
      catalog.grainHandling,
    );
    const contract = settled.market?.contracts?.[0];
    expect(contract?.receipt?.feeCents).toBe(contract?.signingFeeCents ?? 0);
    expect(contract?.receipt?.standingMultiplier).toBeGreaterThan(0);
    expect(contract?.receipt?.standingAdjustedPriceCents ?? 0).toBeGreaterThan(
      0,
    );
    expect(contract?.receipt?.shortfallAdderCentsPerUnit).toBe(15);

    const shortfallSigned = signForwardContract(base, {
      cropId: 'corn',
      buyer: 'spot_elevator',
      quantity: 100,
      unit: 'bu',
      basePriceCentsPerUnit: 500,
      deliveryDay: base.clock.day,
      deliverySlot: 'evening',
    });
    if (shortfallSigned.code !== 'OK') throw new Error(shortfallSigned.code);
    const defaulted = settleDueForwardContracts(
      shortfallSigned.state,
      { ...shortfallSigned.state.clock, phase: 'evening' as const },
      catalog.grainHandling,
    );
    const defaultContract = defaulted.market?.contracts?.[0];
    expect(defaultContract?.shortfallQuantity).toBe(100);
    expect(
      defaultContract?.receipt?.shortfallBuybackSpotCents ?? 0,
    ).toBeGreaterThan(0);
    const notice = defaulted.notices.find(
      (entry) => entry.code === 'CONTRACT_DEFAULT',
    );
    expect(notice?.message).toContain('paid from cash');
  });
});
