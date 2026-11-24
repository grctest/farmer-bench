# 03 — Reserves (v4, seed 1)

**Works now (fixed).** F-01 is closed. `src/farmbench/engine/livestock-reserves.ts#reserveQualityReport:289-342` now takes an optional `head` (`:297`), computes `const head = input.head === undefined ? 1 : Math.max(0, input.head)` (`:320`) and `feedNeed = input.dailyFeedKg * head` (`:321`), `waterNeed = input.dailyWaterL * head` (`:322`), and fires `feed under one day` / `water under one day` alerts against those herd-scale needs (`:326-330`). Both callers pass head: `src/farmbench/tools/livestock/registry-livestock-depth.ts:169-178` (`head: herd.head` at `:177`) and `src/farmbench/tools/registry/foundation.ts:202-211` (`:210`). The 500 kg / 4,000 L read that v3 inflated ~60× is now correctly scaled.

**Works.** Feed-quality and frozen-water fractions (`waterFreezeFraction` at `livestock-reserves.ts:313-317`), usable reserves, and nominal feed value (`NOMINAL_FEED_VALUE_CENTS_PER_KG`) are still computed and exposed. `manage_livestock action=reserves` and `get_herd_status` both surface the report; weather is read from `dailyWeather` with a fallback of 10 C (`registry-livestock-depth.ts:158-168`).

**Agent impact.** The cover projection the persona's edge depends on is now trustworthy. FIXED by a post-v3 source change; F-02 also fixed and probe-confirmed. Runtime not re-probed for the exact 500 kg scenario.
