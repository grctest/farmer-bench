# Stage 3 — Capacity

The agent expects a daily volume cap that rejects over-capacity attempts. **Real and enforced.** `directCapacityRemaining` is called on the live `sell_direct` path both as the pre-sale gate and in the result, with the cap and sold-today state read from the catalog and per-channel/day state. The remaining caveat is calibration: the provisional caps (600 / 2500 units) are high, and no committed fixed-seed artifact demonstrates a day where the cap actually binds.

## What works

- `directCapacityRemaining(dailyCapacityUnits, soldToday)` (`src/farmbench/engine/direct-channels.ts:46-57`) validates inputs and returns `max(0, capacity − soldToday)`. It is called by `sell_direct` at `src/farmbench/tools/registry/market-channels.ts:352` (gate), `:361` (rejection detail), `:491` and `:632` (remaining-capacity result). [[lat.md/marketing-channels#Direct channels]]
- The cap is enforced before any state change: if `directCapacityRemaining(capacity, soldToday) < quantity − 1e-9`, the tool returns `CAPACITY_EXCEEDED` with `remaining` (`:350-364`). `CAPACITY_EXCEEDED` is a domain rejection code (`src/farmbench/tools/tool-codes.ts:422-428`), so the dispatcher surfaces it as `rejected`, not a silent no-op. [[lat.md/tool-domains#Result codes]]
- Daily scoping is genuine: `sameDay` compares `directSalesDay`/`directSalesYearIndex` to the current clock (`:343-346`), `directSales[key]` is keyed `channelId:crop` (`:347-348`), and successful sales write the consumed quantity plus the day/year stamps back (`:599-604`). Capacity therefore resets each day and accumulates per channel and crop within a day.
- Catalog caps exist and load: `direct_csa` 600/day (`markets.json:69`) and `food_hub` 2500/day (`:94`), validated by `MarketChannelSchema` (`src/farmbench/catalog/schemas.ts:332`). [[lat.md/catalog-domains#Schema and validation]]

## What is broken or missing for an AI agent

- **No evidence the cap ever binds in a real year.** The values are tagged `provenance: source: estimate, confidence: low` (`markets.json:71-74,97-100`), and the committed reference year settles one harvested lot via `sell_spot` (`src/farmbench/runner/scripted.ts:604`), not `sell_direct` — so "sells up to daily capacity" is code-verified but artifact-unproven.
- Remaining capacity is not observable before the sale: `get_market_standing` returns `directSales` sold-today quantities (`:199-200`) but neither the cap nor `remainingCapacity`; the agent would have to read the catalog and call `directCapacityRemaining` itself (see [stage 1](stage-1-orientation.md)).
- The cap applies to the requested `quantity` (`:352`), not to `paidQuantity`; for graded lots where `sellSpotLot` could shrink delivered quantity, capacity bookkeeping may be slightly conservative. No code path exercises a shrink on `sell_direct` (shrink arg is passed as 0 at `:556-557`).
- Probe note: the seeded probe could not run, so no observed `CAPACITY_EXCEEDED` event is available.

## How to fix

- Add a seeded direct-channel driver (or a `get_market_channels` read) that publishes a day on which `sell_direct` with `quantity > remaining` returns `CAPACITY_EXCEEDED`, proving the cap binds in practice.
- Surface `remainingCapacity` and the cap in `get_market_standing` and in a pre-sale dry-run result.
- Calibrate `daily_capacity_units` against a realistic per-farm harvest so the cap is an actual constraint rather than a formality, and record the calibration in [[lat.md/validity#Calibration and performance]].

## Evidence

Source-verified: `direct-channels.ts:46-57`; `market-channels.ts:343-364,491,599-604,632`; `tool-codes.ts:422-428`; `markets.json:54-75,76-101`; `catalog/schemas.ts:332`; `scripted.ts:604`. Runtime probe unavailable, see folder README.
