# Stage 03 — Batch processing and lot minting

## Stage verdict

**Pass.** `processHarvestLot` consumes a real persisted raw lot, enforces the line's daily capacity and condition, charges labour and energy from state, applies `trimLossPct`, mints a collision-checked `-GRADED` lot in the lot's native unit, and records the processing mass. No caller argument can set quantity, grade or price.

## Evidence matrix

| Gate | Check | Evidence | Class |
|---|---|---|---|
| Exposed | Tool registration and schema | `process_harvest_lot` at `src/farmbench/tools/registry/crop-animal-expansion.ts:109`; provider schema contains `lot_id`/`lotId` and `lineId`; no `quantity`, `grade` or `price` key | source-verified |
| Reachable | Raw lot + installed line + cash | `postharvest.ts:508-533` resolves the installed line, `567-571` the lot, `625-629` cash; a missing line/lot returns `UNKNOWN_ID`, empty/capacity-zero returns `INVALID_QUANTITY` or `CAPACITY_EXCEEDED` | source-verified |
| Executed | Real lot is consumed and a graded lot minted | Consume amount is `min(lotKg, remaining)` (`postharvest.ts:607-611`); kept mass is `consumedKg * (1 - trimLossPct)` (`postharvest.ts:631`); new graded lot appended (`postharvest.ts:665-687`) | source-verified |
| Executed | Unique `<lot>-GRADED` id | Base id `${lot.id}-GRADED` (`postharvest.ts:650`); collision loop appends `-<lineId>-<year>-<day>-<suffix>` until unique (`postharvest.ts:651-658`) | source-verified |
| Effective | Lot-unit quantities preserved | `lotQuantityKg` (`postharvest.ts:230-264`) and `kgToLotUnit` (`postharvest.ts:266-304`): `kg`/`lb`/`cwt`/short ton/tonne stay mass; `bu` and `bunch` floor to whole units. Kept units are recomputed and range-checked (`postharvest.ts:632-637`) | source-verified |
| Effective | Line capacity and condition bound the batch | `conditionFactor = conditionPct/100`; `remaining = capacityKgPerDay * conditionFactor - processedKgToday[lineId]` (`postharvest.ts:596-606`); `processedKg` is pruned through `pruneProcessedDays` (`postharvest.ts:306-337, 730-750`) | source-verified |
| Effective | Costs charged from persisted rates | labour = `labourMinutesPerKg * consumedKg * POSTHARVEST_LABOUR_CENTS_PER_MINUTE` (30 c/min); energy = `energyCentsPerKg * consumedKg` (`postharvest.ts:619-627`); cash sufficiency checked at `postharvest.ts:624-627` | source-verified |
| Effective | Premium/value stamped from state | `valuePerKg = lot.valueCents / lotKg`; `processedValue = valuePerKg * keptKg * (1 + valuePremiumPct/100)`; `premiumCents` is the difference (`postharvest.ts:639-647`); ledger debits `inventory` and credits `other_income` for the premium (`postharvest.ts:692-719`) | source-verified |
| Effective | Caller cannot set quantity/grade/price | Handler passes only `(state, lotId, lineId, clock)` (`crop-animal-expansion.ts:113-117`); schema admits no quantity/grade/price; any extra key in the domain-wide validation schema is unread by the handler | source-verified |
| Effective | Re-run of the same lot is refused | `ALREADY_GRADED` when any graded stamp or `processedFromLotId` exists (`postharvest.ts:549-561`); a crop-share-reserved lot is refused with `PRECONDITION_FAILED` and `enablingTool: settle_crop_share` (`postharvest.ts:562-576`) | source-verified |
| Invariants | Graded lots and stamps valid | `assertHistoryAndGradedLots` (`state/invariants-extra.ts:2619-2710`) rejects duplicate graded ids, invalid dates, non-positive shelf life; `assertStateInvariants` runs after every dispatch (`runner/dispatcher.ts:1660`) | source-verified |
| Observable | Minted lot and costs returned | `process_harvest_lot` returns `costCents`, `premiumCents` (engine `revenueCents`), `lotId` (`crop-animal-expansion.ts:119-130`); `get_postharvest_status`/observation list the new graded lot | source-verified |
| Settled / durable | Ledger post and inventory replacement | `postLedgerEntry` with `labor`/`utilities` debits and `cash` credit, plus optional `inventory`/`other_income` premium (`postharvest.ts:690-719`); inventory replaces raw with graded (`postharvest.ts:680-688`) | source-verified |

## End-to-end trace

| Trace point | Exact source |
|---|---|
| Public tool | `process_harvest_lot` (`crop-animal-expansion.ts:109`) |
| Schema | `lot_id`/`lotId`, `lineId`; action only. Mutation tools are not required to carry `lineId`, so an empty call reaches the handler and returns `UNKNOWN_ID` rather than a boundary `VALIDATION_ERROR` (F-09). |
| Registration / availability | `field_work`, phase `M/A/E`, no prerequisite; single registry entry, provider-visible. |
| Handler | `crop-animal-expansion.ts:113-135` |
| Engine mutation | `processHarvestLot` (`postharvest.ts:508-757`) |
| Scheduler / Night | Synchronous; no work order. `advancePostharvestNight` later ages the minted stamps (`labor-system.ts:567`). |
| Persisted state | `state.inventory` gains `GradedLotState` (id, productId, unit, quantity, valueCents, grade, preProcessingGrade, gradedAtYearIndex/Day, gradedShelfLifeDays, gradedSpoiled, sourceLotId); raw lot shrinks or is removed; `postharvest.processedKg` updated. |
| Invariants | `state/invariants-extra.ts:168-191` and `2619-2710`; duplicate id guard at `postharvest.ts:651-658`. |
| Observation / alert | `get_postharvest_status.gradedLots` (`crop-animal-expansion.ts:150-179`); `buildObservation.postharvest.gradedLots` (`observe-views.ts:8648-8680`); shelf-life alert (`observe-alerts.ts:2820-2845`). |
| Ledger / NAV | `labor` + `utilities` debit and `cash` credit for cost; `inventory` debit / `other_income` credit for the packhouse premium (`postharvest.ts:690-719`). |
| Exact symbol | `processHarvestLot` (`postharvest.ts:508`), `lotQuantityKg` (`:230`), `kgToLotUnit` (`:266`), `pruneProcessedDays` (`:306`). |

## Notes

- A partial pass leaves the raw lot alive with a prorated value (`postharvest.ts:680-690`); a second pass mints a suffixed graded id (`postharvest.ts:651-658`), so partial processing does not reset shelf life or double-grade the same physical produce.
- `gradedLotExpired` is the shared expiry authority for the sale gate, the Night write-down and `disposeExpiredGradedLot` (`value-added-processing.ts:451-465`), so the stamps written here are consumed consistently.

