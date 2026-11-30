# Stage 7 — Profit (price-forecast marketer farmer)

Stage verdict: **Not verifiable** (source-only). Evidence: **source-verified** mechanics; **committed-artifact** baseline.

## Scope
Reconcile information spend, forecast/plan records, actual sale price, freight/queue/dockage, receivables, cash and NAV across accurate, inaccurate and no-information controls; separate timing support from persona economics.

## Evidence matrix

| Gate | Evidence in current source | Class |
|---|---|---|
| Exposed | `get_nav_breakdown`, `get_forecast_calibration`, `get_marketing_plan`, market reads registered. | source-verified |
| Reachable | State derived from information purchases, forecasts and sales. | source-verified |
| Executed | Information costs and sales post once via `postLedgerEntry:141`. | source-verified |
| Effective | Sale realization is rule-derived (`settledLotPriceCents:205`); calibration does not reach settlement (PFM-02). | source-verified |
| Observable/recoverable | Status/observation reads disclose NAV and forecast state. | source-verified |
| Settled/durable | `assertStateInvariants:115`. | source-verified |
| Repeatable/economical | **Not established**: no fixed-seed accurate-vs-inaccurate persona run; committed lens writes the price field and new proxy lane sets lot value directly (PFM-08). | committed-artifact + source-verified |

## Complete trace
- **Tool/action/schema:** `get_nav_breakdown`, `get_forecast_calibration`, `get_marketing_plan`, `get_market_prices`.
- **Registration/availability:** observability/info/market registry; `TOOL_REGISTRY:579`.
- **Handler:** read handlers; sale handlers in stage 6.
- **Engine mutation:** info purchases, forecast records, sales.
- **Scheduler/Night caller:** Night rhythm/settlement; scoring at `scoreFarmRun:968`.
- **Persisted state/invariants:** `assertStateInvariants:115`.
- **Observation/alert:** `observe.ts:2702`.
- **Ledger/NAV:** `postLedgerEntry:141`; `scoreFarmRun:968`.
- **Exact symbols:** `src/farmbench/engine/marketing-plan.ts:228,402`; `src/farmbench/engine/scoring.ts:968`; `src/farmbench/runner/lifecycle-drivers-environmental.ts:1072,1592`; `src/farmbench/validity/persona-lanes.ts:41,85,118`; `docs/reference/scripted-year-baseline.json:962` (committed-artifact).

## Positive path (proposed, not executed)
Fixed-seed accurate-forecast arm: assert higher terminal NAV than the inaccurate arm with `proxy:false`.

## Negative / guard path (proposed, not executed)
Both arms settle identically because calibration is advisory-only (current behavior, PFM-02/PFM-08).

## Findings raised in this stage
PFM-08 (High), PFM-02 (shared). Timing support is source-verified; persona profitability is not claimed.

## Evidence caveat
Source-only at HEAD `b170effb`; runtime **not re-probed**. Persona params as in README.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. Not verifiable — PFM-08, PFM-02 remain open in current source. Current relevant symbols: `src/farmbench/engine/info-sensors.ts#publishedSensorNoiseMultiplier`, `src/farmbench/engine/info-sensors.ts#duplicateActiveSensor`, `src/farmbench/engine/info-subscriptions.ts#pruneExpiredSubscriptions`, `src/farmbench/engine/market-system.ts#depositFuturesMargin`. Historical stage analysis above is retained; no runtime probe was run.
