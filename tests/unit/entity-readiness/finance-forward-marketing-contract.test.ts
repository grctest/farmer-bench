/** Entity-readiness regressions: forward marketing contract (FWD-06..FWD-15). */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import { adviceObservation } from '../../../src/farmbench/engine/info-network.ts';
import type { PriceSignal } from '../../../src/farmbench/engine/market-advice.ts';
import {
  settleDueForwardContracts,
  signForwardContract,
} from '../../../src/farmbench/engine/marketing-contracts.ts';
import { namedDeadlines } from '../../../src/farmbench/engine/observe-alerts.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import { assertStateInvariants } from '../../../src/farmbench/engine/state/invariants.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import {
  createSession,
  invokeTool,
} from '../../../src/farmbench/runner/dispatcher.ts';

const catalog = await loadCatalogBundle();

function withSignal(state: FarmState, signal: PriceSignal): FarmState {
  const extendedSystems = state.extendedSystems;
  if (extendedSystems === undefined) {
    throw new TypeError('starting state has no extended systems');
  }
  const infoNetwork = extendedSystems.infoNetwork ?? {};
  return {
    ...state,
    extendedSystems: {
      ...extendedSystems,
      infoNetwork: {
        ...infoNetwork,
        deliveredSignals: {
          ...infoNetwork.deliveredSignals,
          [signal.signalRef]: signal,
        },
      },
    },
  };
}

function htaSignal(signalRef: string, subjectId = 'corn'): PriceSignal {
  return {
    id: `delivered:${signalRef}`,
    sourceId: 'extension_bulletin',
    topic: 'hta',
    signalRef,
    subjectId,
    observation: adviceObservation('extension_bulletin', 10, 0, 1),
    observedAt: { yearIndex: 0, day: 1 },
    dueAt: { yearIndex: 0, day: 1 },
    expiresYearIndex: 0,
    expiresDay: 5,
    costCents: 0,
    ownerHours: 0,
  };
}

function signedCornContract(
  base: FarmState,
  overrides: Partial<Parameters<typeof signForwardContract>[1]> = {},
) {
  const signed = signForwardContract(base, {
    cropId: 'corn',
    buyer: 'spot_elevator',
    quantity: 150,
    unit: 'bu',
    basePriceCentsPerUnit: 500,
    deliveryDay: base.clock.day,
    deliverySlot: 'evening',
    ...overrides,
  });
  if (signed.code !== 'OK') throw new Error(signed.code);
  return signed;
}

