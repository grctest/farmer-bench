# Verification - 41 value-added goods farmer

## Method

- Source-only audit. Runtime **not re-probed** (no dispatcher probe, no seeded
  run, no live model provider), per `prompt_results/_rerun/RULES.md`.
- Read `README.md`, `lat.md/marketing-channels.md`, `lat.md/crops.md`,
  `lat.md/compliance-trade.md` (food safety) and the value-added section of
  `lat.md/crop-operations.md`, plus the cited source files.
- Live caller chains traced:
  - `sell_product` (`src/farmbench/tools/registry/markets.ts:915`) ->
    `sellFinishedGoodLot` (`:156`) -> `finishedGoodPriceCentsPerKg`
    (`src/farmbench/engine/value-added-processing.ts:207`) -> `sellSpotLot`
    (`markets.ts:247`).
  - `finishedGoodSaleGate` (`value-added-processing.ts:533`) ->
    `EXPIRED_PRODUCT` -> `sell_product` (`markets.ts:234`) and `sell_direct`
    (`src/farmbench/tools/registry/market-channels.ts:873`).
  - `advanceProcessingNight` (`value-added-processing.ts:1033`) ->
    spoiled stamp + write-down.
  - `dispose_expired_finished_good`
    (`src/farmbench/tools/registry/value-added-processing.ts:299`) ->
    `disposeExpiredFinishedGood` (`value-added-processing.ts:1145`).
- Every finding cites a file/symbol pair and caller chain; probe expectations
  are source-traced because no probe ran.

## Environment

- No Input/output error (EIO) was encountered on any path in this prompt.
- No source, test, catalog, configuration or `lat.md/` file was modified.

## Evidence limits

- Cash/inventory deltas for in-date vs expired sales were not measured at
  runtime; `07-probe.md` records the expected values and the probe to run.
- The blocking-first-lot behavior is inferred from `Array.find` ordering in
  `markets.ts:186-191`, not executed.
