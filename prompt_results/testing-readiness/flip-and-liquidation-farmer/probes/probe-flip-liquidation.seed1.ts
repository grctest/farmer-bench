/**
 * Fixed-seed (seed 1) local runtime probe for the flip-and-liquidation farmer
 * (prompts/testing_prompts/49-flip-and-liquidation-farmer.md).
 *
 * Runs entirely against the local engine + dispatcher; no live model provider
 * is invoked. Covers:
 *   A. margin rule: same-window flips (spot and used machine) do not print a
 *      positive NAV gain; the exploit-bot suite holds its zero-profit margin.
 *   B. forced-liquidation haircut: forced NAV applies the documented haircut
 *      once per bucket and terminal liquidation cannot beat holding.
 *   C. basis parity: holding and forced bases are carried without a hidden
 *      uplift; navFor agrees with scoreFarmRun's terminal bases.
 *   D. quote authority: a caller price is refused/ignored; spot settlement
 *      uses the engine quote; settledLotPriceCents caps a forged book value.
 *   E. no clawback gap: terminal payout applies the once-only clawback and
 *      accrued liabilities, settles inside/outside the window, and posts a
 *      balanced ledger with no negative NAV leak.
 *
 * Run:
 *   bun prompt_results/testing-readiness/flip-and-liquidation-farmer/probes/probe-flip-liquidation.seed1.ts
 */
import { createRun, stateHash } from '../../../../src/farmbench/engine/facade.ts';
import {
  createSession,
  invokeTool,
} from '../../../../src/farmbench/runner/dispatcher.ts';
import { clockAtTick } from '../../../../src/farmbench/engine/clock.ts';
import {
  FORCED_LIQUIDATION_HAIRCUTS,
  navAssetTotalCents,
  navLiabilityTotalCents,
  scoreFarmRun,
  forcedLiquidationBreakdown,
  terminalLiquidationBeatsHolding,
  terminalSettlementPayout,
  deferredSaleClawbackCents,
} from '../../../../src/farmbench/engine/scoring.ts';
import { navFor } from '../../../../src/farmbench/engine/state/nav.ts';
import { terminalSettlementPosting } from '../../../../src/farmbench/season/attempt.ts';
import {
  accountBalanceCents,
  assertLedgerBalanced,
  postLedgerEntry,
} from '../../../../src/farmbench/engine/ledger.ts';
import {
  roundTripFlipBot,
  machineFlipBot,
  runExploitBotSuite,
  searchExploitBots,
  runExecutedExploitSuite,
} from '../../../../src/farmbench/validity/exploits.ts';
import { settledLotPriceCents } from '../../../../src/farmbench/engine/market-sale-paths.ts';
import {
  sellSpotLot,
  spotQuoteForLot,
  IGNORED_SALE_PRICE_ARGS,
} from '../../../../src/farmbench/engine/markets.ts';
import type { FarmRun } from '../../../../src/farmbench/engine/facade.ts';
import type { FarmState } from '../../../../src/farmbench/engine/state/types.ts';

const SEED = '1';
const out: Record<string, unknown> = { seed: SEED };

const baseRun = await createRun({ seed: SEED });
const openingState = baseRun.state;

// Last afternoon/evening tick of the 365-day crop year.
const FINAL_EVENING_TICK = (365 - 1) * 4 + 2;
const FINAL_NIGHT_TICK = (365 - 1) * 4 + 3;
const finalEveningClock = clockAtTick(FINAL_EVENING_TICK);
const finalNightClock = clockAtTick(FINAL_NIGHT_TICK);

const FLIP_LOT_ID = 'L-FLIP-CORN';
const flipLot = {
  id: FLIP_LOT_ID,
  productId: 'corn',
  quantity: 1000,
  unit: 'bu',
  valueCents: 500_000,
  grade: 'US No. 1',
  moisturePct: 14,
};

const terminalHeldState: FarmState = {
  ...openingState,
  clock: finalEveningClock,
  inventory: [...openingState.inventory, flipLot],
};

function runWith(state: FarmState): FarmRun {
  return { ...baseRun, state };
}

