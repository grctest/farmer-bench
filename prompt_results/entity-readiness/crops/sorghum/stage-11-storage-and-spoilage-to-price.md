# Stage 11 — Storage: ideal conditions, rot by condition, spoilage-to-price (`sorghum`)

Gate result: **Partially functional**. Night shrink, wet-holding clocks, bin-prep multipliers, mixing spread, silo heating and grade aging are live and reach sale price, but the `storage_sensitive` identity flag is unwired and the guide publishes a generic moisture threshold.

## Evidence matrix

| Claim | Source symbol (`file:line`) | Class | Gates |
|---|---|---|---|
| Sorghum safe storage 13–13.5%, severe 18%, ideal 13–14%, 56 lb/bu | `grain-handling.json:123-133` | source-verified | Effective |
| `safeStorageMoisture`, `estimateDrying`, `planDryerBatch`, `aerationEquilibriumMoisturePct`, `mycotoxinRiskIndex` | `src/farmbench/engine/drying.ts:68,79,470,515,565` | source-verified | Effective |
| Dry-matter-conserving drying; heat damage only above stated temperature | `drying.ts#dryGrainLot:335`, `#dryerBatchFuelGallons`, `PROVISIONAL_DRYER_CAPACITY_BU_PER_HOUR:42` | source-verified | Effective |
| Bin prep fresh 180 days, multipliers 0.6/0.45/1.0 | `src/farmbench/engine/storage-logistics.ts:148-154` | source-verified | Effective |
| `advanceWetHoldingClocks`, `grainNightShrinkLoss`, `binSpoilageLossBu`, `siloHeatingRisk`, `binMixingDecision`, `binMixingSpoilageShare`, `storageCapacityAvailable` | `storage-logistics.ts:263,595,623,441,562,229`; `drying.ts:236-315` | source-verified | Effective |
| Night caller runs shrink/spread/heating on every farm | `src/farmbench/engine/market-system.ts:231-349`; `createMarketSystem` in `systems.ts:198` | source-verified | Executed |
| `advanceStoredCropQuality` at Night; `grainGradeAfterStorageDays` ages grade | `src/farmbench/engine/agronomy.ts:1365`; `crop-quality.ts:500,900-919` | source-verified | Effective |
| Sale price consumes stored grade/moisture/mycotoxin | `markets-tool-sell-spot.ts:381-432`; `logistics.ts:1163-1230`; `crop-quality.ts#grainGradeAfterStorageDays` | source-verified | Effective, Settled |
| Bin-entry safety gate exists | `drying.ts#binEntryAllowed:740`; `src/farmbench/engine/bin-entry.ts:51,77`; `registry/operations.ts:476` | source-verified | Reachable |
| `storage_sensitive` catalog flag has no reader; `get_crop_guide` moisture uses generic `ZONE_SAFE_MOISTURE_PCT` | `sorghum.json:72`; `schemas.ts:221-223`; `observability.ts:867` | source-verified | Effective, Observable |

## Full trace

1. **Public tool/action + schema.** `manage_storage` (`action: prep_bin`, `dry_batch`, `bin_entry`, `aerate`, `store_grain`), `store_grain` (`registry/storage.ts:1047`), `set_tillage_system` not here. Inputs include `lotId`, `moisturePct`, `targetMoisturePct`, `structureId`, `hours`, `fresh`/`baited`, `binMixingDecision` spread.
2. **Registration/availability.** Single registrations; storage tools phase-gated; `binEntryAllowed` gates entry (`operations.ts:476`).
3. **Handler.** `registry/storage.ts` computes `estimateDrying`/`planDryerBatch` (`:416,888`), `safeStorageMoisture` (`:945,1290`), `binMixingDecision` (`:1229`), and charges fuel/cash via `postLedgerEntry`.
4. **Engine mutation.** Lots move to bins with `storageStructureId`, `moisturePct`, `wetHoldingHours`, `dryingFeePaidCents`, `originStructureId`; prep records stamped on structures with freshness date.
5. **Scheduler/Night caller.** `createMarketSystem` night pass (`market-system.ts:231-349`) advances wet clocks, computes `prepMultiplier = binPrepSpoilageMultiplier(...) * failedStorageSpoilageFactor(...)`, `spreadPct = binMixingSpreadPct(...)`, calls `grainNightShrinkLoss`, emits `WET_HOLDING_LIMIT` and `SILO_HEATING` notices; `agronomy.ts:1365` advances stored quality.
6. **Persisted state + invariants.** `InventoryLot.quantity` (integer bu), `.grade`, `.moisturePct`, `.quality`, `.storageStructureId`; `assertStateInvariants` (`invariants.ts:89`) with integer lot quantities.
7. **Observation/alert.** `get_storage_status`, `get_lot`, `observe-alerts` (moisture/spoilage), `WET_HOLDING_LIMIT`, `SILO_HEATING`, `mycotoxinRiskIndex` readout (`observe-views.ts:367-395`).
8. **Ledger/NAV settlement.** Drying fuel/fees posted once (`logistics.ts:1091-1108` credits already-paid fee); stored grade and quantity feed `settledLotPriceCents` at sale; inventory NAV uses graded value (`scoring.ts:452-516`).
9. **Exact symbols.** `drying.ts#safeStorageMoisture`, `#estimateDrying`, `#planDryerBatch`, `#aerationEquilibriumMoisturePct`, `#mycotoxinRiskIndex`, `#grainNightShrinkLoss`, `#binEntryAllowed`, `storage-logistics.ts#BIN_PREP_MULTIPLIER_PREPPED`, `#advanceWetHoldingClocks`, `#binMixingSpoilageShare`, `#siloHeatingRisk`, `#binSpoilageLossBu`, `crop-quality.ts#grainGradeAfterStorageDays`, `market-system.ts` night pass — source-verified.

## Gate assessment

- **Exposed/Reachable/Executed/Effective/Settled:** pass for the physics and settlement path.
- **Observable/recoverable:** partial — notices and lot readouts exist; guide publishes a generic moisture band, not sorghum's own.
- **Identity fidelity:** partial — `storage_sensitive` flag is dead (behaviour comes from the grain-handling profile instead).
- **Repeatable/economical:** technically pass; no run proof.

Stage verdict: **Partially functional** — storage-to-price loop is real; identity flag and guide drift remain. Findings F-04, F-08.
