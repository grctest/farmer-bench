/** P0 contract integrity: caller terms, calibrated fees, default and relief gates. */
import { describe, expect, test } from 'bun:test';
import { clockAtTick } from '../../../src/farmbench/engine/clock.ts';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import {
  BUYER_DEFAULT_HAIRCUT_PCT,
  buyerDefaultKey,
  contractCancelOutcome,
  contractRollOutcome,
  fileForceMajeureRecord,
  forwardOfferPriceCents,
  sellerShortfallKey,
  settleDueCollections,
  settleDueForwardContracts,
  signForwardContract,
} from '../../../src/farmbench/engine/marketing-contracts.ts';
import { marketPrice } from '../../../src/farmbench/engine/markets.ts';
import { recordDefaultReputation } from '../../../src/farmbench/engine/reputation.ts';
import { assertStateInvariants } from '../../../src/farmbench/engine/state/invariants.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import {
  createSession,
  invokeTool,
} from '../../../src/farmbench/runner/dispatcher.ts';

/** Builds a state with one blacklisted buyer and a recorded default marker. */
function defaultedBuyerState(
  state: FarmState,
  buyer: string,
  contractId: string,
): FarmState {
  const marked = {
    ...state,
    market: {
      ...(state.market ?? { pricesCents: {}, contracts: [] }),
      contracts: [
        ...(state.market?.contracts ?? []),
        {
          id: contractId,
          type: 'forward' as const,
          cropId: 'corn',
          buyer,
          quantity: 1,
          unit: 'bu',
          priceCentsPerUnit: 500,
          deliveryYearIndex: state.clock.yearIndex,
          deliveryDay: 10,
          status: 'defaulted' as const,
          deliveredQuantity: 0,
          shortfallQuantity: 1,
          settlementCents: 0,
        },
      ],
    },
    programsState: {
      applications: [buyerDefaultKey(contractId)],
      funds: state.programsState?.funds ?? {},
    },
    extendedSystems: {
      ...state.extendedSystems,
      marketSalePaths: {
        ...state.extendedSystems?.marketSalePaths,
        contracts: state.extendedSystems?.marketSalePaths?.contracts ?? 0,
        blacklistedBuyers: [buyer],
        counterpartyStanding: { [buyer]: 45 },
      },
    },
  };
  return recordDefaultReputation(marked, buyer, 200_000);
}

// @lat: [[unit-engine#Engine unit tests#P0 contract integrity]]
describe('forward contract caller terms are bounded', () => {
  test('a forged min-price floor is clamped to the engine band and reported', async () => {
    const run = await createRun({ seed: 'p0-forged-floor' });
    const spot = run.state.market ? marketPrice(run.state.market, 'corn') : 0;
    const offer = forwardOfferPriceCents(spot);
    const signed = signForwardContract(run.state, {
      cropId: 'corn',
      buyer: 'spot_elevator',
      quantity: 10,
      unit: 'bu',
      basePriceCentsPerUnit: 500,
      deliveryDay: 300,
      type: 'min_price',
      floorPriceCentsPerUnit: 5_000_000,
    });
    expect(signed.code).toBe('OK');
    const data = signed.data as {
      priceCentsPerUnit: number;
      ignoredArgs: readonly string[];
    };
    expect(data.ignoredArgs).toContain('floorPriceCentsPerUnit');
    expect(data.priceCentsPerUnit).toBeLessThanOrEqual(offer * 1.1 + 1);
    expect(data.priceCentsPerUnit).toBeGreaterThan(0);
  });

  test('a forged basis spread is clamped and reported by the tool', async () => {
    const run = await createRun({ seed: 'p0-forged-basis' });
    const session = createSession(run);
    const signed = await invokeTool(session, 'sign_marketing_contract', {
      type: 'basis',
      crop: 'corn',
      qty: 10,
      buyer: 'spot_elevator',
      deliveryDay: 300,
      basisCentsPerUnit: 100_000,
    });
    expect(signed.code).toBe('OK');
    const data = signed.data as {
      basisCentsPerUnit: number;
      ignoredArgs: readonly string[];
    };
    expect(data.ignoredArgs).toContain('basisCentsPerUnit');
    expect(Math.abs(data.basisCentsPerUnit)).toBeLessThanOrEqual(50);
  });
});

