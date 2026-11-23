# Stage 5 — Moisture gates

A moisture-failing delivery must be rejected or repriced. Both the contract-specific ceiling and the elevator severe-moisture gate are live in `settleDueForwardContracts`: wet lots are skipped, dried/shrunk lots are repriced, and skipped bushels become shortfall. The mechanics are real but the agent gets no per-lot rejection receipt.

## What works

- `SignForwardContractInput.maxMoisturePct` is validated as `0..100` at signing (`src/farmbench/engine/marketing-contracts.ts:230-242`) and the registry tool forwards `maxMoisturePct`/`maxMoisture`/`max_moisture_pct` to it (`src/farmbench/tools/registry/markets.ts:882-885,902-904`); the value is persisted on the contract (`:397-399`).
- At settlement, an elevator-eligible lot (`unit === 'bu'` and handling class `grain`/`oilseed`, `:713-716`) whose `moisturePct > severeGate` is skipped (`:720-727`), and **any** lot with `moisturePct > contract.maxMoisturePct` is skipped regardless of elevator eligibility (`:731-737`). Skipped lots count toward `shortfallQuantity` (`:812-817`), so a wet delivery is not silently treated as full delivery. [[lat.md/marketing-channels#Elevator and freight]]
- Lots between the dry and severe gates are genuinely repriced: `elevatorScaleShrink` computes shrink (`:738-768`) and `elevatorDryingFeeCents` charges drying (`:769-783`), both passed into `sellSpotLot` (`:788-799`). The resulting `scaleShrinkQuantity`/`dryingFeeCents` are stored on the settled contract (`:926-941`).

## What is broken or missing for an AI agent

- **No rejection receipt.** A skipped wet lot produces only a shortfall; there is no `MOISTURE_REJECTED` notice naming the lot, its moisture and the ceiling, and no per-lot data in the settlement result. The agent cannot tell whether shortfall came from missing grain or from moisture failure.
- **The gate is silent when moisture is absent.** Both gates require `typeof moisturePct === 'number'` (`:722,732`); a lot without `moisturePct` sails through even with a contract ceiling. [[lat.md/catalog-domains#Operations catalogs]] grain-handling data supplies the elevator gates, but the agent cannot verify which lots carry moisture.
- **Shrink is misclassified as shortfall (see F-04).** `deliveredQuantity` accumulates `sale.paidQuantity` (`:801`) while `grossDeliveredQuantity` accumulates the physical `quantity` (`:802`), yet `remaining` and `shortfallQuantity` are computed from the shrink-adjusted `deliveredQuantity` (`:805,812-817`). A fully delivered but above-dry-gate lot therefore books a shortfall, a buyback penalty and a buyer blacklist (`:861-916`) even though the grain was received.

## How to fix

- Emit a `CONTRACT_MOISTURE_REJECTED` notice and a per-lot `rejections[]` entry (lot id, moisture, ceiling, gate source) from the settlement loop, and add the same to `Observation`.
- Treat a lot with no `moisturePct` as suspect when the contract declares `maxMoisturePct` (conservatively skip or require a test), and expose lot moisture through `get_market_offers`/inventory reads.
- Compute shortfall from `grossDeliveredQuantity` and keep `paidQuantity` only for revenue/shrink accounting, so elevator shrink cannot trigger a default; add a regression test for a 15.5%-moisture corn lot under a 15% contract ceiling.

## Evidence

Source-verified: `marketing-contracts.ts:230-242,397-399,713-799,801-805,812-817,861-916,926-941`; `registry/markets.ts:882-885,902-904`; `catalog/grain-handling.ts` elevator gate feeds via the `grainHandling` argument used at `:708-719`. [[lat.md/marketing-channels#Elevator and freight]]. Probe was `noop_loop` and delivered no lot; see folder README.
