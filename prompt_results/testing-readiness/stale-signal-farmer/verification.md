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
