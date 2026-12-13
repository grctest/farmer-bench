# Stage 5 - Operation and capacity

Verdict: **Fully functional** (source-verified).

## Claim under test

The 1,000 bu bin fills, holds and draws integer bushels without minting or dropping grain. `storageCapacityAvailable` gates fill, `advanceWetHoldingClocks` starts a countdown for wet grain, `grainQualityDecayBu` and night shrink remove the right bushels, and a spread over two points triggers mixing spoilage. Fill/draw bind real hours, are idempotent, queue with an actionable path, and an overfill leaves state unchanged.

## Trace

| Element | Evidence | Class |
|---|---|---|
| Fill gate | `storageCapacityAvailable` 775-780; `store_grain` (storage.ts 2402+) refuses `UNSAFE_STORAGE` with shortfall and `storageCapacityWorkOrderBlock`; transfer path re-checks destination capacity | source-verified |
| No overfill mutation | Refusal branches return the unchanged `state`; `transferGrainLot` is called only after the capacity check | source-verified |
| Wet holding | `advanceWetHoldingClocks` 809+ called every phase from `market-system.ts` 531; emits `WET_HOLDING_LIMIT` 540-557 | source-verified |
| Night shrink | `market-system.ts` 600-760: per-lot prep/failure multiplier, moisture spread, heating loss, `grainNightShrinkLoss` (drying.ts 647-700 -> `grainQualityDecayBu` storage-logistics.ts 1004-1030) | source-verified |
| Mixing | `binMixingSpoilageShare` 1239-1252 read through `binMixingSpreadPct` at market-system.ts 646 | source-verified |
| Draw | `move` action -> `moveStorageLot` (storage.ts); sale/haul paths read the stored lot; partial unload splits rather than duplicates | source-verified |
| Idempotency | Same-lot same-structure store completes quality without a second move (storage.ts 2530-2565); work orders are order-keyed | source-verified |
| Labour | Bin prep charges 2 owner hours; bin entry requires an observer/harness path; work orders bind operators through the scheduler | source-verified |

## Notes

- Oilseed lots booked in pounds are converted on the catalog test-weight basis before capacity is charged.
- Integer bushels: lots are whole numbers for grain; `grainQualityDecayBu` rounds and guards the safe-integer range.
- The root-crop path is deliberately skipped here to avoid a second shrink debit (market-system.ts 610-620); root storability is handled by `advanceStoredCropQuality` in the agronomy Night pass.