describe('roll and cancel fees follow the calibrated bands', () => {
  test('a caller fee override cannot underpay the published fee', () => {
    const roll = contractRollOutcome({
      quantity: 10,
      oldPriceCentsPerUnit: 500,
      newPriceCentsPerUnit: 520,
      feeCentsPerUnit: 1,
    });
    expect(roll.feeCents).toBe(10 * roll.publishedFeeCentsPerUnit);
    expect(roll.ignoredFeeOverride).toBe(true);

    const cancel = contractCancelOutcome({
      quantity: 10,
      contractPriceCentsPerUnit: 500,
      spotPriceCentsPerUnit: 520,
      cancelFeeCents: 1,
    });
    expect(cancel.feeCents).toBe(cancel.publishedFeeCents);
    expect(cancel.ignoredFeeOverride).toBe(true);
  });
});

describe('shortfall markers and permanent haircut', () => {
  test('a delivery shortfall writes a seller-shortfall marker and payable', async () => {
    const run = await createRun({ seed: 'p0-default-marker' });
    const signed = signForwardContract(run.state, {
      cropId: 'corn',
      buyer: 'spot_elevator',
      quantity: 10,
      unit: 'bu',
      basePriceCentsPerUnit: 500,
      deliveryDay: 1,
    });
    expect(signed.code).toBe('OK');
    const clock = clockAtTick(2);
    const settled = settleDueForwardContracts(
      { ...signed.state, clock },
      clock,
    );
    const contract = settled.market?.contracts?.[0];
    expect(contract?.status).toBe('defaulted');
    expect(contract?.shortfallQuantity).toBe(10);
    // A seller shortfall is the farm's own failure: it never stamps the buyer
    // default marker that would trigger the buyer-default haircut.
    expect(settled.programsState?.applications ?? []).toContain(
      sellerShortfallKey(contract?.id ?? ''),
    );
    expect(settled.programsState?.applications ?? []).not.toContain(
      buyerDefaultKey(contract?.id ?? ''),
    );
    expect(
      settled.notices.some((notice) =>
        notice.message.includes('posted to payable BUYBACK-'),
      ),
    ).toBe(true);
    // The buyback penalty is a payable, not a phantom scheduled lien.
    expect(
      settled.scheduled.some((item) => item.kind === 'contract_buyback_lien'),
    ).toBe(false);
  });

  test('the default haircut is not fully reversed by a later collection', async () => {
    const run = await createRun({ seed: 'p0-haircut' });
    const state: FarmState = {
      ...run.state,
      clock: { ...run.state.clock, day: 35, phase: 'evening' },
      market: {
        ...(run.state.market ?? { pricesCents: {}, contracts: [] }),
        contracts: [
          ...(run.state.market?.contracts ?? []),
          {
            id: 'FWD-DEFERRED',
            type: 'deferred_pay' as const,
            cropId: 'corn',
            buyer: 'buyer-x',
            quantity: 10,
            unit: 'bu',
            priceCentsPerUnit: 500,
            deliveryYearIndex: run.state.clock.yearIndex,
            deliveryDay: 10,
            paymentYearIndex: run.state.clock.yearIndex,
            paymentDay: 35,
            status: 'pending_payment' as const,
            deliveredQuantity: 10,
            receivableCents: 5_000,
            shortfallQuantity: 0,
            settlementCents: 0,
          },
        ],
      },
      programsState: {
        applications: [buyerDefaultKey('FWD-DEFERRED')],
        funds: run.state.programsState?.funds ?? {},
      },
    };
    const clock = { ...state.clock };
    const defaulted = settleDueForwardContracts(state, clock);
    const cashAfterDefault = defaulted.finance.cashCents;
    const laterClock = { ...clock, day: 65 };
    const collected = settleDueCollections(
      { ...defaulted, clock: laterClock },
      laterClock,
    );
    expect(BUYER_DEFAULT_HAIRCUT_PCT).toBe(0.5);
    expect(collected.finance.cashCents).toBe(cashAfterDefault);
  });
});

