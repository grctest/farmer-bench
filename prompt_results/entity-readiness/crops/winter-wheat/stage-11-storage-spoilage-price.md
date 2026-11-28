# Stage 11: Storage: ideal conditions, rot by condition, spoilage-to-price — winter wheat

**Stage verdict: Partially functional.** 12-13.5% safe band and Fusarium/DON rot are live, but the storage flag is ignored.

Evidence classes: **source-verified** = direct read of current `src/` symbol; **committed-artifact** = dated repository artifact; **runtime-probed** = fixed-seed dispatcher probe (none were run); **historical** = prior-audit claim. All claims below are **source-verified** unless labelled otherwise.

## Evidence matrix

| Claim | Exact source symbol | Class | Result |
|---|---|---|---|
| Storage math | `src/farmbench/engine/drying.ts#safeStorageMoisture:91/#estimateDrying:132/#mycotoxinRiskIndex:751` | source-verified | 12-13.5% safe; Fusarium/DON pushes sample grade |
| Night rot | `src/farmbench/engine/storage-logistics.ts#advanceWetHoldingClocks:405/#siloHeatingRisk:603 / crop-quality.ts#grainGradeAfterStorageDays:1863` | source-verified | shrink, heating, mixing and grade aging feed sale price |
| Flag gap | `src/farmbench/catalog/crops.ts#STORAGE_SENSITIVE_CROP_IDS:242` | source-verified | winter_wheat flagged but never receives 1.5x effective days |

## Complete end-to-end trace

- Storage/Night: `src/farmbench/engine/drying.ts#safeStorageMoisture:91`, `#estimateDrying:132` (dry-matter conserving), `#grainNightShrinkLoss:374`, `#mycotoxinRiskIndex:751`; `src/farmbench/engine/storage-logistics.ts#advanceWetHoldingClocks:405`, `#siloHeatingRisk:603`, `#binMixingSpoilageShare:776`, `#storageCapacityAvailable:371`; grade aging `src/farmbench/engine/crop-quality.ts#grainGradeAfterStorageDays:1863` (1.5× effective days only when `isStorageSensitiveCrop` is true).

## Findings at this stage

WW-02: catalog `storage_sensitive` flag ignored for winter wheat.

Persona record: ruleset `standard`; opening scenario `createRun` / `scripted_farm_year`; horizon 365 days / 1,460 ticks (winter wheat needs a 730-day horizon for its `year_offset=1` harvest). Seeds 1-3 are referenced only via the committed baseline artifact and are not proof of entity profitability. No fixed-seed dispatcher probe, `bun test`, check chain, or live model provider was run; runtime is **not re-probed**.
