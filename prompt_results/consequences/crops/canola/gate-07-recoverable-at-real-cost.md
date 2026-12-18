# Gate 7 — Recoverable at real cost (canola)

Verdict: **Partial** (source-derived; not re-probed).

Replant, crust-breaking roll, hive booking, drying/aeration and disposal are reachable and charged. Corrective spray is only partly recoverable because canola has no pest profile to spray against.

## Trace tuple

| Tuple field | Evidence |
|---|---|
| Public tool/action and schema | `plant_field` (`replant:true`), `harvest_field`, `manage_bees`, `manage_storage` (`dry_batch`, `aerate`), `sell_direct`/donation/forced-sale outlet (which disposes a refused lot), `sell_spot`. |
| Registration and availability predicate | `TOOL_REGISTRY` / `availableToolsForState`. |
| Handler | planting/storage/apiary/markets handlers. |
| Engine mutation | Replant: `REPLANT_REQUIRED` quote then a new plant order (`registry-work-order-planting.ts:841-884`); `applyPlantCompletion` replaces the stand and charges seed again. Roll: `advanceCrustLossAccumulator` (`crop-operations.ts:2170-2275`). Drying: `dryGrainLot` (`drying.ts:788`). Disposal: `disposeRefusedLot` (`food-safety.ts:739`). |
| Scheduler/Night caller | scheduler completion; market Night. |
| Persisted state | new `cropStand`, seed ledger debit, lot moisture/grade, removed lot. |
| Observation/alert | `REPLANT_REQUIRED` data (economics), crust alert, wet-holding notice. |
| Recovery action | See table below. |
| Buyer/disposal gate | Gate 8. |
| Ledger/NAV settlement | debits `seed`/`cash` or `inventory`, `storage`/`cash`; one posting per action key. |
| Exact source symbol | See table. |
| Evidence class | source-verified. |

## Recovery actions

| Action | Cost | Bound / residual | Evidence |
|---|---|---|---|
| Replant canola | second seed charge at the catalog rate (5.5 lb/ac), plus fuel/labour | one new stand; the failed stand's persisted history row is not duplicated (`withPlantingHistoryQuality` skips an existing crop-year row, `field-history.ts:664-690`); residual crust/history remains | `registry-work-order-planting.ts:841-884` |
| Roll the field to break crust | machine pass, fuel/wear | yield potential ×1.025 if dry pass, ×0.97 if too wet (`crop-operations.ts:2258-2263`); a dry roll halves the rain/loss accumulator, it does not clear it (`advanceCrustLossAccumulator:317-371`) | `crop-operations.ts:2196-2243` |
| Hire/place hives | hive value, chores, contract fee (25% booking-fee share if undelivered, `apiary-booking-fee.ts`) | pollination factor bounded [0.925, 1.075] for canola (`bees.ts:688-713`) | `bees.ts`; `registry-livestock-bees.ts#manageBees` |
| Corrective spray | product + application | **no canola pest profile**, so no disease target and no spray-window alert (C1) | `pests.ts:339` |
| Dry / aerate | drying fee, fuel, hours; `dryerBatchOnceKey` once keys | moisture falls; storage-loss share resets only when moisture actually removed (`drying.ts:824-830`) | `drying.ts`; `market-system.ts` |
| Dispose refused lot | `LOT_DISPOSAL_COST_CENTS` (or quantity-based) | lot removed, zero payable; reached through a sale/donation/forced-sale outlet, not a standalone tool | `food-safety.ts:712-731`, `:739`; `market-channels.ts#disposeRefusedLotForForcedSale:209-260` |

## Notes

- Replant is only accepted when the stand is `failed` or `replantRecommended` (`registry-work-order-planting.ts:845-855`); a thin but viable stand needs a voluntary terminate first.
- No dispatcher call was executed, so "bounded once-only" is a source claim from once keys and stand replacement, not a proven replay.
