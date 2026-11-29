# Verification — postharvest lines (re-run against current source)

## Frame
Seed 7 (`standard`, default opening with no line installed, 365-day horizon) is documentation only. No dispatcher probe, `bun test`, check chain or live provider was run; runtime **not re-probed**. Labels: **source-verified**, **committed-artifact**, **runtime-probed** (none), **historical**.

## Files read directly
`src/farmbench/engine/postharvest.ts` (full), `engine/value-added-processing.ts` (price/gates/packaged), `engine/labor-system.ts` (night callers :691-692), `engine/scoring.ts#computeNav:540-542`, `engine/ledger.ts#postLedgerEntry`, `engine/observe-alerts.ts:1455-1497`, `engine/observe-views.ts:2690`, `tools/registry/crop-animal-expansion.ts:60-189`, `tools/registry/market-channels.ts`, `tools/registry/markets.ts`, `catalog/data/markets/markets.json`, plus `lat.md/crop-operations.md` and root README/CHANGELOG.

## Caller searches
- `advanceProcessingNight`/`advancePostharvestNight` → both live at `labor-system.ts:691-692`.
- `buildPostharvestLine` → `build_postharvest_line` tool only; `processHarvestLot` → `process_harvest_lot` tool only.
- `gradedLotPriceCentsPerKg`/`gradedLotSaleGate` → both sale outlets; caller price keys never read.
- `processValueAddedBatch(packaged)` → one four-argument tool caller; `packaged` never true.

## Source-derived arithmetic
Four line capitals 1.2M/900k/700k/500k¢; capacities 4k/6k/5k/8k kg/day; premium 18/12/10/22%; trim 3/1/1/4%. Graded life 7 days is inside the 365-day horizon. Premium capitalization raises lot value with no ledger leg (PH-01).

## Not verified without runtime authorization
Dispatcher normalization/idempotency, fixed-seed 365-day profitability, second-season persistence and invariant survival across a real tick. No claim above is `runtime-probed`.
