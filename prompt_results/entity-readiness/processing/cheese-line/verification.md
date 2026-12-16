# Verification record: cheese processing line

## What was checked and how

- Method: source-first static audit. No `bun test`, no full check chain, no live model provider, no dispatcher probe (none authorized).
- Evidence frame: seed 1, `standard` ruleset, default opening scenario, 365-day horizon (recorded, not executed).
- Labels: **source-verified** for current statements; **historical** only for prior-audit caveats. No **runtime-probed** or **committed-artifact** claim.

## Source files inspected

- `src/farmbench/engine/value-added-processing.ts` (`PROCESSING_LINES` `:56`; `MAX_PROCESSING_LINES` `:288`; `SHELF_LIFE_SPOILAGE_SHARE` `:294`; `finishedGoodSaleGate` `:625`; `buildProcessingLine` `:739`; `processValueAddedBatch` `:887-1190`; `advanceProcessingNight` `:1196`)
- `src/farmbench/engine/postharvest.ts` (`POSTHARVEST_LINES` `:46`; `POSTHARVEST_PROCESSING_WINDOW_DAYS` `:184`; `processHarvestLot` `:500`)
- `lat.md/crop-operations.md` (value-added and postharvest sections), `lat.md/finance-night.md`, `lat.md/invariants.md`

## Limits

- No 365-day run proves repeatability or economics.
- Sale outlets were verified from the design contract and symbol names, not dispatched.
