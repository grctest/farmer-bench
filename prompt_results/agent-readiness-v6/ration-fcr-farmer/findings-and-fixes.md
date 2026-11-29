# Findings and fixes — ration-and-FCR farmer (current-source re-run, 2026-11-29)

Re-derived by direct reads of current source at commit `b170effb`. Each prior gap was reopened against its current symbol; prior text is retained only as **historical** leads. No fix was applied and no regression executed. Material claims are **source-verified** or **committed-artifact**; runtime is **not re-probed**.

| ID | Severity | Stage | Grounded finding (current source) | Exact current source path / symbol | Evidence | Exact proposed fix | Positive regression (proposed) | Negative regression (proposed) |
|---|---|---|---|---|---|---|---|---|
| RF-03 | Low | 6 | `feedHazard` recognizes only four legacy ingredient strings; catalog feed SKUs report `hazardous:false, note:'Unknown ingredient'` on the ingredient-name path. | `src/farmbench/engine/livestock-depth.ts#feedHazard:205-251` (`'moldy grain'` at `:222`, fallback at `:251`); lot-level path `engine/livestock-tick.ts:1070` | source-verified | Drive the hazard table from catalog feed profiles/product ids rather than hardcoded names; keep lot-level moisture/spoilage factors. | A catalog mold-risk SKU is flagged hazardous at the feed call. | The SKU still reports `hazardous:false`. |
| RF-04 | Low | 1,5 | `gainPerKgFeed`/`herdRationStatus` have no live caller, so FCR is invisible in observation and NAV even though `evaluateRation` reaches gain. | `src/farmbench/engine/livestock-ration.ts#gainPerKgFeed:1309`, `#herdRationStatus:1321` (used only internally at `:1347`); `engine/observe-alerts.ts#herdDecisionProjection` | source-verified | Expose a state-derived FCR readout in `get_herd_status`/observation with `enablingTool:'manage_livestock action=feed'`. | Observation reports gain/kg for the current herd. | No FCR value appears in any read tool. |
| RF-05 | Low | 5 | Species keys diverge between growth and calibrated lifecycle tables (`swine`/`feedlot` vs `swine_finish`/`beef_feedlot`). | `src/farmbench/engine/livestock-growth.ts#SPECIES_GROWTH_CURVES:63,75`; `engine/calibrated-livestock.ts#SPECIES_LIFECYCLE_BASELINES:26-27,46,52` | source-verified | Normalize species ids through one resolver used by both tables and public helpers. | A finish pig resolves the same curve in growth and calibrated reads. | Detail-level and public reads disagree on the applicable curve. |
| RF-07 | Low (narrowed) | 3 | Bunk/water discipline retains a flat `+0.5` trough penalty in `herdDiscipline` rather than the published `sizeWater` curve, but `sizeWater` now has a separate live tick caller. | `src/farmbench/engine/livestock-husbandry.ts#herdDiscipline:482-485`; `engine/livestock-tick-helpers.ts:187`; `engine/livestock-ration.ts#sizeWater:410` | source-verified | Consume `sizeWater` through the same state-derived inputs in `herdDiscipline` so health penalty and water-availability share agree. | Trough-space and flow-rate changes move both the health penalty and the water share. | The health penalty stays flat while the water share changes. |

## Re-statused prior findings

- **RF-02 — RESOLVED (source-verified + committed-artifact).** The prior High "no ration/FCR counterfactual; cold-winter lens is a `herdLens` over feed reserve + health" no longer reproduces in its lane sub-claim. `src/farmbench/validity/persona-lanes.ts:41,42` declares `v6-ration-fcr-farmer`; `runner/lifecycle-drivers-environmental.ts:1746` spreads it; `runner/scenario-library.ts:847-853` runs it; `lat.md/v6-remediation.md:19-23` documents it. Caveat (not a finding): the lane is `proxy:true`, injects a fixed-value `CF-PERSONA-LOT`, runs only `end_phase`, and is 90 days (`persona-lanes.ts:20,131,146`); it does not price ration scoring or heat adjustment.
- **RF-03/04/05 — STILL OPEN (source-verified).** Hardcoded ingredient strings, no FCR caller and species-key divergence all re-read at `b170effb`.
- **RF-07 — NARROWED (source-verified).** `sizeWater` is live in `livestock-tick-helpers.ts:187`; residual flat penalty only.
- **RF-01/06 — CLOSED (re-verified).** Lot debits and mineral dosing are live.

## Now-fixed / re-verified items

- **RF-01 — FIXED (source-verified).** `feedLivestock` debits each `consumedComponents` lot with integer-share allocation and rejects short lots with `INSUFFICIENT_INVENTORY`.
- **RF-06 — FIXED (source-verified).** `mineralBalancingDose` has live callers in `livestock-nutrition.ts` and registry follow-ups.
- **RF-07 — NARROWED (source-verified).** `sizeWater` affects `waterAvailability` through `sizingShare`; the flat `+0.5` trough penalty is an additional penalty, not the sole water path.
- **Bunk space — FIXED (source-verified).** `assessBunkSpace` is consumed in `herdDiscipline` (`livestock-husbandry.ts:505`).

## Severity counts

| Severity | Count |
|---|---|
| Critical | 0 |
| High | 0 |
| Medium | 0 |
| Low | 4 |