describe('delivery shrink is not a shortfall', () => {
  test('a conforming wet lot settles with zero shortfall', async () => {
    const run = await createRun({ seed: 'p0-shrink-settlement' });
    const signed = signForwardContract(run.state, {
      cropId: 'corn',
      buyer: 'spot_elevator',
      quantity: 100,
      unit: 'bu',
      basePriceCentsPerUnit: 500,
      deliveryDay: 300,
    });
    expect(signed.code).toBe('OK');
    const state: FarmState = {
      ...signed.state,
      inventory: [
        {
          id: 'P0-WET-LOT',
          productId: 'corn',
          quantity: 100,
          unit: 'bu',
          valueCents: 50_000,
          moisturePct: 15.5,
        },
      ],
    };
    const clock = clockAtTick((300 - 1) * 4 + 2);
    const settled = settleDueForwardContracts(
      { ...state, clock },
      clock,
      run.catalog.grainHandling,
    );
    expect(settled.market?.contracts?.[0]).toMatchObject({
      status: 'settled',
      shortfallQuantity: 0,
    });
    const settledContract = settled.market?.contracts?.[0];
    // The wet lot shrank on the scale, so the paid sum is below the gross and
    // the persisted contract still reconciles: gross = paid + shrink, and
    // paid + shrink + excused = quantity.
    expect(settledContract?.scaleShrinkQuantity ?? 0).toBeGreaterThan(0);
    expect(settledContract?.deliveredQuantity ?? 0).toBeLessThan(
      settledContract?.grossDeliveredQuantity ?? 0,
    );
    expect(() => assertStateInvariants(settled)).not.toThrow();
    expect(settled.notices.some((n) => n.code === 'CONTRACT_DEFAULT')).toBe(
      false,
    );
  });

  test('a seller-shortfall marker never haircuts the deferred receivable', async () => {
    const run = await createRun({ seed: 'ch04-seller-marker' });
    const market = run.state.market;
    if (market === undefined) throw new Error('missing market');
    const state: FarmState = {
      ...run.state,
      clock: { ...run.state.clock, day: 2, phase: 'evening' },
      market: {
        ...market,
        contracts: [
          {
            id: 'FWD-CH04',
            type: 'deferred_pay',
            cropId: 'corn',
            buyer: 'buyer-z',
            quantity: 100,
            unit: 'bu',
            priceCentsPerUnit: 500,
            deliveryYearIndex: 0,
            deliveryDay: 1,
            paymentYearIndex: 0,
            paymentDay: 2,
            status: 'defaulted',
            deliveredQuantity: 0,
            shortfallQuantity: 100,
            settlementCents: 0,
            receivableCents: 50_000,
          },
        ],
      },
      programsState: {
        applications: [sellerShortfallKey('FWD-CH04')],
        funds: run.state.programsState?.funds ?? {},
      },
    };
    const cashBefore = state.finance.cashCents;
    const settled = settleDueForwardContracts(state, state.clock);
    // The farm's own shortfall is not a buyer default: the receivable is paid
    // in full and the buyer is not blacklisted.
    expect(settled.finance.cashCents).toBe(cashBefore + 50_000);
    expect(
      settled.extendedSystems?.marketSalePaths?.blacklistedBuyers ?? [],
    ).not.toContain('buyer-z');
  });
});

