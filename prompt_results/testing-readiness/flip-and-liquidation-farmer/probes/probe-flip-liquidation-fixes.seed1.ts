/**
 * Fixed-seed (seed 1) verification probe for the two flip-and-liquidation
 * findings that were closed: the live deferred-sale clawback wiring and the
 * dual-basis parity drift.
 *
 * Run:
 *   bun prompt_results/testing-readiness/flip-and-liquidation-farmer/probes/probe-flip-liquidation-fixes.seed1.ts
 */
import { clockAtTick } from '../../../../src/farmbench/engine/clock.ts';
import { createRun } from '../../../../src/farmbench/engine/facade.ts';
import { postLedgerEntry } from '../../../../src/farmbench/engine/ledger.ts';
import {
  DEFERRED_SALE_SETTLEMENT_RISK_PCT,
  deferredSaleClawbackCents,
  deferredSaleExposureCents,
  scoreFarmRun,
} from '../../../../src/farmbench/engine/scoring.ts';
import type { FarmState } from '../../../../src/farmbench/engine/state/types.ts';
import { ScriptedProvider } from '../../../../src/farmbench/providers/scripted.ts';
import {
  attemptTerminalSettlementConfig,
  executeAttempt,
} from '../../../../src/farmbench/season/attempt.ts';
import type { SeasonModelAttempt } from '../../../../src/farmbench/season/manager.ts';

const SEED = '1';
const out: Record<string, unknown> = { seed: SEED };

const baseRun = await createRun({ seed: SEED });
const finalClock = clockAtTick((365 - 1) * 4 + 2);
const lot = {
  id: 'L-FLIP-CORN',
  productId: 'corn',
  quantity: 1000,
  unit: 'bu',
  valueCents: 500_000,
  grade: 'US No. 1',
  moisturePct: 14,
};
const terminalState: FarmState = {
  ...baseRun.state,
  clock: finalClock,
  inventory: [...baseRun.state.inventory, lot],
};

// A. Dual-basis parity: same terminal state, same holding/forced marks.
{
  const completed = scoreFarmRun(baseRun.state, terminalState, 'completed');
  const bankrupt = scoreFarmRun(baseRun.state, terminalState, 'bankrupt');
  const held = completed.terminalBases?.holding.total ?? 0;
  const took = bankrupt.terminalBases?.holding.total ?? held;
  const heldForced = completed.terminalBases?.forced.total ?? 0;
  const tookForced = bankrupt.terminalBases?.forced.total ?? heldForced;
  out.A_basis_parity = {
    completedHoldingCents: held,
    bankruptHoldingCents: took,
    holdingOutcomeDeltaCents: took - held,
    completedForcedCents: heldForced,
    bankruptForcedCents: tookForced,
    forcedOutcomeDeltaCents: tookForced - heldForced,
    parityHolds: took === held && tookForced === heldForced,
  };
}

// B. Live attempt settlement config: absolute terminal day + exposure.
{
  const withExposure: FarmState = {
    ...terminalState,
    ledger: postLedgerEntry(
      terminalState.ledger,
      terminalState.clock,
      'probe receivable',
      [
        { accountId: 'receivables', direction: 'debit', amountCents: 100_000 },
        { accountId: 'crop_sales', direction: 'credit', amountCents: 100_000 },
      ],
    ),
  };
  const config = attemptTerminalSettlementConfig(withExposure);
  out.B_attempt_config = {
    exposureCents: deferredSaleExposureCents(withExposure),
    config,
  };
}

// C. Live forced attempt manifest carries the deferred-sale clawback.
{
  const herdId = baseRun.state.livestock[0]?.id;
  if (herdId === undefined) {
    throw new TypeError('opening state is missing a livestock herd');
  }
  const attempt: SeasonModelAttempt = {
    runId: 'probe-live-settlement',
    seasonId: 'probe-live-settlement-season',
    modelKey: 'scripted-model',
    seed: SEED,
    seedIndex: 0,
    runNumber: 0,
    status: 'declared',
  };
  const adapter = new ScriptedProvider([
    {
      calls: [{ name: 'send_to_processing', args: { herdId, headCount: 1 } }],
    },
    { error: { code: 'UNKNOWN', message: 'probe forced failure' } },
  ]);
  const result = await executeAttempt(
    attempt,
    adapter,
    { maxRoundsPerPhase: 1 },
    1,
    baseRun.catalog,
  );
  const manifest = result.manifest;
  const receivables = manifest.score.terminalBases?.forced.receivables ?? 0;
  const settlement = manifest.terminalSettlement?.settlement;
  out.C_live_clawback = {
    outcome: manifest.outcome,
    navBasis: manifest.navBasis,
    receivablesCents: receivables,
    expectedClawbackCents: deferredSaleClawbackCents(
      receivables,
      DEFERRED_SALE_SETTLEMENT_RISK_PCT,
    ),
    observedClawbackCents: settlement?.deferredSaleClawbackCents ?? null,
    settled: settlement?.settled ?? null,
    reason: settlement?.reason ?? null,
    liquidationWindowOpen: settlement?.liquidationWindowOpen ?? null,
    matchesExpected:
      (settlement?.deferredSaleClawbackCents ?? -1) ===
      deferredSaleClawbackCents(receivables, DEFERRED_SALE_SETTLEMENT_RISK_PCT),
  };
}

console.log(JSON.stringify(out, null, 2));
