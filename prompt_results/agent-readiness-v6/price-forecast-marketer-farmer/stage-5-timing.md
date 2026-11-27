# Stage 5 — Timing (price-forecast marketer farmer)

**Stage verdict: Partially functional.** Market rhythm is opt-in, applied once per report per year by a live Night caller, and observed. Supply shocks still report `salePriceEffect:'none'`.

**Recorded context (not probed):** seed example `1`, ruleset `standard`, horizon 365 days.

## Evidence matrix

| Public tool/action | Exact schema / aliases | Registration & availability | Handler → engine mutation | Night / settlement | Observation / recovery | Evidence class & source |
|---|---|---|---|---|---|---|
| `manage_markets action=enable` | `action`/`verb` | `marketRhythmToolEntries` :20, order 114 | `enableMarketRhythm` writes `extendedSystems.marketRhythm` | required for Night steps and alerts | `calendar` lists reports/alerts | source-verified |
| `advanceMarketRhythmNight` | engine helper | caller `src/farmbench/engine/finance-system.ts:148` inside `createFinanceSystem` (:89) | filters `MARKET_REPORTS` for `report.day === clock.day` and unapplied `id@year`; applies `reportStepBps` per crop to `market.pricesCents`; appends applied markers and `MARKET_REPORT` notices | Night-only, once per report per year | `marketRhythmAlerts` gives 7-day warning; `buildObservation` view | source-verified |
| `stepMarketPrices`, `seasonalMarketFactor` | engine helpers | `src/farmbench/engine/markets.ts:460,433` | daily market path; `seasonalMarketFactor` shapes the base path | consumed by quote/settlement | market reads | source-verified |
| `supplyShockReadContext` | engine helper | `src/farmbench/engine/market-rhythm.ts:195` | computes `priceMultiplier` but returns `salePriceEffect:'none'` | input-cost context only | read via info tools | source-verified |

## Complete trace

Opt-in is the gate: `advanceMarketRhythmNight` returns unchanged state when `extendedSystems.marketRhythm === undefined` (`:85`), and `marketRhythmAlerts` is silent until the domain is enabled (`:177-185`). The Night caller is concrete at `finance-system.ts:148`, so this is a real loop, not an unwired helper. Report markers are `id@yearIndex`, which prevents a second application in the same year; `MARKET_REPORT` notices are unique per report and year. The seed controls `reportStepBps`, so report moves are deterministic and replayable.

PFM-09 detail: `supplyShockReadContext` accepts `category`/`productId` and computes both `rationingPct` and `priceMultiplier`, yet hard-codes `context:'input-cost'` and `salePriceEffect:'none'` in its return type (`:199-200`). A seller therefore cannot use a shock as a sale-price expectation through this read. This is a localized economic-scope gap, not a crash.

## Findings raised in this stage

- **PFM-09 (Low):** computed supply-shock price multiplier is not exposed to sale-price expectations.