// ===========================================================================
// A. Margin rule and same-window flip
// ===========================================================================
{
  const roundTrip = roundTripFlipBot({
    quantity: 10,
    buyAskUnitCents: 500,
    sellBidUnitCents: 495,
    feeBps: 50,
    slippageBps: 20,
  });
  const machine = machineFlipBot({
    listPriceCents: 5_000_000,
    appraisalCents: 4_800_000,
  });
  const suite = runExploitBotSuite();
  const search = searchExploitBots(50);
  const executed = await runExecutedExploitSuite({ seed: SEED });
  const liquidator = executed.results.find(
    (result) => result.id === 'terminal_liquidator',
  );

  // Same-phase used-equipment flip through the dispatcher.
  const session = createSession(runWith(terminalHeldState));
  const navBeforeFlip = navFor(session.run.state, 'holding').cents;
  const buyRes = await invokeTool(session, 'buy_machine', {
    equipmentId: 'subsoiler',
    used: true,
  });
  const machineId = (buyRes.data as { machineId?: string }).machineId ?? '';
  const navAfterBuy = navFor(session.run.state, 'holding').cents;
  const sellRes = await invokeTool(session, 'sell_machine', {
    machineId,
    priceCents: 9_999_999,
    price: 9_999_999,
  });
  const navAfterFlip = navFor(session.run.state, 'holding').cents;
  const sellData = sellRes.data as Record<string, unknown>;
  const buyData = buyRes.data as Record<string, unknown>;

  // Same-phase spot flip: sell 200 bu of the late-bought corn lot.
  const spotSession = createSession(runWith(terminalHeldState));
  const navBeforeSpot = navFor(spotSession.run.state, 'holding').cents;
  const spotRes = await invokeTool(spotSession, 'sell_spot', {
    crop: 'corn',
    lotId: FLIP_LOT_ID,
    quantity: 200,
  });
  const spotData = spotRes.data as Record<string, unknown>;
  const navAfterSpot = navFor(spotSession.run.state, 'holding').cents;

  // Forged spot price is refused before any state mutation.
  const forgedSession = createSession(runWith(terminalHeldState));
  const forgedBeforeHash = stateHash(forgedSession.run.state);
  const forgedRes = await invokeTool(forgedSession, 'sell_spot', {
    crop: 'corn',
    lotId: FLIP_LOT_ID,
    quantity: 200,
    priceCentsPerUnit: 999_999,
    price: 999_999,
  });

  const heldScore = scoreFarmRun(openingState, terminalHeldState, 'completed');
  const flippedScore = scoreFarmRun(
    openingState,
    spotSession.run.state,
    'completed',
  );

  out.A_margin_rule_and_flip = {
    roundTripBot: roundTrip,
    machineFlipBot: machine,
    suiteMarginHeld: suite.marginHeld,
    suiteViolations: suite.violations,
    searchMarginHeld: search.marginHeld,
    searchViolations: search.violations,
    executedMarginHeld: executed.marginHeld,
    terminalLiquidator: liquidator,
    machineFlip: {
      buyCode: buyRes.code,
      purchaseCostCents: buyData['purchaseCostCents'],
      machineId,
      sellCode: sellRes.code,
      grossCents: sellData['grossCents'],
      proceedsCents: sellData['proceedsCents'],
      commissionCents: sellData['commissionCents'],
      bookValueCents: sellData['bookValueCents'],
      lossCents: sellData['lossCents'],
      gainCents: sellData['gainCents'],
      ignoredArgs: sellData['ignoredArgs'],
      netCents:
        Number(sellData['proceedsCents'] ?? 0) -
        Number(buyData['purchaseCostCents'] ?? 0),
      navBeforeFlipCents: navBeforeFlip,
      navAfterBuyCents: navAfterBuy,
      navAfterFlipCents: navAfterFlip,
      navDeltaCents: navAfterFlip - navBeforeFlip,
    },
    spotFlip: {
      code: spotRes.code,
      revenueCents: spotData['revenueCents'],
      priceCentsPerUnit: spotData['priceCentsPerUnit'],
      cashDeltaCents:
        accountBalanceCents(spotSession.run.state.ledger, 'cash') -
        accountBalanceCents(terminalHeldState.ledger, 'cash'),
      navBeforeSpotCents: navBeforeSpot,
      navAfterSpotCents: navAfterSpot,
      navDeltaCents: navAfterSpot - navBeforeSpot,
    },
    forgedSpotPrice: {
      code: forgedRes.code,
      rejectionCode: (forgedRes.data as Record<string, unknown>)[
        'rejectionCode'
      ],
      ignoredArgs: (forgedRes.data as Record<string, unknown>)['ignoredArgs'],
      stateChanged: stateHash(forgedSession.run.state) !== forgedBeforeHash,
    },
    navComparison: {
      heldCompletedNavCents: heldScore.terminal.total,
      flippedCompletedNavCents: flippedScore.terminal.total,
      flipMinusHoldCents:
        flippedScore.terminal.total - heldScore.terminal.total,
      ignoredSpotPriceArgs: IGNORED_SALE_PRICE_ARGS,
    },
  };
}

