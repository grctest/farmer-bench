# Stage 11 — Storage: ideal conditions, rot by condition, spoilage-to-price

**Verdict: Partially functional.** Bin prep (fresh 180 days, 0.6/0.45/1.0), wet-holding clocks, night shrink, bin-mixing share, silo heating and mycotoxin price effects run at Night and reach sale through graded lot value. Stored-grade aging skips `malting`/`feed` and barley lots lack the storability seam (B-13). No runtime probe.

## Evidence matrix

| Claim | Evidence | Class | Gate |
|---|---|---|---|
| 12–13% safe storage, 48 lb/bu, wet holding 72–120 h | grain-handling barley profile | source-verified | Exposed |
| `BIN_PREP_FRESH_DAYS=180`, multipliers 0.6/0.45/1.0 | `storage-logistics.ts:148-209` | source-verified | Effective |
| `advanceWetHoldingClocks` | `storage-logistics.ts:263`; live `market-system.ts:233` | source-verified | Executed |
| `grainNightShrinkLoss`/`binSpoilageLossBu` | `drying.ts:236,295`; `market-system.ts:326-354` | source-verified | Executed |
| `siloHeatingRisk` >20% & warm | `storage-logistics.ts:441,463-520`; `market-system.ts:336-349` | source-verified | Observable |
| `binMixingSpoilageShare` >2 points | `storage-logistics.ts:595`; `drying.ts:240-245`, `market-system.ts:309-314` | source-verified | Effective |
| `mycotoxinRiskIndex`/DON → sample/price | `drying.ts:565`; sale `markets-tool-sell-spot.ts:381-393`, `logistics.ts:1163-1185` | source-verified | Effective (B-02 for DON field) |
| `safeStorageMoisture`, `estimateDrying`, `planDryerBatch`, `aerationEquilibriumMoisturePct` | `drying.ts:68,79,470,515`; storage tool `registry/storage.ts:416,888,945,1290` | source-verified | Executed/Observable |
| `advanceStoredCropQuality`, `grainGradeAfterStorageDays` | `crop-quality.ts:465,900`; night `agronomy.ts:1365` | source-verified | Partial (B-13) |
| `storageCapacityAvailable` | `storage-logistics.ts:229`; storage tool `:711-717,1128-1156` | source-verified | Reachable |
| Bin entry dust/fire (consequence-bearing) | `bin-entry.ts#performBinEntry:62`, `#recordBinEntry:173` | source-verified | Executed |

## Full trace

- **Public tool/action + exact schema.** `manage_storage` (`tools/registry/storage.ts:1018`, actions include `dry_batch`, `prep_bin`, `store`, `transfer`, `aerate`) accepts `lotId`, `destination`, `targetMoisturePct`, `structureId`; `enter_bin` handler via `bin-entry.ts#performBinEntry` (oxygen/crusted/harness/standby observer args); `get_storage_status`, `get_drying_status`, `get_inventory`, `get_bin_safety_status` (`binSafetyStatus`).
- **Registration/availability predicate.** `storage` domain, phase windows; capacity checked with `storageCapacityAvailable` before intake; `binEntryAllowed` gates confined-space entry (`drying.ts`), denial is non-destructive (`ENTRY_DENIED` + reasons).
- **Handler.** `performBinEntry` records a dated entry and applies a lot-value/quantity loss plus grade `smoke_damaged` above the dust/fire threshold (`bin-entry.ts:172-260`); `dryGrainLot` conserves dry matter and charges drying (`drying.ts:334+`); `manage_storage` handlers call `estimateDrying`/`planDryerBatch`/`safeStorageMoisture`.
- **Engine mutation.** Lot `quantity`, `valueCents`, `moisturePct`, `testWeight`, `grade`, `wetHoldingHours`, `wetHoldingLimitHours`, `storageStructureId`, `storageQuality` change; `extendedSystems.binEntries` appended and bounded (`MAX_BIN_ENTRIES = 40`); notices for `WET_HOLDING_LIMIT`/`SILO_HEATING`/`BIN_DUST_FIRE_LOSS`.
- **Scheduler/Night caller.** `createMarketSystem` night pass advances wet clocks and shrink (`market-system.ts:233,254-354`); `createAgronomySystem` night pass calls `advanceStoredCropQuality` (`agronomy.ts:1363-1366`); `runTick` invariant gate.
- **Persisted state + invariants.** `InventoryLotState`/`StructureState` seams (`storage-state.ts`), bin-entry invariant (`assertBinEntryState`, `bin-entry.ts:264-293`), safe-integer lot quantities, `assertStateInvariants` inventory bounds.
- **Observation/alert.** `binSafetyStatus` publishes advisory/loss risk, moisture, wet hours and `enablingTool: bin_entry`; `get_field_status`/`get_inventory` show grade/moisture; `WET_HOLDING_LIMIT` notice names `manage_storage`/`dry_batch`.
- **Ledger/NAV settlement.** Night shrink posts a `losses`/inventory-style value reduction in the lot math (`market-system.ts:351-354`); dust/fire loss posts a balanced ledger entry (`bin-entry.ts:223-231`); lot value/grade flows to `settledLotPriceCents` at sale and to NAV inventory bucket.
- **Exact source symbols.** `storage-logistics.ts#BIN_PREP_FRESH_DAYS:148`, `#BIN_PREP_MULTIPLIER_PREPPED:150`, `#BIN_PREP_MULTIPLIER_BAITED:152`, `#advanceWetHoldingClocks:263`, `#siloHeatingRisk:441`, `#binMixingSpoilageShare:595`, `#storageCapacityAvailable:229`; `drying.ts#grainNightShrinkLoss:236`, `#mycotoxinRiskIndex:565`, `#safeStorageMoisture:68`, `#estimateDrying:79`, `#planDryerBatch:470`, `#aerationEquilibriumMoisturePct:515`; `crop-quality.ts#advanceStoredCropQuality:465`, `#grainGradeAfterStorageDays:900`; `bin-entry.ts#performBinEntry:62`.
- **Evidence class.** `source-verified`. `runtime-probed`: none.

## Gap carried forward

B-13 (malting/feed stored-grade regrade and missing storability seam). Fix and scenarios in [findings-and-fixes.md](findings-and-fixes.md#B-13).
