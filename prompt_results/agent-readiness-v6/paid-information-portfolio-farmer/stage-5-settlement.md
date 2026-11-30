# Stage 5 — Settlement

**Verdict:** Partially functional. Information costs post once and reconcile with NAV, but the purchased fidelity never reaches a priced marketing/agronomy decision through the public surface; the value-of-information tools are read-only (F110-01).

## Evidence matrix

| Claim | Current symbol / source | Evidence class | Status |
|---|---|---|---|
| Costs post once | `info-economy.ts:475-499` (`payCash` + one record) | source-verified | pass |
| NAV reconciliation | `src/farmbench/engine/scoring.ts#computeNav:757` (`sensors` bucket) | source-verified | pass |
| Fidelity in observation | `src/farmbench/engine/observe.ts:2802-2808`; `providers/prompt.ts#buildDayPrompt:350` (consumes observation) | source-verified | pass |
| VOI changes a decision | `get_marketing_plan` coherence-only (`info-economy.ts:1009`); `submit_forecast` read-only (`:1034-1039`); no call chain from fidelity multipliers to a priced sale/input tool | source-verified | **F110-01** |

## Complete trace

- **Exposed:** `get_marketing_plan`, `get_forecast_calibration`, `get_trial_results` provider-visible.
- **Reachable:** available any phase; no gate consumes fidelity to unlock a priced decision.
- **Executed:** `buildDayPrompt` consumes an already-built observation; `applyObservability` does not recompute fidelity into a decision.
- **Effective:** the improved view changes what the agent sees, but no public tool turns it into a priced sale/timing/input action with a state-derived value effect.
- **Observable/recoverable:** readouts disclose coverage and skill; enabling tool for re-purchase.
- **Settled/durable:** costs persist; NAV includes sensor capital at ≤ cost.
- **Repeatable/economical:** second season re-purchases; economic value **Not verifiable** (F110-01).
- **Finding link:** F110-01.

## Renewal (current source)

Renewed 2026-11-30: F110-01 open — no handler turns purchased fidelity into a priced decision. Current symbols: `record_marketing_plan` (coherence-only), `submit_forecast`, `publishedSensorNoiseMultiplier`, `settleStripTrialsNight`. Historical stage analysis above is retained.
