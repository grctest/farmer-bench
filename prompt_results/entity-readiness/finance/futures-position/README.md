# Futures position - entity readiness audit

Entity: `futures position` (Futures, a marked-to-market futures position with margin).
Method: source-only re-audit of current `src/` on 2026-12-13; no tests, dispatcher probes,
live providers or runtime runs were executed. Every claim is source-verified,
committed-artifact, runtime-probed or historical, and is labelled.

## Verdict

- Overall: **Partially functional** (technical support), **not established** (economics).
- Technical support: the open -> mark -> margin-call -> cure/liquidate -> expire/close loop is
  registered, reachable, dispatched and settles from persisted market state. Identity and
  observation defects remain (see below).
- Economic viability: not established. No committed futures-specific evidence exists and no
  fixed-seed 365-day run was executed; generic reference profitability does not establish
  entity profitability.

## Fixed audit setup

- Seed/ruleset/scenario/horizon: none executed. The persona (365-day season using one
  futures position) is described but not run, per the source-only rule.
- Runtime behaviour: not re-probed.

## Severity counts

- Critical: 0
- High: 1 (FUT-04)
- Medium: 3 (FUT-05, FUT-06, FUT-07)
- Low: 3 (FUT-08, FUT-09, FUT-10)

## Deliverables

| File | Stage |
| --- | --- |
| [stage-1-identity-terms.md](stage-1-identity-terms.md) | 1. Identity and terms |
| [stage-2-opening-eligibility.md](stage-2-opening-eligibility.md) | 2. Opening and eligibility |
| [stage-3-pricing-settlement-math.md](stage-3-pricing-settlement-math.md) | 3. Pricing and settlement math |
| [stage-4-nightly-life-deadlines.md](stage-4-nightly-life-deadlines.md) | 4. Nightly life and deadlines |
| [stage-5-cross-instrument-gates.md](stage-5-cross-instrument-gates.md) | 5. Cross-instrument gates |
| [stage-6-reputation-standing.md](stage-6-reputation-standing.md) | 6. Reputation and standing |
| [stage-7-observation-alerts.md](stage-7-observation-alerts.md) | 7. Observation and alerts |
| [stage-8-failure-modes-recovery.md](stage-8-failure-modes-recovery.md) | 8. Failure modes and recovery |
| [stage-9-profit-invariants-repeatability.md](stage-9-profit-invariants-repeatability.md) | 9. Profit, invariants and repeatability |
| [findings-and-fixes.md](findings-and-fixes.md) | Ranked findings with exact fixes and regression scenarios |
| [verification.md](verification.md) | Sources read, commands not run, evidence classes, environment |

## Primary source anchors

- `src/farmbench/engine/markets.ts#FUTURES_INITIAL_MARGIN_RATE`,
  `#FUTURES_MAINTENANCE_MARGIN_RATE`, `#FUTURES_CARRY_BPS_PER_DAY`, `#FUTURES_CONVERGENCE_DAYS`,
  `#futuresQuoteCents`, `#futuresMarkPriceCents`.
- `src/farmbench/engine/market-system.ts#futuresSettlementEntries`,
  `#futuresMaintenanceFloorCents`, `#depositFuturesMargin`, `#markFuturesToMarket`,
  `#settleExpiredFutures`, `#enforceFuturesMaintenance`, `#futuresMarginAssetCents`.
- `src/farmbench/tools/registry/markets.ts` (`buy_futures`, `close_position`,
  `deposit_futures_margin`), `src/farmbench/tools/registry/quotes.ts`
  (`get_futures_curve`, `get_futures_positions`).
