# Verification record: flower grading line

- Method: source-first static audit. No `bun test`, no full check chain, no live model provider, no dispatcher probe (none authorized).
- Evidence frame: seed 1, `standard` ruleset, default opening scenario, 365-day horizon (recorded, not executed).
- Labels: **source-verified** for current statements; **historical** only for prior-audit caveats.

## Source files inspected

- `src/farmbench/engine/postharvest.ts` (`POSTHARVEST_LINES` `:46-105`, `flower_grading` `:91-105`; `isPostharvestLineId` `:342`; `buildPostharvestLine` `:367`; `processHarvestLot` `:500-732`; `advancePostharvestNight` `:739-794`)
- `src/farmbench/engine/value-added-processing.ts` (`PROCESSING_LINES` `:56-205`; `bouquet` `:157-169`; `buildProcessingLine` `:739`; `processValueAddedBatch` `:887-1190`)
- `src/farmbench/engine/flower-quality.ts`, `src/farmbench/engine/flower-contract.ts`, `src/farmbench/engine/grade-discounts.ts` (by symbol from `lat.md/flowers.md`)
- `lat.md/flowers.md`, `lat.md/crop-operations.md`, `lat.md/marketing-channels.md`

## Limits

- No 365-day run proves repeatability or economics.
- The chain bench → cooler → florist sale was traced by symbol, not exercised.
