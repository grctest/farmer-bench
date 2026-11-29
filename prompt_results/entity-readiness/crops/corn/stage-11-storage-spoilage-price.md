# Stage 11: Storage, rot by condition, spoilage-to-price

Re-audited against current `src/` (re-run 3). Persona: seed 1 (source reasoning only), ruleset `standard`, 365-day / 1,460-tick horizon. Evidence: source-verified; no runtime probe.

## Complete trace

| Element | Current source state |
|---|---|
| Public tool / action | Bin prep/bait, dryer tools, aeration, sale tools. |
| Exported schema | Storage actions from state; no caller-set spoilage. |
| Registration / availability | Registered once; bin-entry safety gate present. |
| Handler / dispatcher | `drying.ts#safeStorageMoisture#estimateDrying#planDryerBatch#mycotoxinRiskIndex`; `crop-quality.ts#grainGradeAfterStorageDays`; `storage-logistics.ts#binMixingSpoilageShare#siloHeatingRisk#advanceWetHoldingClocks`; `engine/bin-entry.ts`. |
| Engine mutation | Wet holding clock counts down at harvest; shrink/spoilage remove bushels; grade ages at Night; storage-sensitive multiplier now applies to corn. |
| Scheduler / Night caller | `grainNightShrinkLoss`, `binSpoilageLossBu`, `advanceStoredCropQuality` at Night. |
| Persisted state / invariants | Lot quality/quantity persist; invariant hub validates. |
| Observation / alert | Storage state and spoilage risk disclosed. |
| Ledger / NAV settlement | Spoiled lot earns less through `settledLotPriceCents`. |
| Exact source symbols | `catalog/crops.ts#STORAGE_SENSITIVE_CROP_IDS:250-261`; `crop-quality.ts:1201,1227`; `market-system.ts:132,424`. |

## Stage-specific reality

Corn stores best dry (13–15%), cool, clean and aerated with a fresh prepped/baited bin (0.6/0.45/1.0 multipliers); it rots fastest wet and warm via shrink, spoilage, heating and mycotoxin. The High finding that the catalog `storage_sensitive` flag was ignored is **now-fixed**: `STORAGE_SENSITIVE_CROP_IDS` includes corn, catalog loading enforces the mirror, and `grainGradeAfterStorageDays`/`grainNightShrinkLoss` apply the multiplier. A badly stored lot visibly earns less.

## Evidence matrix

| Claim | Source symbol / citation | Evidence class | Gate result |
|---|---|---|---|
| Storage-sensitive flag reaches rot/grade | `crops.ts:250-261,133-140`; `crop-quality.ts:1201,1227` | source-verified | full — CR-01 FIXED |
| Night rot/spoilage live | `drying.ts#grainNightShrinkLoss`; `storage-logistics.ts#advanceWetHoldingClocks` | source-verified | full |
| Spoilage reaches sale price | `settledLotPriceCents` | source-verified | full |

## Gate assessment

| Exposed | Reachable | Executed | Effective | Observable | Settled | Repeatable |
|---|---|---|---|---|---|---|
| full | full | full | full | full | full | full |

## Findings

- None. CR-01 (High) is now-fixed — see `findings-and-fixes.md`.

## Stage verdict

Storage spoilage is fully wired to the catalog flag and the sale price; the prior High gap is resolved.

Legend: **source-verified** = direct read of current `src/`; **runtime-probed** = none.
