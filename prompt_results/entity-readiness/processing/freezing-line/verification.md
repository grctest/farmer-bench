# Verification record: freezing processing line

- Method: source-first static audit. No `bun test`, no full check chain, no live model provider, no dispatcher probe (none authorized).
- Evidence frame: seed 1, `standard` ruleset, default opening scenario, 365-day horizon (recorded, not executed).
- Labels: **source-verified** for current statements; **historical** only for prior-audit caveats.

## Source files inspected

- `src/farmbench/engine/value-added-processing.ts` (`PROCESSING_LINES.freezing` `:106-128`; `MAX_PROCESSING_LINES` `:288`; `SHELF_LIFE_SPOILAGE_SHARE` `:294`; `finishedGoodSaleGate` `:625`; `buildProcessingLine` `:739`; `processValueAddedBatch` `:887-1190`; `advanceProcessingNight` `:1196`)
- `src/farmbench/engine/postharvest.ts` (`POSTHARVEST_LINES` `:46`; `processHarvestLot` `:500`)

## Limits

- No 365-day run proves repeatability or economics.
