# Stage 1 — Orientation (v4)

## Intended behavior

`lat.md/livestock.md#Apiary` and `prompts/06-honey-farmer.md` §3.1 require `get_apiary_quality`, `get_bee_treatment_guard` and observation alerts that expose colony strength, bloom calendar and buyer standing.

## Current state

**Works.** `src/farmbench/engine/observe.ts` publishes `Observation.apiary`, `apiaryAlerts()` (`src/farmbench/engine/bees.ts#apiaryAlerts:611`) and the `bees` opportunity, which `opportunityRelevance` ranks first when an apiary exists (HF-5/HF-14 fixed). `get_apiary_quality` and `inspect {colonyId}` expose/filter colony condition fields (HF-11 fixed). `src/farmbench/tools/registry/foundation.ts#apiaryQuality` derives from live state.

**Broken/missing — HF-18 now FIXED.** In v3 `get_bee_treatment_guard` answered from a caller-supplied `supersOn`. Current `src/farmbench/tools/livestock/bees.ts` reads `state.apiary` by `colonyId` (or first honey-bearing colony), reports live mite load, honey on the hive, treatment withdrawal and forced-treatment condemnation; `supersOn` is retained only as an optional preview override.

Still-open: HF-4 (partial) — `apiaryBloomActive(day)` now consumes `APIARY_BLOOM_CALENDAR` but only drives alerts and the observation `inBloom` flag; `surplusHoneyRevenueCentsPerHive` (`src/farmbench/engine/calibrated-livestock.ts:297`) remains unconsumed. HF-19: `manage_bees` description (`src/farmbench/tools/livestock/apiary.ts`) still omits water/reposition/grade/extraction/storage/forage/standing/plan_move.

## Fix

Wire `surplusHoneyRevenueCentsPerHive` into `get_apiary_quality` as a target-band readout (or remove the claim); enumerate all routed actions in the `manage_bees` description.

## Verdict

Orientation is rich and the treatment guard is now state-derived; calibration readout and tool description still drift.