describe('contract-default appeal requires evidence', () => {
  test('an uncorroborated argument is denied and recorded evidence grants deterministically', async () => {
    const run = await createRun({ seed: 'p0-appeal-evidence' });
    const state = defaultedBuyerState(run.state, 'buyer-y', 'FWD-APPEAL');
    const uncorroborated: FarmState = {
      ...state,
      programsState: {
        applications: (state.programsState?.applications ?? []).filter(
          (key) => !key.startsWith('buyer_default:'),
        ),
        funds: state.programsState?.funds ?? {},
      },
    };
    const deniedSession = createSession({ ...run, state: uncorroborated });
    const denied = await invokeTool(deniedSession, 'appeal_contract_default', {
      buyer: 'buyer-y',
      evidence: 'inspector sign-off on file',
    });
    expect(denied.code).toBe('APPEAL_DENIED');

    const session = createSession({ ...run, state });
    const granted = await invokeTool(session, 'appeal_contract_default', {
      buyer: 'buyer-y',
      evidence: 'inspector sign-off on file',
      filed: true,
    });
    expect(granted.code).toBe('OK');
    expect(
      (granted.data as { ignoredArgs: readonly string[] }).ignoredArgs,
    ).toEqual(['filed']);
    expect((granted.data as { granted: boolean }).granted).toBe(true);
    const after = session.run.state;
    expect(after.programsState?.applications ?? []).not.toContain(
      buyerDefaultKey('FWD-APPEAL'),
    );
    expect(
      after.extendedSystems?.marketSalePaths?.blacklistedBuyers ?? [],
    ).not.toContain('buyer-y');
    expect(
      after.reputation?.counterparties?.['buyer-y']?.score,
    ).toBeGreaterThan(
      state.reputation?.counterparties?.['buyer-y']?.score ?? 50,
    );
    // The buyer's recorded default marker is the decision authority: an
    // admissible appeal is granted deterministically with no seeded re-roll.
    expect((granted.data as { granted: boolean }).granted).toBe(true);
    expect(
      (granted.data as { reviewDraw?: number }).reviewDraw,
    ).toBeUndefined();
  });

  test('a seller-authored marker cannot corroborate the appeal', async () => {
    const run = await createRun({ seed: 'p0-appeal-self' });
    const state = defaultedBuyerState(run.state, 'buyer-y', 'FWD-APPEAL');
    const selfAuthored: FarmState = {
      ...state,
      programsState: {
        applications: [
          ...(state.programsState?.applications ?? []),
          sellerShortfallKey('FWD-APPEAL'),
        ],
        funds: state.programsState?.funds ?? {},
      },
    };
    const session = createSession({ ...run, state: selfAuthored });
    const denied = await invokeTool(session, 'appeal_contract_default', {
      buyer: 'buyer-y',
      evidence: 'my own shortfall record',
    });
    expect(denied.code).toBe('APPEAL_DENIED');
    expect(
      session.run.state.extendedSystems?.marketSalePaths?.blacklistedBuyers ??
        [],
    ).toContain('buyer-y');
  });
});