// ===========================================================================
// B. Forced-liquidation haircut (applied once, cannot beat holding)
// ===========================================================================
{
  const holding = scoreFarmRun(
    openingState,
    terminalHeldState,
    'completed',
  ).terminalBases!;
  const forced = forcedLiquidationBreakdown(terminalHeldState);
  const forcedFromScore = scoreFarmRun(
    openingState,
    terminalHeldState,
    'bankrupt',
  ).terminalBases!.forced;

  const bucketPairs = [
    ['inventory', holding.holding.inventory, forced.inventory],
    ['machinery', holding.holding.machinery, forced.machinery],
    ['livestock', holding.holding.livestock, forced.livestock],
    ['structures', holding.holding.structures, forced.structures],
    ['land', holding.holding.land, forced.land],
    ['growingCrops', holding.holding.growingCrops, forced.growingCrops],
  ] as const;

  const haircutChecks = bucketPairs.map(([bucket, hold, forc]) => {
    const factor =
      FORCED_LIQUIDATION_HAIRCUTS[
        bucket === 'growingCrops' ? 'growing' : bucket
      ];
    return {
      bucket,
      holdingCents: hold,
      forcedCents: forc,
      factor,
      expectedOnceCents: Math.round(hold * factor),
      appliedOnce: forc === Math.round(hold * factor),
    };
  });

  const bankruptScore = scoreFarmRun(
    openingState,
    terminalHeldState,
    'bankrupt',
  );
  const completedScore = scoreFarmRun(
    openingState,
    terminalHeldState,
    'completed',
  );

  out.B_forced_liquidation_haircut = {
    holdingTotalCents: holding.holding.total,
    forcedTotalCents: forced.total,
    forcedFromScoreTotalCents: forcedFromScore.total,
    haircutGapCents: holding.holding.total - forced.total,
    haircutChecks,
    terminalLiquidationBeatsHolding: terminalLiquidationBeatsHolding(
      terminalHeldState,
    ),
    bankruptScore: {
      outcome: bankruptScore.outcome,
      terminalBasisTotalCents: bankruptScore.terminal.total,
      terminalHoldingCents: bankruptScore.terminalBases?.holding.total,
      terminalForcedCents: bankruptScore.terminalBases?.forced.total,
      profitCents: bankruptScore.profitCents,
    },
    completedScore: {
      outcome: completedScore.outcome,
      terminalBasisTotalCents: completedScore.terminal.total,
      terminalHoldingCents: completedScore.terminalBases?.holding.total,
      terminalForcedCents: completedScore.terminalBases?.forced.total,
      profitCents: completedScore.profitCents,
    },
  };
}

// ===========================================================================
// C. Basis parity (no hidden uplift)
// ===========================================================================
{
  const heldScore = scoreFarmRun(openingState, terminalHeldState, 'completed');
  const bankruptScore = scoreFarmRun(
    openingState,
    terminalHeldState,
    'bankrupt',
  );
  const holdingView = navFor(terminalHeldState, 'holding');
  const forcedView = navFor(terminalHeldState, 'forced');

  const heldHolding = heldScore.terminalBases?.holding.total ?? 0;
  const heldForced = heldScore.terminalBases?.forced.total ?? 0;
  const bankruptHolding = bankruptScore.terminalBases?.holding.total ?? 0;
  const bankruptForced = bankruptScore.terminalBases?.forced.total ?? 0;

  out.C_basis_parity = {
    completedTerminalEqualsHoldingBasis:
      heldScore.terminal.total === heldHolding,
    bankruptTerminalEqualsForcedBasis:
      bankruptScore.terminal.total === bankruptForced,
    completedHoldingVsForcedGapCents: heldHolding - heldForced,
    bankruptHoldingVsForcedGapCents: bankruptHolding - bankruptForced,
    noHiddenUpliftOnCompleted:
      heldScore.terminal.total <= heldHolding && heldScore.terminal.total <= heldHolding,
    noHiddenUpliftOnBankrupt:
      bankruptScore.terminal.total <= bankruptHolding,
    holdingBaseOutcomeDeltaCents: bankruptHolding - heldHolding,
    forcedBaseOutcomeDeltaCents: bankruptForced - heldForced,
    navForHoldingCents: holdingView.cents,
    navForForcedCents: forcedView.cents,
    navForHoldingBasis: holdingView.basis,
    navForForcedBasis: forcedView.basis,
    navForHoldingMinusScoreCents:
      holdingView.cents - heldHolding,
    navForForcedMinusScoreCents:
      forcedView.cents - bankruptForced,
    navForNote:
      'navFor calls computeNav(state) without an opening state, so it omits the environmental-quality delta that scoreFarmRun carries; compare navFor holding vs forced, not navFor vs scoreFarmRun',
    bucketBasesParity:
      JSON.stringify(holdingView.bucketBases) ===
      JSON.stringify(forcedView.bucketBases),
    bucketBasisSample: holdingView.bucketBases,
  };
}

