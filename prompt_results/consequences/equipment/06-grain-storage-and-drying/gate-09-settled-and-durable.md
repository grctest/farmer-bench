# Gate 9 - Settled and durable

| Trace field | Evidence |
|---|---|
| Public tool/action and schema | `dry_batch`, `aerate`, `prep_bin`, `bait`, `move`, `refuel_dryer`, `bin_entry`, `repair_structure`, `repair_infrastructure_asset`, sale and disposal tools. |
| Registration/availability predicate | Phase `M/A/E`; dispatcher validates args and commits the replacement state atomically. |
| Handler | `storage.ts#dryBatch`/`#aerateStorage`/`#bait`/`#moveStorageLot`; `infrastructure.ts`; `machinery-repair.ts`. |
| Engine mutation | `dryerBatchOnceKey(batchId)` = `dryer-batch:<id>` and `dryerBatchFeeOnceKey` = `...:fee` guard fuel and fee; `dryingBatchId` is derived from lot, year, day, ticks, start/target moisture so a replay mints the same id; `recordFinishedDryingBatch` reuses a finished record; `assertDryingBatchState` rejects duplicates, live batches naming missing lots, out-of-bounds moisture and impossible status; `coStorageIsolationOnceKey` guards isolation per lot/year/day; bait/prep return no-op when already fresh; repair is a no-op at full condition. |
| Scheduler/Night caller | Night posts `storage`/`heating` losses once per pass; explosion liability posts inside the single draw per structure per Night. |
| Persisted state | Ledger journal, `dryingBatches` (bounded 24), lot/structure/asset stamps, `dryer` tank. |
| Observation/alert | Cash and NAV from the journal; batch ids in tool data. |
| Recovery action | Once-keyed. |
| Buyer/disposal gate | Lien guard on structure sale; settlement ticket ids derived from state. |
| Ledger/NAV settlement | `ledger.ts#postLedgerEntry` balanced double entry; `scoring.ts#computeNav` reads the same state; `computeNav`/`forcedLiquidationNav` are the two marks. |
| Exact source symbol | `src/farmbench/engine/drying.ts#dryerBatchOnceKey`; `#assertDryingBatchState`. |
| Evidence class | source-verified |

**Verdict: PASS.** Fuel, fee, bait, prep, isolation and repair post once and survive replay/snapshot restore. Explosions are deliberately repeatable across different Nights (each Night has one bounded draw per structure, with a unique notice id and one liability posting); no double post within a Night or a replay was found.
