# Verification record: postharvest lines

- Method: source-first static audit. No `bun test`, no full check chain, no live model provider, no dispatcher probe (none authorized).
- Evidence frame: seed 1, `standard` ruleset, default opening scenario, 365-day horizon (recorded, not executed).
- Labels: **source-verified** for current statements; **historical** only for prior-audit caveats.

## Source files inspected

- `src/farmbench/engine/postharvest.ts` (`POSTHARVEST_LINES` `:46-105`; `MAX_POSTHARVEST_LINES` `:177`; `POSTHARVEST_PROCESSING_WINDOW_DAYS` `:184`; `POSTHARVEST_GRADED_SHELF_LIFE_DAYS` `:199`; `isPostharvestLineId` `:342`; `buildPostharvestLine` `:367`; `decommissionPostharvestLine` `:464`; `processHarvestLot` `:500-732`; `advancePostharvestNight` `:739-794`; `disposeExpiredGradedLot` `:798`)
- `src/farmbench/engine/value-added-processing.ts` (`gradedLotPriceCentsPerKg` `:462`; `gradedLotSaleGate` `:481`; `finishedGoodPriceCentsPerKg` `:206`; `finishedGoodSaleGate` `:625`)

## Limits

- No 365-day run proves repeatability or economics.
- Sale outlets were not dispatched.