describe('forward marketing contract entity regressions', () => {
  test('FWD-06 mixed wet and dry inventory settles without overshooting the contract', () => {
    const base = buildStartingState(catalog);
    const signed = signedCornContract(base, { maxMoisturePct: 18 });
    const state: FarmState = {
      ...signed.state,
      inventory: [
        {
          id: 'L-WET',
          productId: 'corn',
          quantity: 100,
          unit: 'bu',
          valueCents: 50_000,
          grade: 'US No. 1',
          moisturePct: 20,
        },
        {
          id: 'L-DRY',
          productId: 'corn',
          quantity: 100,
          unit: 'bu',
          valueCents: 50_000,
          grade: 'US No. 1',
          moisturePct: 14,
        },
      ],
    };
    const clock = { ...state.clock, phase: 'evening' as const };
    const next = settleDueForwardContracts(state, clock, catalog.grainHandling);
    const contract = next.market?.contracts?.[0];
    expect(contract?.status).toBe('settled');
    expect(contract?.moistureRejectedQuantity).toBe(100);
    expect(contract?.grossDeliveredQuantity).toBe(50);
    expect(contract?.shortfallQuantity).toBe(0);
    expect(() => assertStateInvariants(next)).not.toThrow();
  });

  test('FWD-06 a wet lot larger than the contract is capped at contract quantity', () => {
    const base = buildStartingState(catalog);
    const signed = signedCornContract(base, {
      quantity: 50,
      maxMoisturePct: 18,
    });
    const state: FarmState = {
      ...signed.state,
      inventory: [
        {
          id: 'L-WET-BIG',
          productId: 'corn',
          quantity: 100,
          unit: 'bu',
          valueCents: 50_000,
          grade: 'US No. 1',
          moisturePct: 20,
        },
      ],
    };
    const clock = { ...state.clock, phase: 'evening' as const };
    const next = settleDueForwardContracts(state, clock, catalog.grainHandling);
    const contract = next.market?.contracts?.[0];
    expect(contract?.moistureRejectedQuantity).toBe(50);
    expect(contract?.shortfallQuantity).toBe(0);
    expect(() => assertStateInvariants(next)).not.toThrow();
  });

  test('FWD-07 an insolvent buyer triggers the default haircut, blacklist and appeal path', () => {
    const base = buildStartingState(catalog);
    const signed = signForwardContract(base, {
      cropId: 'corn',
      buyer: 'spot_elevator',
      quantity: 100,
      unit: 'bu',
      basePriceCentsPerUnit: 500,
      deliveryDay: base.clock.day,
      deliverySlot: 'evening',
      type: 'deferred_pay',
      paymentDay: base.clock.day + 2,
    });
    if (signed.code !== 'OK') throw new Error(signed.code);
    let state: FarmState = {
      ...signed.state,
      inventory: [
        {
          id: 'L-DRY',
          productId: 'corn',
          quantity: 100,
          unit: 'bu',
          valueCents: 50_000,
          grade: 'US No. 1',
          moisturePct: 14,
        },
      ],
    };
    const deliveryClock = { ...state.clock, phase: 'evening' as const };
    state = settleDueForwardContracts(
      state,
      deliveryClock,
      catalog.grainHandling,
    );
    const pending = state.market?.contracts?.[0];
    expect(pending?.status).toBe('pending_payment');
    expect(pending?.receivableCents ?? 0).toBeGreaterThan(0);

    state = {
      ...state,
      extendedSystems: {
        ...state.extendedSystems,
        marketSalePaths: {
          ...(state.extendedSystems?.marketSalePaths ?? {
            contracts: 0,
            defaults: 0,
            blacklistedBuyers: [],
            counterpartyStanding: {},
          }),
          counterpartyStanding: {
            ...(state.extendedSystems?.marketSalePaths?.counterpartyStanding ??
              {}),
            elevator: 10,
          },
        },
      },
    };
    const paymentClock = {
      ...state.clock,
      day: pending?.paymentDay ?? state.clock.day,
      phase: 'evening' as const,
    };
    state = settleDueForwardContracts(
      state,
      paymentClock,
      catalog.grainHandling,
    );
    const settled = state.market?.contracts?.[0];
    expect(settled?.status).toBe('settled');
    expect(settled?.receivableCents).toBe(0);
    expect(state.extendedSystems?.marketSalePaths?.blacklistedBuyers).toContain(
      'spot_elevator',
    );
    expect(state.extendedSystems?.marketSalePaths?.defaults).toBe(1);
    expect(
      state.notices.some((notice) => notice.code === 'BUYER_DEFAULT'),
    ).toBe(true);
    expect(() => assertStateInvariants(state)).not.toThrow();
  });

  test('FWD-08 a seller shortfall emits no dead-end contract_appeal deadline', () => {
    const base = buildStartingState(catalog);
    const signed = signedCornContract(base, { quantity: 100 });
    const clock = { ...signed.state.clock, phase: 'evening' as const };
    const next = settleDueForwardContracts(
      signed.state,
      clock,
      catalog.grainHandling,
    );
    const defaulted = next.market?.contracts?.[0];
    expect(defaulted?.status).toBe('defaulted');
    expect(
      next.notices.some((notice) => notice.code === 'CONTRACT_DEFAULT'),
    ).toBe(true);
    const deadlines = namedDeadlines(next, clock.yearIndex, clock.day);
    expect(
      deadlines.some((deadline) => deadline.kind === 'contract_appeal'),
    ).toBe(false);
  });

  test('FWD-09 a quarantined lot is not delivered and the shortfall names its tool', () => {
    const base = buildStartingState(catalog);
    const signed = signedCornContract(base, { quantity: 100 });
    const state: FarmState = {
      ...signed.state,
      inventory: [
        {
          id: 'L-Q',
          productId: 'corn',
          quantity: 100,
          unit: 'bu',
          valueCents: 50_000,
          grade: 'US No. 1',
          moisturePct: 14,
          quarantined: true,
        },
      ],
    };
    const clock = { ...state.clock, phase: 'evening' as const };
    const next = settleDueForwardContracts(state, clock, catalog.grainHandling);
    const contract = next.market?.contracts?.[0];
    expect(contract?.deliveredQuantity).toBe(0);
    expect(contract?.shortfallQuantity).toBe(100);
    expect(contract?.status).toBe('defaulted');
    const notice = next.notices.find(
      (candidate) => candidate.code === 'CONTRACT_DEFAULT',
    );
    expect(notice?.enablingTool).toBe('get_food_safety_status');
    expect(notice?.message).toContain('UNSOUND_LOT');
  });

  test('FWD-10 the deadline wall points contract delivery at get_contract_terms', () => {
    const base = buildStartingState(catalog);
    const signed = signedCornContract(base, {
      deliveryDay: Math.min(365, base.clock.day + 5),
    });
    const contract = signed.data;
    const deadlines = namedDeadlines(
      signed.state,
      signed.state.clock.yearIndex,
      signed.state.clock.day,
    );
    const delivery = deadlines.find(
      (deadline) => deadline.id === `contract:delivery:${contract.id}`,
    );
    expect(delivery?.enablingTool).toBe('get_contract_terms');
  });

  test('FWD-11 price_hta accepts the snake_case signal_ref alias', async () => {
    const run = await createRun({ seed: 'fwd-price-hta-snake' });
    const session = createSession(run);
    const signed = await invokeTool(session, 'sign_marketing_contract', {
      type: 'hta',
      crop: 'corn',
      qty: 5,
      buyer: 'spot_elevator',
      deliveryDay: 30,
    });
    expect(signed.code).toBe('OK');
    const contractId = String((signed.data as Record<string, unknown>)['id']);
    const signalRef = 'signal:fwd-hta-snake';
    const signalState = withSignal(session.run.state, htaSignal(signalRef));
    const priced = await invokeTool(
      createSession({ ...run, state: signalState }),
      'price_hta',
      { contractId, signal_ref: signalRef },
    );
    expect(priced.code).toBe('OK');
    expect(priced.data).toMatchObject({ htaPriced: true });
  });

  test('FWD-12 sign_marketing_contract accepts the crop_id alias', async () => {
    const run = await createRun({ seed: 'fwd-crop-id-alias' });
    const session = createSession(run);
    const signed = await invokeTool(session, 'sign_marketing_contract', {
      type: 'forward',
      crop_id: 'corn',
      buyer: 'spot_elevator',
      qty: 10,
      deliveryDay: 30,
    });
    expect(signed.code).toBe('OK');
    expect(signed.data).toMatchObject({ cropId: 'corn', status: 'open' });
  });

  test('FWD-15 get_contract_terms drops the roll hint on closed contracts', async () => {
    const base = buildStartingState(catalog);
    const signed = signedCornContract(base, { quantity: 100 });
    const clock = { ...signed.state.clock, phase: 'evening' as const };
    const settled = settleDueForwardContracts(
      signed.state,
      clock,
      catalog.grainHandling,
    );
    const run = await createRun({ seed: 'fwd-terms-status' });
    const session = createSession(run);
    session.run = { ...session.run, state: signed.state };
    const openTerms = await invokeTool(session, 'get_contract_terms', {});
    expect(openTerms.code).toBe('OK');
    const openRowsData = (
      openTerms.data as { contracts: { enablingTool?: string }[] }
    ).contracts;
    expect(openRowsData[0]?.enablingTool).toBe('roll_forward_contract');

    session.run = { ...session.run, state: settled };
    const closedTerms = await invokeTool(session, 'get_contract_terms', {});
    expect(closedTerms.code).toBe('OK');
    const closedRows = (
      closedTerms.data as { contracts: { enablingTool?: string }[] }
    ).contracts;
    expect(closedRows[0]?.enablingTool).toBeUndefined();
  });
});
