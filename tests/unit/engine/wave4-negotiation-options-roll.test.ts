/** Wave 4: lease marks, option exercise echoes, contract roll pricing and negotiation expiry. */
import { describe, expect, test } from 'bun:test';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import { advanceFinancialLifecycles } from '../../../src/farmbench/engine/financial-lifecycle.ts';
import {
  createMarketState,
  marketPrice,
} from '../../../src/farmbench/engine/markets.ts';
import {
  createNegotiationSession,
  expireNegotiationSession,
} from '../../../src/farmbench/engine/negotiation.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import { catalogLeaseRentPerAcreCents } from '../../../src/farmbench/tools/registry/leases.ts';
import { findTool } from '../../../src/farmbench/tools/registry.ts';

const tool = (
  name: string,
  state: FarmState,
  args: unknown,
  context: unknown,
) => {
  const definition = findTool(name);
  if (definition === undefined) throw new TypeError(`${name} is missing`);
  return definition.invoke(state, args, context as never);
};

const forwardContract = (
  overrides: Partial<Record<string, unknown>> & { id: string },
) => ({
  cropId: 'corn',
  buyer: 'buyer-a',
  quantity: 100,
  unit: 'bu',
  priceCentsPerUnit: 500,
  deliveryYearIndex: 0,
  deliveryDay: 200,
  status: 'open' as const,
  deliveredQuantity: 0,
  shortfallQuantity: 0,
  settlementCents: null,
  ...overrides,
});

// @lat: [[unit-engine#Engine unit tests#multi-round negotiation]]
describe('lease negotiation marks', () => {
  test('a lease subject opens from the catalog parcel rent mark', async () => {
    const run = await createRun({ seed: 'wave4-lease-mark' });
    const parcel = run.catalog.parcels.parcels.find(
      (candidate) => candidate.id === 'river_bottom_80',
    );
    if (parcel === undefined) throw new TypeError('missing parcel');
    const expectedMarkCents = Math.max(
      1,
      Math.round(
        parcel.acres * catalogLeaseRentPerAcreCents(run.state, parcel),
      ),
    );
    const opened = tool(
      'open_negotiation',
      run.state,
      {
        profileId: 'neg-landlord-standard',
        subjectKind: 'lease',
        subjectId: parcel.id,
      },
      { catalog: run.catalog, seed: run.seed },
    );
    expect(opened.code).toBe('OK');
    expect(opened.data).toMatchObject({ fairPriceCents: expectedMarkCents });
    const session = opened.state.negotiation?.sessions?.[0] as
      | { counterpartyKind?: string; fairPriceCents?: number }
      | undefined;
    expect(session?.counterpartyKind).toBe('landlord');
    expect(session?.fairPriceCents).toBe(expectedMarkCents);
  });
});

// @lat: [[unit-engine#Engine unit tests#options and structured marketing]]
describe('option exercise intent', () => {
  test('exercise is echoed at open and at settlement instead of silently dropped', async () => {
    const run = await createRun({ seed: 'wave4-option-exercise' });
    const context = { catalog: run.catalog, seed: run.seed };
    const opened = tool(
      'open_option',
      run.state,
      {
        contractId: 'opt-corn-call-dec',
        side: 'long',
        quantity: 1_000,
        strikeCentsPerUnit: 500,
        exercise: true,
      },
      context,
    );
    expect(opened.code).toBe('OK');
    expect(
      (opened.data as { ignoredArgs: readonly string[] }).ignoredArgs,
    ).toContain('exercise');
    const position = opened.state.options?.positions?.[0];
    if (position === undefined) throw new TypeError('missing option');
    expect('exercise' in position).toBe(false);
    const settled = tool(
      'settle_option',
      opened.state,
      { positionId: position.id, exercise: true },
      context,
    );
    expect(settled.code).toBe('OK');
    expect(
      (settled.data as { ignoredArgs: readonly string[] }).ignoredArgs,
    ).toContain('exercise');
  });
});

// @lat: [[unit-engine#Engine unit tests#contract roll and cancel math]]
describe('contract roll keeps variant pricing', () => {
  test('a min-price floor and a basis spread survive the roll', async () => {
    const run = await createRun({ seed: 'wave4-roll-variants' });
    const context = { catalog: run.catalog, seed: run.seed };
    const market = run.state.market ?? createMarketState();
    const deliveryDay = Math.min(365, run.state.clock.day + 20);
    const minPrice = forwardContract({
      id: 'FWD-MIN',
      pricingVariant: 'min_price',
      priceCentsPerUnit: 500,
      deliveryYearIndex: run.state.clock.yearIndex,
      deliveryDay: run.state.clock.day,
    });
    const basis = forwardContract({
      id: 'FWD-BASIS',
      pricingVariant: 'basis',
      priceCentsPerUnit: 480,
      basisCentsPerUnit: 20,
      deliveryYearIndex: run.state.clock.yearIndex,
      deliveryDay: run.state.clock.day,
    });
    const state: FarmState = {
      ...run.state,
      market: {
        ...market,
        pricesCents: { ...market.pricesCents, corn: 400 },
        contracts: [minPrice, basis],
      },
    };
    const rolledMin = tool(
      'roll_forward_contract',
      state,
      { contractId: 'FWD-MIN', deliveryDay },
      context,
    );
    expect(rolledMin.code).toBe('OK');
    expect(rolledMin.data).toMatchObject({
      pricingType: 'min_price',
      pricePreserved: true,
      newPriceCentsPerUnit: 500,
      structuredPayoffCents: 100 * 500,
    });
    const minAfter = rolledMin.state.market?.contracts?.find(
      (candidate) => candidate.id === 'FWD-MIN',
    );
    expect(minAfter?.priceCentsPerUnit).toBe(500);
    const rolledBasis = tool(
      'roll_forward_contract',
      rolledMin.state,
      { contractId: 'FWD-BASIS', deliveryDay },
      context,
    );
    expect(rolledBasis.code).toBe('OK');
    expect(rolledBasis.data).toMatchObject({
      pricingType: 'basis',
      pricePreserved: true,
      newPriceCentsPerUnit: 480,
    });
    const basisAfter = rolledBasis.state.market?.contracts?.find(
      (candidate) => candidate.id === 'FWD-BASIS',
    );
    expect(basisAfter?.priceCentsPerUnit).toBe(480);
    expect(basisAfter?.basisCentsPerUnit).toBe(20);
  });
});