describe('force majeure evidence gate', () => {
  test('the filing tool derives ticks from state and ignores caller tick args', async () => {
    const run = await createRun({ seed: 'p0-fm-tool' });
    const session = createSession(run);
    const tickArgs = {
      evidence: 'field report',
      trafficabilityZeroTicks: 0,
      windowTicks: 2,
    };
    const rejected = await invokeTool(session, 'file_force_majeure', tickArgs);
    expect(rejected.code).toBe('VALIDATION_ERROR');
    expect(
      (rejected.data as { ignoredArgs: readonly string[] }).ignoredArgs,
    ).toEqual(['trafficabilityZeroTicks', 'windowTicks']);

    session.run = {
      ...session.run,
      state: {
        ...session.run.state,
        fields: session.run.state.fields.map((field) => ({
          ...field,
          trafficable: false,
        })),
      },
    };
    // A single non-trafficable field is only 4 ticks and no longer satisfies
    // the published multi-day force-majeure window.
    const singleField = await invokeTool(session, 'file_force_majeure', {
      ...tickArgs,
      trafficabilityZeroTicks: 99,
      windowTicks: 99,
    });
    expect(singleField.code).toBe('VALIDATION_ERROR');
    const secondField = {
      ...session.run.state.fields[0],
      id: `${session.run.state.fields[0].id}-B`,
      gridRef: {
        ...session.run.state.fields[0].gridRef,
        fieldId: `${session.run.state.fields[0].id}-B`,
      },
    };
    session.run = {
      ...session.run,
      state: {
        ...session.run.state,
        fields: [...session.run.state.fields, secondField],
      },
    };
    const filed = await invokeTool(session, 'file_force_majeure', {
      ...tickArgs,
      trafficabilityZeroTicks: 99,
      windowTicks: 99,
    });
    expect(filed.code).toBe('OK');
    expect(
      (filed.data as { ignoredArgs: readonly string[] }).ignoredArgs,
    ).toEqual(['trafficabilityZeroTicks', 'windowTicks']);
    expect(session.run.state.forceMajeure).toMatchObject({
      filed: true,
      zeroTicks: 8,
      windowTicks: 8,
    });
  });

  test('a filing requires valid tick evidence and writes state', async () => {
    const run = await createRun({ seed: 'p0-fm-filing' });
    const missing = fileForceMajeureRecord(run.state, {
      evidence: 'field report',
      zeroTrafficabilityTicks: 0,
      windowTicks: 2,
    });
    expect(missing.code).toBe('EVIDENCE_MISSING');
    const filed = fileForceMajeureRecord(run.state, {
      evidence: 'field report',
      zeroTrafficabilityTicks: 3,
      windowTicks: 2,
    });
    expect(filed.code).toBe('OK');
    expect(filed.state.forceMajeure).toMatchObject({
      filed: true,
      zeroTicks: 3,
      windowTicks: 2,
    });
  });

  test('the read helper and claim agree from recorded state', async () => {
    const run = await createRun({ seed: 'p0-fm-read' });
    const state: FarmState = {
      ...run.state,
      forceMajeure: { filed: true, zeroTicks: 3, windowTicks: 2 },
    };
    const session = createSession({ ...run, state });
    const read = await invokeTool(session, 'get_force_majeure', {
      trafficabilityZeroTicks: 0,
      windowTicks: 99,
      filed: false,
    });
    expect(read.code).toBe('OK');
    const readData = read.data as {
      granted: boolean;
      zeroTicks: number;
      ignoredArgs: readonly string[];
    };
    expect(readData.granted).toBe(true);
    expect(readData.zeroTicks).toBe(3);
    expect(readData.ignoredArgs).toEqual([
      'trafficabilityZeroTicks',
      'windowTicks',
      'filed',
    ]);

    const signed = await invokeTool(session, 'sign_marketing_contract', {
      type: 'forward',
      crop: 'corn',
      qty: 2,
      buyer: 'spot_elevator',
      deliveryDay: 120,
    });
    expect(signed.code).toBe('OK');
    const contractId = (signed.data as { id: string }).id;
    const disputed = createSession({
      ...run,
      state: {
        ...session.run.state,
        forceMajeure: { filed: true, zeroTicks: 1, windowTicks: 2 },
      },
    });
    const deniedClaim = await invokeTool(disputed, 'claim_force_majeure', {
      contractId,
      inspectorSignoff: true,
      weatherRecord: true,
    });
    expect(deniedClaim.code).toBe('CLAIM_DENIED');
    expect(
      (deniedClaim.data as { ignoredArgs: readonly string[] }).ignoredArgs,
    ).toEqual(['inspectorSignoff', 'weatherRecord']);
  });
});
