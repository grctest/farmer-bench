# Stage 11 — Storage: ideal conditions, rot by condition, spoilage-to-price

Stage verdict: **Partially functional**. Night shrink, wet-holding clocks, bin prep, mixing share, silo heating and mycotoxin→sample are live; the oats-specific high-airflow/mould driver is display-only and shrink math is crop-agnostic.

## Evidence matrix

| Claim | Evidence class | Source symbol | Result |
|---|---|---|---|
| Safe storage 12–13%, ideal ~12.5–13%, 32 lb/bu | source-verified | `grain-handling.json:79-89` (oats profile) | Pass |
| `safeStorageMoisture`, `estimateDrying`, `planDryerBatch` live | source-verified | `drying.ts:68-75,79-128,470-512`; `storage.ts:888,945,416` | Pass |
| Bin prep multipliers 0.6/0.45/1.0 | source-verified | `storage-logistics.ts:150-154`; `market-system.ts:306-308` | Pass |
| `binMixingSpoilageShare` / `binMixingDecision` live | source-verified | `storage-logistics.ts:595-615,562`; `drying.ts:240-245`; `storage.ts:1229` | Pass |
| `grainNightShrinkLoss` / `binSpoilageLossBu` run at Night | source-verified | `market-system.ts:326-331,384-405`; `drying.ts:236-304` | Pass |
| `siloHeatingRisk` above ~20% moisture/20 °C for >24 h | source-verified | `storage-logistics.ts:441-456`; `market-system.ts:273,333-350` (provisional 25 °C) | Pass |
| `advanceWetHoldingClocks` live | source-verified | `storage-logistics.ts:263`; `market-system.ts:233-252` | Pass |
| `mycotoxinRiskIndex` pushes damp lot to sample grade at sale | source-verified | `drying.ts:565-585`; `markets-tool-sell-spot.ts:381-393` | Pass |
| `advanceStoredCropQuality` / `grainGradeAfterStorageDays` feed sale price | source-verified | `crop-quality.ts:465-511,900-919`; `agronomy.ts:1363-1366`; `market-system.ts:355-366` | Pass |
| Drying dry-matter conserving; heat damage only above stated temperature | source-verified | `drying.ts:96-98` (`estimateDrying`), `:775-779` (`heatDamageShare` >60 °C) | Pass |
| Bin-entry safety gate exists | source-verified | `drying.ts:739-754` (`binEntryAllowed`); `tools/registry/operations.ts:476`, `bin-entry.ts:77` | Pass |
| 32 lb/bu profile drives shrink/spoilage math | source-verified | shrink uses lot `unit==='bu'`, quantity in bu; no bushel-weight conversion in `drying.ts`/`storage-logistics.ts` | Partial (units correct by construction, no explicit 32 lb/bu check) |
| High-airflow/mould note is a real storage-quality driver | source-verified | `grain-handling.json:91` note; only reader `storage.ts:1491` (`handlingNotes` display); `storage_sensitive` flag has no reader | **Fail** (OAT-05) |

## Full trace

1. **Public tool / action + exact schema.** `manage_storage` (`action: 'prep_bin'|'dry_batch'|'aerate'|'store'|'bin_entry'`, `lotId`, `targetMoisturePct`, `airTemperatureC`, `airflowHours`, `relativeHumidityPct`, `oxygenPct`, `harnessUsed`, `standbyObserver`, `crustedGrain`) — `tools/registry/storage.ts:604,888,945,1229,1288`; `get_grain_storage_risk` — `observability.ts:131-171`; `settle_elevator` — `logistics.ts:936`.
2. **Registration / availability predicate.** `storageToolEntries` (`tools/registry.ts:156`), `logisticsToolEntries` (`:147`), `operationsToolEntries` (`:159`), `observabilityToolEntries` (`:116`); no duplicate names; schemas closed/generated from fallback key table.
3. **Handler.** `aerateGrainLot` checks air/RH bounds, airflow cap 24 h, cash for fan cost, posts utilities/cash and writes moisture/quantity/grade (`drying.ts:892-1009`); `binEntryAllowed` gate in `operations.ts:476` and `bin-entry.ts:77`; `wetHoldingClockAtHarvest` stamps the clock only at bin entry (`storage.ts:1288`), not at harvest completion (`withWetHoldingClockAtHarvest` has no live caller).
4. **Engine mutation.** Night market pass advances clocks (`market-system.ts:233`), shrinks every bu/root lot via `grainNightShrinkLoss` (`:326`), ages grade by `grainGradeAfterAging`/`settlementGradeAfterStorage` (`:355-366`), posts inventory/storage ledger (`:384-405`); `advanceStoredCropQuality` applies storability-based shrink to lots that carry a `storageQuality` record (`crop-quality.ts:465-511`) — oats lots do not carry that record at harvest.
5. **Scheduler / Night caller.** `runTick` calls `markets` system in canonical order (`tick.ts:37,99-101`); `createAgronomySystem` calls `advanceStoredCropQuality` at night (`agronomy.ts:1363-1366`); `runNightAutomations` executes standing drying rules (`lat.md/scheduler.md:49`, committed doc).
6. **Persisted state + invariants.** `InventoryLotState.moisturePct/wetHoldingHours/wetHoldingLimitHours/storageStructureId/storageQuality/grade/quantity/valueCents`; `state/invariants.ts:380-420` validates wet clock, storage compatibility and capacity.
7. **Observation / alert.** `grainStorageRiskReadout`/`preSaleStorageRiskView` publish moisture, hours, limit, mycotoxin index, silo heating, next-day spoilage, sample suspicion, status (`drying.ts:650-737`); `SILO_HEATING`/`WET_HOLDING_LIMIT` notices emitted (`market-system.ts:237-252,342-350`).
8. **Ledger / NAV settlement.** `shrinkageCents = lot.valueCents − round(quantity×unitValue)` posted as storage/debit inventory/credit (`market-system.ts:351-405`); sale price consumes persisted grade via `settledLotPriceCents` (`market-sale-paths.ts:108-182`); lot value enters NAV (`scoring.ts:452-459`).
9. **Exact source symbols.** `drying.ts:68` `safeStorageMoisture`, `:79` `estimateDrying`, `:236` `grainNightShrinkLoss`, `:565` `mycotoxinRiskIndex`, `:673` `grainStorageRiskReadout`, `:739` `binEntryAllowed`, `:892` `aerateGrainLot`; `storage-logistics.ts:150` prep multipliers, `:263` `advanceWetHoldingClocks`, `:441` `siloHeatingRisk`, `:562` `binMixingDecision`, `:595` `binMixingSpoilageShare`; `market-system.ts:233,326,384`; `crop-quality.ts:465` `advanceStoredCropQuality`, `:900` `grainGradeAfterStorageDays`.
10. **Evidence class.** `source-verified`; no runtime probe.

## Gate assessment

| Gate | Result | Note |
|---|---|---|
| Exposed | Pass | Storage/aeration tools registered once. |
| Reachable | Pass | Cash, airflow, bin-entry gates with reasons. |
| Executed | Pass | Night shrink and clock advancement are real. |
| Effective | Partial | Rot reaches grade/price; crop-specific mould driver missing (OAT-05). |
| Observable + recoverable | Pass | Rich storage risk view and notices. |
| Settled + durable | Pass | Ledger posting and invariants source-verified. |
| Repeatable + economical | Pass | Deterministic nightly math; no runtime claim. |

**Findings:** OAT-05, OAT-10.
