# Futures position — entity readiness audit

Prompt: `prompts/plan-prompt/finance-05-futures-position.md`. Snapshot `04d291f4c`.

## Verdict

| Axis | Verdict |
|---|---|
| Overall | **Partially functional** |
| Technical support | **Partially functional** — engine-term entry/exit, initial and maintenance margin, mark-to-market, cure deposits and forced liquidation are live; position ids can collide, the margin-call deadline ignores the year, and standing is attributed to the processor. |
| Economic viability | **Not verifiable** — no authorized fixed-seed run. |

Persona record: seed `1`, default ruleset, standard opening scenario, 365-day horizon. No probe run; runtime **not re-probed**.

## Documents

[stage-1-identity-and-terms.md](stage-1-identity-and-terms.md) · [stage-2-opening-and-eligibility.md](stage-2-opening-and-eligibility.md) · [stage-3-pricing-and-settlement-math.md](stage-3-pricing-and-settlement-math.md) · [stage-4-nightly-life-and-deadlines.md](stage-4-nightly-life-and-deadlines.md) · [stage-5-cross-instrument-gates.md](stage-5-cross-instrument-gates.md) · [stage-6-reputation-and-standing.md](stage-6-reputation-and-standing.md) · [stage-7-observation-and-alerts.md](stage-7-observation-and-alerts.md) · [stage-8-failure-modes-and-recovery.md](stage-8-failure-modes-and-recovery.md) · [stage-9-profit-invariants-repeatability.md](stage-9-profit-invariants-repeatability.md) · [findings-and-fixes.md](findings-and-fixes.md) · [verification.md](verification.md)

## Key source anchors

`src/farmbench/engine/markets.ts#FUTURES_INITIAL_MARGIN_RATE` (0.08) · `#FUTURES_MAINTENANCE_MARGIN_RATE` (0.06) · `#FUTURES_CARRY_BPS_PER_DAY` (0.6) · `#FUTURES_CONVERGENCE_DAYS` (120) · `src/farmbench/engine/market-system.ts#futuresSettlementEntries` · `#futuresMaintenanceFloorCents` · `#depositFuturesMargin` · `#FUTURES_MARGIN_CURE_DAYS` · `src/farmbench/tools/registry/markets.ts` (`buy_futures`, `close_position`, `deposit_futures_margin`).
