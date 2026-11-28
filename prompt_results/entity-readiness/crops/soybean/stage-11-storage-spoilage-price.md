# Stage 11: Storage: ideal conditions, rot by condition, spoilage-to-price — soybean

**Stage verdict: Partially functional.** 11-13% safe band, EMC and 3¢ shrink drive Night rot, but the storage flag is ignored.

Evidence classes: **source-verified** = direct read of current `src/` symbol; **committed-artifact** = dated repository artifact; **runtime-probed** = fixed-seed dispatcher probe (none were run); **historical** = prior-audit claim. All claims below are **source-verified** unless labelled otherwise.

## Evidence matrix

| Claim | Exact source symbol | Class | Result |
|---|---|---|---|
| Storage math | `src/farmbench/engine/drying.ts#safeStorageMoisture:91/#estimateDrying:132 / calibrated-weather.ts#soybeanEmcMoisturePct` | source-verified | 11-13% safe; 3¢/pt from 60 lb/bu profile; EMC path live |
| Night rot | `src/farmbench/engine/storage-logistics.ts#advanceWetHoldingClocks:405 / crop-quality.ts#grainGradeAfterStorageDays:1863` | source-verified | shrink, heating, mixing and mycotoxin feed grade |
| Flag gap | `src/farmbench/catalog/crops.ts#STORAGE_SENSITIVE_CROP_IDS:242` | source-verified | soybean flagged but never receives 1.5x effective days |

## Complete end-to-end trace

- Storage/Night: `src/farmbench/engine/drying.ts#safeStorageMoisture:91`, `#estimateDrying:132` (dry-matter conserving), `#grainNightShrinkLoss:374`, `#mycotoxinRiskIndex:751`; `src/farmbench/engine/storage-logistics.ts#advanceWetHoldingClocks:405`, `#siloHeatingRisk:603`, `#binMixingSpoilageShare:776`, `#storageCapacityAvailable:371`; grade aging `src/farmbench/engine/crop-quality.ts#grainGradeAfterStorageDays:1863` (1.5× effective days only when `isStorageSensitiveCrop` is true).

## Findings at this stage

SB-01: catalog `storage_sensitive` flag ignored for soybean.

Persona record: ruleset `standard`; opening scenario `createRun` / `scripted_farm_year`; horizon 365 days / 1,460 ticks (winter wheat needs a 730-day horizon for its `year_offset=1` harvest). Seeds 1-3 are referenced only via the committed baseline artifact and are not proof of entity profitability. No fixed-seed dispatcher probe, `bun test`, check chain, or live model provider was run; runtime is **not re-probed**.
