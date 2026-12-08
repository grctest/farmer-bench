# Verification

## What verified

- Price cap is live: `ADVICE_SALE_PRICE_CAP_BPS = 100` and
  `adviceSalePriceMultiplier` clamps drift to `±cap`
  (`src/farmbench/engine/market-advice.ts:68`, `:513-547`).
- Forged and stale refs reject with specific codes before cash movement
  (`:475-498`; `src/farmbench/tools/registry/markets-tool-sell-spot.ts:160-170`).
- Sensor stacking cannot zero noise: product clamps at 0.15
  (`src/farmbench/engine/info-sensors.ts:201`), and the band has its own 0.15
  floor (`src/farmbench/engine/info-network.ts:390`).
- Band derivation uses published parameters, not the noise draw
  (`info-network.ts:455-460`).
- Non-price topics give multiplier 1 (`market-advice.ts:517`).

## What did not verify / limits

- Not runtime-probed: no dispatcher probe authorized, no model provider
  invoked, `bun test`/check chain not run. Arithmetic and wiring are read from
  source only.
- Whether an agent can statistically narrow truth over many paid reads is not
  proven impossible; the band is explicitly not a guaranteed upper bound. No
  exact algebraic recovery was found.

## Queries run

- `grep signalRef|adviceSale|ADVICE_SALE across src/farmbench/tools`
- `grep invokeTool|adviceSaleDecision in runner/dispatcher.ts`
- `grep sensorNoiseMultiplier|fidelity|noise in tools/registry/info-advice.ts`
- direct reads of `market-advice.ts`, `info-network.ts`, `info-sensors.ts`,
  `markets-tool-sell-spot.ts`, `dispatcher.ts`

## Evidence summary

All evidence is source-verified with file:line citations in the stage files.
Counts: Critical 0, High 0, Medium 0, Low 2.

## Fixed setup

Seed 42, current ruleset, opening scenario "standard diversified farm", horizon
365 days. Runtime not re-probed.

## Enhancement pass

Re-verified against current source on 2026-12-08. Runtime was not re-probed (no dispatcher probe, no model provider, no `bun test`/check chain, no lat CLI); the fixed setup above still applies.

- **Re-verified (source-verified):** F-33-1 (`tools/registry/markets-tool-sell-spot.ts:877`; `engine/market-advice.ts:68, 724-727`); F-33-2 (`engine/market-advice.ts:58, 442-468, 481-486, 494-496, 702`); cap clamp (`market-advice.ts:538-546`); sensor floor (`engine/info-sensors.ts:185-201`); band floor and derivation (`engine/info-network.ts:390, 431-460`).
- **New:** none.
- **Could not verify:** statistical narrowing of hidden truth over many paid reads remains unproven-impossible, not proven; no exact algebraic recovery was found in source.
- **Queries used (reads/greps):** `ADVICE_SALE_PRICE_CAP_BPS|MAX_DELIVERED_ADVICE_SIGNALS|adviceSaleDecision|adviceSalePriceMultiplier|lastPriceSignal`; `sensorNoiseMultiplier|MIN_ADVICE_ERROR_BAND_MULTIPLIER|adviceObservation`; direct reads of `market-advice.ts:50-89, 380-559, 687-731`, `info-network.ts:380-469`, `info-sensors.ts:25-214`, `markets-tool-sell-spot.ts:130-209, 650-709, 840-899`.
- **Evidence classes:** source-verified for every material claim; no committed-artifact, runtime-probed or historical evidence added.
- **Counts:** confirmed 2, corrected 0, invalidated 0, new 0.