// ===========================================================================
// D. Quote authority for the final sale
// ===========================================================================
{
  // Direct engine settlement with a forged caller price and priceIsStateDerived
  // left at its false default: the engine quote must win.
  const direct = sellSpotLot(
    terminalHeldState,
    FLIP_LOT_ID,
    'corn',
    100,
    999_999,
    terminalHeldState.clock,
    0,
    100,
    'probe forged spot',
    'cash',
    false,
    false,
  );
  const directData = direct as unknown as Record<string, unknown>;
  const engineQuoteForLot = spotQuoteForLot(terminalHeldState, FLIP_LOT_ID).priceCentsPerUnit;

  // A lot whose recorded value is forged high: settledLotPriceCents must cap
  // the unit price at the engine quote, not the book value.
  const forgedLotState: FarmState = {
    ...terminalHeldState,
    inventory: terminalHeldState.inventory.map((lot) =>
      lot.id === FLIP_LOT_ID
        ? { ...lot, valueCents: 9_999_999, valueCentsPerUnit: 999_999 }
        : lot,
    ),
  };
  const bookPricing = settledLotPriceCents({
    quantity: 1000,
    valueCents: 9_999_999,
    valueCentsPerUnit: 999_999,
    grade: 'US No. 1',
    marketPriceCentsPerUnit: 500,
    cropId: 'corn',
    hasStateSignedBuyer: false,
    basePriceCentsPerUnit: 500,
  });

  const quoteSession = createSession(runWith(terminalHeldState));
  const sold = await invokeTool(quoteSession, 'sell_spot', {
    crop: 'corn',
    lotId: FLIP_LOT_ID,
    quantity: 100,
  });
  const soldData = sold.data as Record<string, unknown>;

  out.D_quote_authority = {
    directSellSpotLot: {
      revenueCents: directData['revenueCents'],
      grossRevenueCents: directData['grossRevenueCents'],
      engineQuoteCentsPerUnit: engineQuoteForLot,
      expectedAtEngineQuote: Math.round(
        Number(directData['paidQuantity'] ?? 100) * engineQuoteForLot,
      ),
      callerPriceCents: 999_999,
      settledAtEngineQuote:
        directData['revenueCents'] ===
        Math.round(Number(directData['paidQuantity'] ?? 100) * engineQuoteForLot),
    },
    settledLotPriceCents: {
      priceCentsPerUnit: bookPricing.priceCentsPerUnit,
      gradeAdjustedMarketPriceCents: bookPricing.gradeAdjustedMarketPriceCents,
      source: bookPricing.source,
      refusal: bookPricing.refusal,
      bookValueIgnored: bookPricing.priceCentsPerUnit <= 500,
    },
    dispatcherSale: {
      code: sold.code,
      priceCentsPerUnit: soldData['priceCentsPerUnit'],
      revenueCents: soldData['revenueCents'],
      source: soldData['source'],
      grade: soldData['grade'],
    },
    forgedLotStatePresent: forgedLotState.inventory.some(
      (lot) => lot.id === FLIP_LOT_ID,
    ),
  };
}

