# Stage 5 — Timing

## Stage verdict

Partially functional. Market rhythm opt-in, once-per-year report steps and price movement are implemented with a live Night caller; observation does not expose bid/price-path/forecast variance, and shocks are input-cost-only (source-verified; runtime not re-probed).

## Scope

Verify `manage_markets action=enable`, Night `advanceMarketRhythmNight`, `stepMarketPrices` and `seasonalMarketFactor`: opt-in, once-per-year report steps, report/crop mapping, shocks, competitor effects and alerts before sale.

## Evidence chain

| Gate | Evidence | Label |
|---|---|---|
| Registry entry + phase | `manage_markets` in `src/farmbench/tools/registry/market-rhythm.ts#marketRhythmToolEntries`. | source-verified |
| Provider schema / fallback / aliases | `action=enable`, crop/date keys in fallback schemas. | source-verified |
| Dispatcher validation | `validateToolArgs` → `invokeTool`. | source-verified |
| Handler | `marketRhythmToolEntries` enable invoke. | source-verified |
| Engine mutation | `src/farmbench/engine/market-rhythm.ts#advanceMarketRhythmNight`; `src/farmbench/engine/markets.ts#stepMarketPrices`, `#seasonalMarketFactor`; `src/farmbench/engine/finance-system.ts#createFinanceSystem` Night wiring. | source-verified |
| Scheduler / Night caller | `runNightDomainPasses` invokes the market-rhythm Night pass. | source-verified |
| Persisted state / invariants | `marketRhythm.enabled`, `appliedReports`, market price path. | source-verified |
| Observation | `marketReport` limited to enabled/appliedReports; supply shocks report `salePriceEffect:'none'` at `market-rhythm.ts:214-216`. | source-verified |
| Ledger / NAV / scoring | Market price path feeds spot quote/settled value. | source-verified |

## Positive path

An agent opts into market rhythm; each report day applies one report step, moving the seasonal price path before a timed sale.

## Negative / guard path

Without opt-in no report step applies; duplicate same-day steps are guarded. Competitor/shock context is not exposed as sale-price context (PFM-09).

## Citations

`src/farmbench/tools/registry/market-rhythm.ts#marketRhythmToolEntries`; `src/farmbench/engine/market-rhythm.ts#advanceMarketRhythmNight` (:214-223); `src/farmbench/engine/markets.ts#stepMarketPrices`, `#seasonalMarketFactor`; `src/farmbench/engine/finance-system.ts#createFinanceSystem`.

## Stage findings

- **PFM-07 (Low), PFM-09 (Low):** see findings-and-fixes.md.
