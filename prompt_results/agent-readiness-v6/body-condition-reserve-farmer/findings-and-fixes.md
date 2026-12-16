# Findings and fixes

## BC-02 — Medium — Per-head hunger/thirst tiers never reach a public readout
- **Owner:** `src/farmbench/engine/livestock-reserves.ts#herdDetailNutritionStatus` (line ~827) and `#nutritionShareAlerts` (line ~864); consumer gap in `src/farmbench/tools/registry/foundation.ts#herdStatus` (line 282).
- **Evidence (source-verified):** `herdStatus` builds `reserves` from `reserveQualityReport`, which returns only quality shares, frozen fraction, days remaining and generic alerts. `herdDetailNutritionStatus` computes `worstHunger`/`worstThirst`/`affectedHead`/`hungryHeads`/`thirstyHeads`, and `nutritionShareAlerts` turns them into alerts, but both are referenced only inside `livestock-reserves.ts` (no caller in `src/`).
- **Impact:** the persona's early-warning edge cannot distinguish "under one day of feed" from "N heads already starving", and the tier alerts never enter observation.
- **Fix:** call `herdDetailNutritionStatus` from `herdStatus` for `detail=cohort|individual` (needs are already materialized at detail level) and merge `nutritionShareAlerts` into the observation alert list; publish `worstHunger`, `worstThirst`, `affectedHead` in the herd status row. If per-head needs are unavailable at `herd` detail, fall back to the aggregate report and label the basis.
- **Positive regression:** a herd with feed covering 40% of need at individual detail → `get_herd_status` shows `worstHunger: 'hungry'`, `affectedHead == head`, and observation carries `nutrition:feed-share:<id>` with enabling tool `manage_livestock`.
- **Negative regression:** a fully fed herd → `worstHunger: 'ok'`, no tier alert, and the aggregate reserve row unchanged.

## Resolved / not reproduced (re-verified in current source)
- **BC-01:** no `feed_livestock` registration or reference exists anywhere in `src/`; `herdStatus` alerts name `manage_livestock`, `give_colostrum` and `get_observation`, all registered.
- **BC-03:** `src/farmbench/engine/livestock-breeding.ts#cullValueCents` applies the condition factor `0.6 + (conditionScore-1)/4*0.4`, and the cull handler (`src/farmbench/tools/registry/animal-care.ts:1340`) passes the persisted `herd.conditionScore`.
