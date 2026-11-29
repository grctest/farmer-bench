# Stage 11: Storage, rot by condition, spoilage-to-price

Re-audited against current `src/` (re-run 3). Persona: seed 1 (source reasoning only), ruleset `standard`, 365-day / 1,460-tick horizon. Evidence: source-verified; no runtime probe.

## Complete trace

| Element | Current source state |
|---|---|
| Public tool / action | Bin prep/bait, dryer tools, aeration, sale tools. |
| Exported schema | Storage actions from state; no caller-set spoilage. |
| Registration / availability | Registered once; bin-entry safety gate present. |
| Handler / dispatcher | `drying.ts#safeStorageMoisture#estimateDrying#planDryerBatch#mycotoxinRiskIndex`; `crop-quality.ts#grainGradeAfterStorageDays`; `storage-logistics.ts#binMixingSpoilageShare#siloHeatingRisk#advanceWetHoldingClocks`; `engine/bin-entry.ts`. |
| Engine mutation | Inherited corn profile: 13–15% safe, 56 lb/bu, 22% severe, 1.3–1.4¢ shrink, 4–8¢ drying; storage-sensitive multiplier now applies to `corn_early`. |
| Scheduler / Night caller | `grainNightShrinkLoss`, `binSpoilageLossBu`, `advanceStoredCropQuality` at Night. |
| Persisted state / invariants | Lot quality/quantity persist; invariant hub validates. |
| Observation / alert | Storage state and spoilage risk disclosed. |
| Ledger / NAV settlement | Spoiled lot earns less through `settledLotPriceCents`. |
| Exact source symbols | `catalog/crops.ts#STORAGE_SENSITIVE_CROP_IDS:250-254`; `crop-quality.ts:1201,1227`; `market-system.ts:132,424`. |

## Stage-specific reality

With `corn_early` resolving to `corn`'s grain-handling profile, it stores best dry/cool/clean/aerated and rots fastest wet/warm through shrink, spoilage, heating and mycotoxin — all resolved at Night and feeding the sale price. The High finding that the storage-sensitive flag was ignored is **now-fixed**: the mirror includes `corn_early`, catalog loading enforces it, and rot/grade apply the multiplier. Drying is dry-matter conserving with heat damage only above the stated temperature.

## Evidence matrix

| Claim | Source symbol / citation | Evidence class | Gate result |
|---|---|---|---|
| Storage-sensitive flag reaches rot/grade | `crops.ts:250-261,133-140`; `crop-quality.ts:1201,1227` | source-verified | full — CE-01 FIXED |
| Inherited corn profile live | `postharvest.ts:167`; `crop-completion.ts:374,425` | source-verified | full |
| Spoilage reaches sale price | `settledLotPriceCents` | source-verified | full |

## Gate assessment

| Exposed | Reachable | Executed | Effective | Observable | Settled | Repeatable |
|---|---|---|---|---|---|---|
| full | full | full | full | full | full | full |

## Findings

- None. CE-01 (High) is now-fixed — see `findings-and-fixes.md`.

## Stage verdict

Storage spoilage is fully wired to the inherited corn profile and the sale price; the prior High gap is resolved.

Legend: **source-verified** = direct read of current `src/`; **runtime-probed** = none.