// @lat: [[unit-engine#Engine unit tests#automatic lifecycle expiry and settlement]]
describe('negotiation session staleness', () => {
  test('accepted sessions expire past their window on read and at advance', async () => {
    const run = await createRun({ seed: 'wave4-negotiation-stale' });
    const profile = run.catalog.negotiation?.profiles[0];
    if (profile === undefined)
      throw new TypeError('missing negotiation profile');
    const accepted = {
      ...createNegotiationSession({
        seed: run.seed,
        sessionId: 'N-STALE',
        profile,
        counterpartyId: 'supplier-1',
        subjectKind: 'input',
        fairPriceCents: 10_000,
        openedYearIndex: 0,
        openedDay: 1,
      }),
      status: 'accepted' as const,
      offers: [
        {
          round: 1,
          by: 'farmer' as const,
          priceCents: 9_500,
          yearIndex: 0,
          day: 1,
        },
      ],
    };
    const settled = {
      ...accepted,
      id: 'N-SETTLED',
      note: 'settled',
    };
    const state: FarmState = {
      ...run.state,
      clock: { ...run.state.clock, yearIndex: 0, day: 30 },
      negotiation: { sessions: [accepted, settled] },
    };
    expect(expireNegotiationSession(accepted, 0, 30).status).toBe('expired');
    expect(expireNegotiationSession(settled, 0, 30).status).toBe('accepted');
    const read = tool(
      'get_negotiation_status',
      state,
      {},
      { catalog: run.catalog },
    );
    expect(
      (
        read.data as { sessions: { id: string; status: string }[] }
      ).sessions.map((session) => [session.id, session.status]),
    ).toEqual([
      ['N-STALE', 'expired'],
      ['N-SETTLED', 'accepted'],
    ]);
    expect(
      state.negotiation?.sessions?.find((session) => session.id === 'N-STALE')
        ?.status,
    ).toBe('accepted');
    const advanced = advanceFinancialLifecycles(state, {
      ...state.clock,
      phase: 'night',
    });
    expect(advanced.expiredNegotiationIds).toEqual(['N-STALE']);
    expect(
      advanced.state.negotiation?.sessions?.find(
        (session) => session.id === 'N-STALE',
      )?.status,
    ).toBe('expired');
    expect(
      advanced.state.negotiation?.sessions?.find(
        (session) => session.id === 'N-SETTLED',
      )?.status,
    ).toBe('accepted');
  });

  test('a stale accepted sale session cannot settle', async () => {
    const run = await createRun({ seed: 'wave4-negotiation-settle-stale' });
    const profile = run.catalog.negotiation?.profiles.find(
      (candidate) => candidate.counterparty_kind === 'buyer',
    );
    if (profile === undefined) throw new TypeError('missing buyer profile');
    const market = run.state.market ?? createMarketState();
    const lot = {
      id: 'LOT-STALE',
      productId: 'corn',
      quantity: 100,
      unit: 'bu',
      valueCents: 50_000,
      grade: 'US No. 1',
      storageStructureId: 'elevator',
    };
    const accepted = {
      ...createNegotiationSession({
        seed: run.seed,
        sessionId: 'N-STALE-SALE',
        profile,
        counterpartyId: 'buyer-1',
        subjectKind: 'output',
        subjectId: lot.id,
        fairPriceCents: marketPrice(market, 'corn'),
        openedYearIndex: 0,
        openedDay: 1,
      }),
      status: 'accepted' as const,
      offers: [
        {
          round: 1,
          by: 'farmer' as const,
          priceCents: marketPrice(market, 'corn'),
          quantity: 100,
          unit: 'bu',
          yearIndex: 0,
          day: 1,
        },
      ],
    };
    const state: FarmState = {
      ...run.state,
      clock: { ...run.state.clock, yearIndex: 0, day: 30 },
      inventory: [...run.state.inventory, lot],
      negotiation: { sessions: [accepted] },
    };
    const result = tool(
      'settle_negotiated_sale',
      state,
      { sessionId: accepted.id },
      { catalog: run.catalog },
    );
    expect(result.code).toBe('EXPIRED');
    expect(result.state.negotiation?.sessions?.[0]?.status).toBe('expired');
  });
});
