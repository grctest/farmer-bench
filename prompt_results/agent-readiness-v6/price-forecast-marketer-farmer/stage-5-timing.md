# Stage 5 — Timing (price-forecast marketer farmer)

Stage verdict: **Partially functional.** Evidence: **source-verified**.

## Scope
`manage_markets action=enable`, Night `advanceMarketRhythmNight`, `stepMarketPrices`, `seasonalMarketFactor`: opt-in, once-per-year report steps, report/crop mapping, shocks, competitor effects, alerts before sale.

## Evidence matrix

| Gate | Evidence in current source | Class |
|---|---|---|
| Exposed | `manage_markets action=enable` at `market-rhythm.ts:24`; Night system registered. | source-verified |
| Reachable | Opt-in state required for report steps. | source-verified |
| Executed | `advanceMarketRhythmNight:83` calls `stepMarketPrices:460` using `seasonalMarketFactor:433`. | source-verified |
| Effective | `createCompetitorSystem:159` and `supplyShockPriceMultiplier:109` affect market state; shock readout reports `salePriceEffect:'none'` (PFM-09). | source-verified |
| Observable/recoverable | `buildObservation:2702` projects market-report state and enabling tools. | source-verified |
| Settled/durable | Report application once per year; `assertStateInvariants:115`. | source-verified |
| Repeatable/economical | Repeated Night steps bounded by opt-in/year markers; no runtime probe. | source-verified (not runtime-probed) |

## Complete trace
- **Tool/action/schema:** `manage_markets(action=enable, crop?)`; Night rhythm system.
- **Registration/availability:** `registry/market-rhythm.ts:20,24`; `TOOL_REGISTRY:579`.
- **Handler:** rhythm opt-in handler.
- **Engine mutation:** `market-rhythm.ts#advanceMarketRhythmNight:83`; `markets.ts#stepMarketPrices:460`, `#seasonalMarketFactor:433`; `competitor-arena.ts#createCompetitorSystem:159`; `supply-shocks.ts#supplyShockPriceMultiplier:109`.
- **Scheduler/Night caller:** Night rhythm is the live step writer.
- **Persisted state/invariants:** price profiles/report markers; `assertStateInvariants:115`.
- **Observation/alert:** `observe.ts:2702`; PFM-07 forecast projections fixed.
- **Ledger/NAV:** no direct posting.
- **Exact symbols:** `src/farmbench/engine/market-rhythm.ts:83,195`; `src/farmbench/engine/markets.ts:433,460`; `src/farmbench/engine/supply-shocks.ts:109`; `src/farmbench/engine/competitor-arena.ts:159`.

## Positive path
Enable rhythm and pass a report day; assert one price step and an alert before sale.

## Negative / guard path
Read a supply shock; assert readout still reports no sale-price effect (PFM-09) despite a computed `priceMultiplier`.

## Findings raised in this stage
PFM-09 (Low).

## Evidence caveat
Source-only at HEAD `b170effb`; runtime **not re-probed**. Persona params as in README.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. Partially functional — PFM-09 remains open in current source. Current relevant symbols: `src/farmbench/engine/info-sensors.ts#publishedSensorNoiseMultiplier`, `src/farmbench/engine/info-sensors.ts#duplicateActiveSensor`, `src/farmbench/engine/info-subscriptions.ts#pruneExpiredSubscriptions`, `src/farmbench/engine/market-system.ts#depositFuturesMargin`. Historical stage analysis above is retained; no runtime probe was run.
