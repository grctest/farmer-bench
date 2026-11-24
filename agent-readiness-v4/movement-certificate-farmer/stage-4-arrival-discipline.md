# Stage 4 — Arrival discipline (v4)

**Intended behavior (lat.md).** A six-day standstill blocks quick resale after arrival, with a visible countdown (`lat.md/livestock-systems.md`).

**Works now.** `arrivalStandstill` (`src/farmbench/engine/livestock-husbandry.ts#arrivalStandstill:856`) reads the purchase movement and blocks `manage_livestock action=sell` (`src/farmbench/tools/livestock/registry-livestock.ts:1250`) and both depth outlets (`src/farmbench/tools/livestock/registry-livestock-depth.ts:223-237,451-465`); the nightly clock decay is in `src/farmbench/engine/livestock-disease.ts:39-49`. Standstill notices are now deduplicated (`registry-livestock-followups.ts:338-339`) so repeated reports cannot crash the tick (MVC-4 fixed, probe-confirmed).

**Broken / missing.** `cull_livestock` and `send_to_processing` still bypass the arrival block (MVC-2; cull probe returned OK on a freshly documented herd). The countdown is not published in observation (MVC-6); `get_herd_status.standstill` is the reportable-disease order, not arrival.

**Exact fixes.** Route all five exits through one authoritative gate; publish `arrivalStandstill(...)` with the clear day in herd status and observation.
