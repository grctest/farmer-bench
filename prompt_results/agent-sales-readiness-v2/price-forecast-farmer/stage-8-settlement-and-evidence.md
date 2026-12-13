# Stage 8 - Settlement and evidence

Does a fixed-seed 365-day year show the forecast-driven difference landing in
cash, receivables, NAV or buyer standing, or is the forecast cosmetic?

**Verdict: Cosmetic for forecast accuracy; not re-probed.**

## Evidence matrix

| Element | Detail | Evidence |
|---|---|---|
| Sale settlement | cash/receivable from `sellSpotLot`; no forecast input | `src/farmbench/engine/markets.ts:940-1160` |
| Calibration | purely a read: `invoke` returns `state` unchanged | `src/farmbench/tools/registry/info-economy.ts:1337-1373` |
| Value of information | read-only projection with pricing/enabling rows | `src/farmbench/tools/registry/info-value.ts:85-210` |
| Plan evaluation | scores the plan against planted acres, not forecasts | `src/farmbench/engine/marketing-plan.ts:256-329` |
| Persisted outcomes | `resolvedForecastOutcomes` reads resolved fields that no writer sets | `src/farmbench/engine/observe-alerts.ts:3182-3210`, `src/farmbench/engine/state/sensing-state.ts:88-103` |

## Trace

Nothing in the settlement chain consumes a forecast: the cash from a sale is
the same regardless of what was forecast. The only forecast-related economic
effect is indirect - the agent's timing decision. The persisted records that
should capture the outcome (`resolvedYearIndex`, `resolvedDay`, `realizedValue`,
`error`) are never written; the calibration report recomputes them on demand
but does not write them back.

No dispatcher probe was run in this batch (`--seed 1` runtime not re-probed),
so the 365-day cash/NAV delta is not measured here; the absence of any wiring
between forecasts and settlement is the source-verified result.

## What works

- Calibration and value reads are honest projections over real closes.
- The sale that follows a timing decision settles real cash.

## What is broken

- Forecast accuracy has no settlement consequence (PF-1).
- Persistent outcome fields stay empty (PF-2).

## Fix

Resolve forecast records when the close is recorded, and (if the design wants
it) attach a small accuracy-linked advisory fee or order-eligibility benefit so
the loop has an economic edge.

## Evidence class

source-verified (runtime effect not re-probed).