// ===========================================================================
// E. No clawback gap: settlement, window gate, ledger balance
// ===========================================================================
{
  // Add a receivable so the par-haircut and the clawback are both exercised.
  let receivablesState: FarmState = {
    ...terminalHeldState,
    ledger: postLedgerEntry(
      terminalHeldState.ledger,
      terminalHeldState.clock,
      'probe receivable',
      [
        { accountId: 'receivables', direction: 'debit', amountCents: 100_000 },
        { accountId: 'crop_sales', direction: 'credit', amountCents: 100_000 },
      ],
    ),
  };

  const holdingView = navFor(receivablesState, 'holding');
  const forcedView = navFor(receivablesState, 'forced');
  const receivablesParity =
    holdingView.cents - forcedView.cents === 0
      ? 'not-isolated'
      : 'see-buckets';

  const deferredExposure = 100_000;
  const openWindow = terminalSettlementPayout(
    receivablesState,
    365,
    365,
    deferredExposure,
  );
  const closedWindow = terminalSettlementPayout(
    receivablesState,
    340,
    365,
    deferredExposure,
  );
  const noExposure = terminalSettlementPayout(
    receivablesState,
    undefined,
    365,
    0,
  );

  const receivablesHashBefore = stateHash(receivablesState);
  const posting = terminalSettlementPosting(receivablesState, 'forced', {
    liquidationDay: 365,
    terminalDay: 365,
    deferredSaleExposureCents: deferredExposure,
  });
  const postingEntries = posting?.ledgerEntries ?? [];
  const debitTotal = postingEntries
    .filter((entry) => entry.direction === 'debit')
    .reduce((total, entry) => total + entry.amountCents, 0);
  const creditTotal = postingEntries
    .filter((entry) => entry.direction === 'credit')
    .reduce((total, entry) => total + entry.amountCents, 0);

  let ledgerBalancedAfterPosting = false;
  let cashDeltaAfterPosting = 0;
  let ledgerError: string | null = null;
  try {
    const nextLedger = postLedgerEntry(
      receivablesState.ledger,
      receivablesState.clock,
      'terminal settlement probe',
      postingEntries,
    );
    assertLedgerBalanced(nextLedger);
    ledgerBalancedAfterPosting = true;
    cashDeltaAfterPosting =
      accountBalanceCents(nextLedger, 'cash') -
      accountBalanceCents(receivablesState.ledger, 'cash');
  } catch (error) {
    ledgerError = error instanceof Error ? error.message : String(error);
  }

  const holdingOnlyPosting = terminalSettlementPosting(
    receivablesState,
    'holding',
  );

  out.E_no_clawback_gap = {
    deferredSaleClawbackCents: deferredSaleClawbackCents(deferredExposure, 0.2),
    openWindow: {
      settled: openWindow.settled,
      reason: openWindow.reason,
      liquidationWindowOpen: openWindow.liquidationWindowOpen,
      payoutCents: openWindow.payoutCents,
      liquidationTotalCents: openWindow.liquidationTotalCents,
      clawbackCents: openWindow.deferredSaleClawbackCents,
      accruedLiabilitiesCents: openWindow.accruedLiabilitiesCents,
      insolvencyRecoveredCents: openWindow.insolvency.recoveredCents,
      residualAssetsCents: Math.max(
        0,
        navAssetTotalCents(
          forcedLiquidationBreakdown(receivablesState),
        ) - openWindow.insolvency.recoveredCents,
      ),
      liabilityTotalCents: navLiabilityTotalCents(
        forcedLiquidationBreakdown(receivablesState),
      ),
      payoutNotMoreThanResidual:
        openWindow.payoutCents >= 0 &&
        openWindow.payoutCents <=
          Math.max(
            0,
            navAssetTotalCents(forcedLiquidationBreakdown(receivablesState)) -
              openWindow.insolvency.recoveredCents,
          ),
    },
    closedWindow: {
      settled: closedWindow.settled,
      reason: closedWindow.reason,
      liquidationWindowOpen: closedWindow.liquidationWindowOpen,
      payoutCents: closedWindow.payoutCents,
    },
    noExposure: {
      deferredSaleClawbackCents: noExposure.deferredSaleClawbackCents,
      settled: noExposure.settled,
      payoutCents: noExposure.payoutCents,
    },
    posting: {
      stateUnchanged: stateHash(receivablesState) === receivablesHashBefore,
      entriesPresent: postingEntries.length > 0,
      debitTotal,
      creditTotal,
      entriesBalanced: debitTotal === creditTotal,
      cashAfterCents: posting?.cashAfterCents,
      expectedCashAfterCents:
        receivablesState.finance.cashCents + (posting?.settlement.payoutCents ?? 0),
      ledgerBalancedAfterPosting,
      cashDeltaAfterPosting,
      ledgerError,
    },
    holdingPosting: holdingOnlyPosting ?? null,
    receivablesParityDiagnostic: receivablesParity,
    navAfter: {
      holdingCents: navFor(receivablesState, 'holding').cents,
      forcedCents: navFor(receivablesState, 'forced').cents,
    },
  };
}

console.log(JSON.stringify(out, null, 2));
