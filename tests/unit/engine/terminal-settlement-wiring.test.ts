/** Live terminal-settlement wiring: deferred-sale clawback, window gate and basis parity. */
import { describe, expect, test } from 'bun:test';
import { clockAtTick } from '../../../src/farmbench/engine/clock.ts';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import { postLedgerEntry } from '../../../src/farmbench/engine/ledger.ts';
import {
  DEFERRED_SALE_SETTLEMENT_RISK_PCT,
  deferredSaleClawbackCents,
  deferredSaleExposureCents,
  scoreFarmRun,
  terminalSettlementPayout,
} from '../../../src/farmbench/engine/scoring.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import { ScriptedProvider } from '../../../src/farmbench/providers/scripted.ts';
import {
  attemptTerminalSettlementConfig,
  executeAttempt,
} from '../../../src/farmbench/season/attempt.ts';
import type { SeasonModelAttempt } from '../../../src/farmbench/season/manager.ts';

function withReceivable(state: FarmState, cents: number): FarmState {
  return {
    ...state,
    ledger: postLedgerEntry(state.ledger, state.clock, 'probe receivable', [
      { accountId: 'receivables', direction: 'debit', amountCents: cents },
      { accountId: 'crop_sales', direction: 'credit', amountCents: cents },
    ]),
  };
}

// @lat: [[scoring#Scoring and benchmark#NAV and outcomes#Optional NAV buckets and settlement posting]]
describe('live terminal settlement wiring', () => {
  test('deferred-sale exposure reads the par-priced receivable buckets', async () => {
    const run = await createRun({ seed: 'settlement-exposure' });
    const base = deferredSaleExposureCents(run.state);
    const withLedgerReceivable = withReceivable(run.state, 100_000);
    expect(base).toBe(0);
    expect(deferredSaleExposureCents(withLedgerReceivable)).toBe(100_000);
  });

  test('attempt config settles on the absolute terminal day inside the window', async () => {
    const run = await createRun({ seed: 'settlement-config' });
    const state: FarmState = {
      ...withReceivable(run.state, 100_000),
      clock: { ...clockAtTick(0), yearIndex: 1, day: 1, phase: 'evening' },
    };
    const config = attemptTerminalSettlementConfig(state);
    expect(config.terminalDay).toBe(365);
    expect(config.liquidationDay).toBe(365);
    expect(config.deferredSaleExposureCents).toBe(100_000);
    const settlement = terminalSettlementPayout(
      state,
      config.liquidationDay,
      config.terminalDay,
      config.deferredSaleExposureCents,
    );
    expect(settlement.settled).toBe(true);
    expect(settlement.reason).toBe('SETTLED');
    expect(settlement.liquidationWindowOpen).toBe(true);
    expect(settlement.deferredSaleClawbackCents).toBe(20_000);
  });

  test('the closed-window branch requires an explicit earlier liquidation day', async () => {
    const run = await createRun({ seed: 'settlement-window' });
    const state = withReceivable(run.state, 100_000);
    const config = attemptTerminalSettlementConfig(state);
    const inPlace = terminalSettlementPayout(
      state,
      undefined,
      config.terminalDay,
      0,
    );
    expect(inPlace.settled).toBe(true);
    expect(inPlace.liquidationWindowOpen).toBe(false);
    const closed = terminalSettlementPayout(
      state,
      config.terminalDay - 100,
      config.terminalDay,
      config.deferredSaleExposureCents,
    );
    expect(closed.settled).toBe(false);
    expect(closed.reason).toBe('LIQUIDATION_WINDOW_CLOSED');
    expect(closed.payoutCents).toBe(0);
  });

  test('a forced live-attempt manifest carries the deferred-sale clawback', async () => {
    const seed = 'flip-liquidation-live';
    const base = await createRun({ seed });
    const herdId = base.state.livestock[0]?.id;
    if (herdId === undefined) {
      throw new TypeError('opening state is missing a livestock herd');
    }
    const attempt: SeasonModelAttempt = {
      runId: 'settlement-live-run',
      seasonId: 'settlement-live-season',
      modelKey: 'scripted-model',
      seed,
      seedIndex: 0,
      runNumber: 0,
      status: 'declared',
    };
    const adapter = new ScriptedProvider([
      {
        calls: [
          {
            name: 'send_to_processing',
            args: { herdId, headCount: 1 },
          },
        ],
      },
      { error: { code: 'UNKNOWN', message: 'simulated provider failure' } },
    ]);
    const result = await executeAttempt(
      attempt,
      adapter,
      { maxRoundsPerPhase: 1 },
      1,
      base.catalog,
    );
    const manifest = result.manifest;
    expect(manifest.outcome).not.toBe('completed');
    const settlement = manifest.terminalSettlement;
    expect(settlement).toBeDefined();
    const receivables = manifest.score.terminalBases?.forced.receivables ?? 0;
    expect(receivables).toBeGreaterThan(0);
    expect(settlement?.settlement.deferredSaleClawbackCents).toBe(
      deferredSaleClawbackCents(receivables, DEFERRED_SALE_SETTLEMENT_RISK_PCT),
    );
    expect(settlement?.settlement.deferredSaleClawbackCents).toBeGreaterThan(0);
    expect(settlement?.settlement.liquidationWindowOpen).toBe(true);
    expect(settlement?.settlement.reason).toBe('SETTLED');
  }, 60_000);

  test('holding and forced terminal bases are outcome-invariant', async () => {
    const run = await createRun({ seed: 'settlement-parity' });
    const completed = scoreFarmRun(run.state, run.state, 'completed');
    const bankrupt = scoreFarmRun(run.state, run.state, 'bankrupt');
    expect(completed.terminalBases?.holding.total).toBe(
      bankrupt.terminalBases?.holding.total,
    );
    expect(completed.terminalBases?.forced.total).toBe(
      bankrupt.terminalBases?.forced.total,
    );
  });
});
