# 11. Storage: ideal conditions, rot by condition, spoilage-to-price

## Scope

Safe 8–10% and ideal 8–9% moisture, bin prep/bait multipliers (0.6/0.45/1.0), bin mixing >2 pts, aeration equilibrium, wet-holding clock, `grainNightShrinkLoss`, `binSpoilageLossBu`, oilseed `siloHeatingRisk`, `binMixingSpoilageShare`, `mycotoxinRiskIndex`, `advanceStoredCropQuality`, `grainGradeAfterStorageDays`, `advanceWetHoldingClocks`, `binMixingDecision`, dry-matter-conserving drying, and bin-entry safety.

## Run identity

Seed `1`, ruleset `standard`, 40-acre `F-001`, 365 days. Source-verified only.

## Evidence matrix

| Gate | Public tool / action | Registration / availability | Handler → engine | Persisted state / observation | Settlement | Evidence |
|---|---|---|---|---|---|---|
| Safe moisture | `get_crop_guide`, `manage_storage` estimate | `M/A/E` | `drying.ts#safeStorageMoisture`; canola profile 8–10% (ideal 8–9, gate 10, severe 13, test weight 50) | `lot.moisturePct`; guide `safeStorageMoisturePct` | grade/sale | source-verified |
| Drying | `manage_storage action=dry_batch/dry` | `M/A/E` | `drying.ts#estimateDrying` (output = qty×(100−m)/(100−target)), `planDryerBatch`, `dryerBatchFuelGallons`; fuel + fee ledger | `lot.moisturePct`, `dryingBatches`, `wetHoldingHours` reset | cash/fuel | source-verified |
| Aerate | `manage_storage action=aerate` | `M/A/E` | `drying.ts#aerationEquilibriumMoisturePct`; `aerateGrainLot` fan hours/rate | `lot.moisturePct`, `lastAerationAir` | cost | source-verified |
| Bin prep/bait | `manage_storage action=prep_bin/bait` | `M/A/E` | `storage-logistics.ts#BIN_PREP_MULTIPLIER_PREPPED=0.6`, `...BAITED=0.45` | structure prep day/baited | reduced spoilage | source-verified |
| Wet holding | Night pass | automatic | `storage-logistics.ts#advanceWetHoldingClocks`; `market-system.ts` (Night) | `lot.wetHoldingHours` vs limit; notice | spoilage | source-verified |
| Night shrink | Night pass | automatic | `drying.ts#grainNightShrinkLoss` → `binSpoilageLossBu`; `binMixingSpoilageShare`; `1.25×` `storage_sensitive` | `lot.quantity`, `storageQuality` | value loss | source-verified |
| Oilseed heating | Night pass | automatic | `storage-logistics.ts#siloHeatingRisk(moisture, temp, hours, oilseed=true)` (15% / 15 °C / 12 h); `siloHeatingLossBu`; market-system loss + notice | `lot.quantity`, notice | quantity/value loss | source-verified (pre-loss alert CAN-A03) |
| Grade aging | Night pass | automatic | `crop-quality.ts#advanceStoredCropQuality` → `grainGradeAfterStorageDays` (1.5× for `storage_sensitive`) | `lot.grade` | faster grade loss | source-verified |
| Mycotoxin | every sale outlet | automatic | `drying.ts#mycotoxinRiskIndex`; threshold 50 → `sample` in `effectiveGradeForLot` | `lot.donRiskPct`, moisture/temp; `sampleGradeSuspected` | sample grade | source-verified |
| Bin mixing | `manage_storage action=move/enter_bin` | `M/A/E` | `storage-logistics.ts#binMixingDecision` (2-pt limit; handling-class mismatch); `binMixingSpoilageShare` | `storageQuality`; spread | extra shrink | source-verified |
| Bin entry | `manage_storage action=enter_bin` | `M/A/E` | `infrastructure-assets.ts#authorizeStorageEntry` → `drying.ts#binEntryAllowed` (O2 ≥19.5, no crust, harness, observer) | entry record | unpaid refusal if unsafe | source-verified |
| Self-heating note | catalog | data | `handling_notes`: "small seeds pack tightly and self-heat rapidly"; oilseed thresholds lower than grain | real `siloHeatingRisk` path | loss | source-verified |

## Trace

A harvested canola lot carries the oilseed handling class, 50 lb/bu test weight and moisture. Night runs `advanceWetHoldingClocks`, `grainNightShrinkLoss` (including bin-mixing and `storage_sensitive` 1.25×), the oilseed silo-heating loss, and `advanceStoredCropQuality`/`grainGradeAfterStorageDays` (1.5× aging). The lot's persisted grade/moisture/risk is then read by `settledLotPriceCents`, so a badly stored canola lot earns less. Drying is dry-matter conserving and requires the bin-entry safety gate (`authorizeStorageEntry`) for physical entry.

## Findings

- CAN-A03 (Medium): no proactive pre-loss alert from `siloHeatingRiskLots`; the risk is visible only via `get_storage_status`.
- CAN-A01 (High): the damp/disease route to sample grade is incomplete because no canola pest profile exists.

## Verdict

**Partially functional.** Storage rot, shrink, heating, grade aging, mycotoxin and settlement coupling are source-wired; the pre-loss alert is missing. No runtime probe.
