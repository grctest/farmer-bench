# Stage 11: Storage: ideal conditions, rot by condition, spoilage-to-price — corn (field)

**Stage verdict: Partially functional.** Drying, bins and Night rot are live, but the catalog `storage_sensitive` flag never reaches grade aging.

Evidence classes: **source-verified** = direct read of current `src/` symbol; **committed-artifact** = dated repository artifact; **runtime-probed** = fixed-seed dispatcher probe (none were run); **historical** = prior-audit claim. All claims below are **source-verified** unless labelled otherwise.

## Evidence matrix

| Claim | Exact source symbol | Class | Result |
|---|---|---|---|
| Storage math | `src/farmbench/engine/drying.ts#safeStorageMoisture:91/#estimateDrying:132 / storage-logistics.ts#binMixingSpoilageShare:776` | source-verified | 13-15% safe, prep/bait multipliers 0.6/0.45/1.0, 180-day freshness |
| Night rot | `src/farmbench/engine/storage-logistics.ts#advanceWetHoldingClocks:405 / crop-quality.ts#grainGradeAfterStorageDays:1863` | source-verified | shrink, heating and mixing damage persist and feed sale price |
| Flag gap | `src/farmbench/catalog/crops.ts#STORAGE_SENSITIVE_CROP_IDS:242 / #isStorageSensitiveCrop:245` | source-verified | hard-coded `['dry_bean']`; corn never receives the 1.5× effective-days multiplier (`crop-quality.ts:1872`) |

## Complete end-to-end trace

- Storage/Night: `src/farmbench/engine/drying.ts#safeStorageMoisture:91`, `#estimateDrying:132` (dry-matter conserving), `#grainNightShrinkLoss:374`, `#mycotoxinRiskIndex:751`; `src/farmbench/engine/storage-logistics.ts#advanceWetHoldingClocks:405`, `#siloHeatingRisk:603`, `#binMixingSpoilageShare:776`, `#storageCapacityAvailable:371`; grade aging `src/farmbench/engine/crop-quality.ts#grainGradeAfterStorageDays:1863` (1.5× effective days only when `isStorageSensitiveCrop` is true).
- Drying is dry-matter conserving and a bin-entry safety gate exists in the storage tool.

## Findings at this stage

CR-01: catalog `storage_sensitive` flag is ignored for corn.

Persona record: ruleset `standard`; opening scenario `createRun` / `scripted_farm_year`; horizon 365 days / 1,460 ticks (winter wheat needs a 730-day horizon for its `year_offset=1` harvest). Seeds 1-3 are referenced only via the committed baseline artifact and are not proof of entity profitability. No fixed-seed dispatcher probe, `bun test`, check chain, or live model provider was run; runtime is **not re-probed**.
