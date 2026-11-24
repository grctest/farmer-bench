# Stage 3 — Health cuts (v4)

**Intended behavior (lat.md).** Feeding a contaminated ration should cut herd health from the lot's own state, not from a guess (`lat.md/livestock-systems.md#Disease and health`).

**Works now.** Night hazard lots reduce feed quality through `feedHazardHealthFactor` and set `hazardHealthPenalty`, applied to health at `src/farmbench/engine/livestock-tick.ts:1011-1014`. At feed time, `assessFeedHazard` applies an 8-point cut for `moldRisk: 'moldy'|'suspect'` (`src/farmbench/engine/livestock-ration.ts:264-288`; applied at `src/farmbench/tools/livestock/registry-livestock.ts:397-402,420-445`). The seed-1 probe confirmed the pure helper treats `moldy grain` as hazardous.

**Broken / missing (FH-3).** The feed-time cut still depends on the hidden `moldRisk` caller flag (now in exported schemas but not the narrower fallback), and the lot's persisted spoilage/moisture is not read at feed time. So an agent that does not guess the flag can feed a spoiled lot with no immediate health cut; conversely the night path can cut health for the same lot, making the two paths inconsistent.

**Exact fix.** Derive `moldRisk` from persisted lot `moisturePct`/`storageQuality`/`wetHoldingHours` inside `feedLivestock`, and gate feed acceptance on that persisted flag.
