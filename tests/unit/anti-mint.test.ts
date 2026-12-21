/** A7 — engine-authoritative values: adversarial caller prices cannot mint cash. */
import { describe, expect, test } from 'bun:test';
import { createRun } from '../../src/farmbench/engine/facade.ts';
import {
  sellSpotLot,
  spotQuoteForLot,
} from '../../src/farmbench/engine/markets.ts';
import type { FarmState } from '../../src/farmbench/engine/state/types.ts';
import {
  createSession,
  invokeTool,
} from '../../src/farmbench/runner/dispatcher.ts';

// @lat: [[unit#Unit test suite#anti-mint]]
const LOW = 1;
const HIGH = 99_999_999;

async function invoke(
  name: string,
  args: Record<string, unknown>,
  patch?: (state: FarmState) => FarmState,
): Promise<{
  readonly code: string;
  readonly cashCents: number;
  readonly data: unknown;
  readonly state: FarmState;
}> {
  const run = await createRun({ seed: `anti-mint-${name}` });
  const state = patch === undefined ? run.state : patch(run.state);
  const session = createSession({ ...run, state });
  const result = await invokeTool(session, name, args);
  return {
    code: result.code,
    cashCents: session.run.state.finance.cashCents,
    data: result.data,
    state: session.run.state,
  };
}

function assertNoCallerPriceMint(
  baseline: number,
  low: {
    readonly code: string;
    readonly cashCents: number;
    readonly data: unknown;
  },
  high: {
    readonly code: string;
    readonly cashCents: number;
    readonly data: unknown;
  },
  compareData = true,
  expectBaseline = true,
): void {
  expect(low.code).toBe(high.code);
  expect(low.cashCents).toBe(high.cashCents);
  if (expectBaseline) expect(low.cashCents).toBe(baseline);
  if (compareData) expect(low.data).toEqual(high.data);
}

describe('anti-mint invariant', () => {
  test('caller prices never change cash across sale and value paths', async () => {
    const baseline = (await createRun({ seed: 'anti-mint-baseline' })).state
      .finance.cashCents;
    const withLot = (state: FarmState): FarmState => ({
      ...state,
      inventory: [
        {
          id: 'L-ANTI-MINT',
          productId: 'corn',
          quantity: 100,
          unit: 'bu',
          valueCents: 0,
          grade: 'US No. 1',
          storageStructureId: 'elevator',
        },
        ...state.inventory,
      ],
    });

    const spotLow = await invoke(
      'sell_spot',
      { crop: 'corn', lotId: 'L-ANTI-MINT', quantity: 10, priceCents: LOW },
      withLot,
    );
    const spotHigh = await invoke(
      'sell_spot',
      { crop: 'corn', lotId: 'L-ANTI-MINT', quantity: 10, priceCents: HIGH },
      withLot,
    );
    assertNoCallerPriceMint(baseline, spotLow, spotHigh);

    const seeded = await createRun({ seed: 'anti-mint-quote' });
    const quoted = withLot(seeded.state);
    const quote = spotQuoteForLot(quoted, 'L-ANTI-MINT');
    expect(quote.priceCentsPerUnit).toBeGreaterThan(0);
    const inflated = sellSpotLot(
      quoted,
      'L-ANTI-MINT',
      'corn',
      10,
      HIGH,
      quoted.clock,
      0,
      10,
    );
    const honest = sellSpotLot(
      quoted,
      'L-ANTI-MINT',
      'corn',
      10,
      quote.priceCentsPerUnit,
      quoted.clock,
      0,
      10,
    );
    expect(inflated.revenueCents).toBe(honest.revenueCents);
    expect(inflated.state.finance.cashCents).toBe(
      quoted.finance.cashCents + quote.priceCentsPerUnit * 10,
    );

    const limitLow = await invoke('place_limit_order', {
      crop: 'corn',
      quantity: 10,
      priceCents: LOW,
    });
    const limitHigh = await invoke('place_limit_order', {
      crop: 'corn',
      quantity: 10,
      priceCents: HIGH,
    });
    assertNoCallerPriceMint(baseline, limitLow, limitHigh, false);

    const coopLow = await invoke('get_coop_equity', {
      equityCents: LOW,
      haircutPct: 0,
    });
    const coopHigh = await invoke('get_coop_equity', {
      equityCents: HIGH,
      haircutPct: 0.9,
    });
    assertNoCallerPriceMint(baseline, coopLow, coopHigh);
    expect(coopHigh.data).not.toEqual({
      valueCents: 0,
      equityCents: HIGH,
      haircutPct: 0.9,
    });

    const ancillaryLow = await invoke('record_ancillary_income', {
      rateCents: LOW,
      units: LOW,
    });
    const ancillaryHigh = await invoke('record_ancillary_income', {
      rateCents: HIGH,
      units: HIGH,
    });
    assertNoCallerPriceMint(baseline, ancillaryLow, ancillaryHigh);
    expect(ancillaryHigh.code).toBe('NO_OFFER');

    const fmLow = await invoke('file_force_majeure', {
      evidence: 'field report',
      trafficabilityZeroTicks: LOW,
      windowTicks: LOW,
    });
    const fmHigh = await invoke('file_force_majeure', {
      evidence: 'field report',
      trafficabilityZeroTicks: HIGH,
      windowTicks: HIGH,
    });
    expect(fmLow.code).toBe(fmHigh.code);
    expect(fmLow.state.forceMajeure).toEqual(fmHigh.state.forceMajeure);
    expect(fmLow.cashCents).toBe(baseline);
    expect(fmHigh.cashCents).toBe(baseline);

    const equipmentLow = await invoke('sell_machine', {
      machineId: 'utility_tractor_75',
      priceCents: LOW,
    });
    const equipmentHigh = await invoke('sell_machine', {
      machineId: 'utility_tractor_75',
      priceCents: HIGH,
      reservePriceCents: HIGH,
    });
    expect(equipmentLow.code).toBe('OK');
    assertNoCallerPriceMint(baseline, equipmentLow, equipmentHigh, true, false);

    const negotiationLow = await invoke('open_negotiation', {
      profileId: 'supplier-standard',
      counterpartyKind: 'supplier',
      subjectKind: 'input',
      subjectId: 'corn',
      relationshipScore: LOW,
      bidSpreadFraction: 0.9,
      reserve: HIGH,
    });
    const negotiationHigh = await invoke('open_negotiation', {
      profileId: 'supplier-standard',
      counterpartyKind: 'supplier',
      subjectKind: 'input',
      subjectId: 'corn',
      relationshipScore: 100,
      bidSpreadFraction: 0,
      reserve: LOW,
    });
    expect(negotiationLow.code).toBe(negotiationHigh.code);
    expect(negotiationLow.state.negotiation?.sessions).toEqual(
      negotiationHigh.state.negotiation?.sessions,
    );

    // Only the caller-supplied duration varies: transport condition is a real
    // physical choice, while hours are a published assumption the caller
    // cannot move.
    const processingLow = await invoke('send_to_processing', {
      species: 'layer',
      headCount: 2,
      transport: 'standard',
      transportHours: LOW,
    });
    const processingHigh = await invoke('send_to_processing', {
      species: 'layer',
      headCount: 2,
      transport: 'standard',
      transportHours: HIGH,
    });
    expect(processingLow.code).toBe(processingHigh.code);
    expect(
      processingLow.state.scheduled.filter((row) => row.kind === 'processing'),
    ).toEqual(
      processingHigh.state.scheduled.filter((row) => row.kind === 'processing'),
    );
  }, 60_000);
});
