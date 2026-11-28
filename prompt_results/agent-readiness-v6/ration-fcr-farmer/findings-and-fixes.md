# Findings and fixes — ration-and-FCR farmer

**Re-run metadata:** Re-derived by direct reads of current source at commit `b22a8a34` (2026-11-28). The prior v6 folder was committed at `265dcc16` (2026-11-27); every claimed gap was re-opened against current symbols. Prior text is retained only as **historical** lead material. No fix was applied during the audit; regression scenarios are **proposed, not executed**. Every claim is **source-verified** or **committed-artifact**; runtime behavior is **not re-probed**.

| ID | Severity | Stage | Grounded finding (current source) | Exact current source path / symbol | Evidence | Exact proposed fix | Positive regression (proposed) | Negative regression (proposed) |
|---|---|---|---|---|---|---|---|---|
| RF-02 | High (design) | 7 | No ration/FCR counterfactual; the committed cold-winter-ration lens is a `herdLens` over feed reserve + health, not feed conversion or ration scoring (source-verified + committed-artifact). | src/farmbench/runner/lifecycle-drivers-environmental.ts:811 `herdLens('livestock-cold-winter-ration-farmer',...)`; src/farmbench/engine/scoring.ts#computeNav:757 | committed-artifact + source-verified | Add a lane comparing phase-scored, heat-adjusted rations against unscored feed on a profitable seed, measuring NAV/cash with `proxy:false` where `herdDiscipline` already prices gain. | Scored-ration arm has higher gain/NAV per kg feed than the control. | Both arms settle identically because FCR is advisory-only (regression guard). |
| RF-03 | Low | 6 | `feedHazard` recognizes only four legacy ingredient strings; catalog feed SKUs report `hazardous:false, note:'Unknown ingredient'` on the ingredient-name path (source-verified). | src/farmbench/engine/livestock-depth.ts#feedHazard:208-251; lot-level path src/farmbench/engine/livestock-tick.ts:1070 | source-verified | Drive the hazard table from catalog feed profiles/product ids rather than hardcoded names; keep lot-level moisture/spoilage factors. | A catalog mold-risk SKU is flagged hazardous at the feed call. | The SKU still reports `hazardous:false`. |
| RF-04 | Low | 1,5 | `gainPerKgFeed`/`herdRationStatus` have no live caller, so FCR is invisible in observation and NAV even though `evaluateRation` reaches gain (source-verified). | src/farmbench/engine/livestock-ration.ts#gainPerKgFeed:1309, #herdRationStatus:1321; src/farmbench/engine/observe-alerts.ts#herdDecisionProjection | source-verified | Expose a state-derived FCR readout in `get_herd_status`/observation with `enablingTool:'manage_livestock action=feed'`. | Observation reports gain/kg for the current herd. | No FCR value appears in any read tool. |
| RF-05 | Low | 5 | Species keys diverge between growth and calibrated lifecycle tables (`swine`/`feedlot` vs `swine_finish`/`beef_feedlot`) (source-verified). | src/farmbench/engine/livestock-growth.ts#SPECIES_GROWTH_CURVES:63-76; src/farmbench/engine/calibrated-livestock.ts#SPECIES_LIFECYCLE_BASELINES:26-52 | source-verified | Normalize species ids through one resolver used by both tables and public helpers. | A finish pig resolves the same curve in growth and calibrated reads. | Detail-level and public reads disagree on the applicable curve. |
| RF-07 | Low (narrowed) | 3 | Bunk/water discipline retains a flat `+0.5` trough penalty in `herdDiscipline` rather than the published `sizeWater` curve, but `sizeWater` now has a separate live tick caller (source-verified). | src/farmbench/engine/livestock-husbandry.ts#herdDiscipline:483,505; src/farmbench/engine/livestock-tick-helpers.ts:187; src/farmbench/engine/livestock-ration.ts#sizeWater:410 | source-verified | Consume `sizeWater` through the same state-derived inputs in `herdDiscipline` so the health penalty and water-availability share agree. | Trough-space and flow-rate changes move both the health penalty and the water share. | The health penalty stays flat while the water share changes. |

## Re-statused prior findings

- RF-02 — STILL OPEN (source-verified + committed-artifact). No FCR lane in `V6_PERSONA_LENSES` after the 2026-11-28 commits.
- RF-03 — STILL OPEN (source-verified). Hardcoded ingredient strings retained in `livestock-depth.ts:222-251`.
- RF-04 — STILL OPEN (source-verified). No callers of `gainPerKgFeed`/`herdRationStatus` outside their defining file.
- RF-05 — STILL OPEN (source-verified). Key divergence confirmed in `livestock-growth.ts:63-76` vs `calibrated-livestock.ts:26-52`.
- RF-07 — NARROWED (re-verified). `sizeWater` is live; residual flat penalty only.
- RF-01/06 — CLOSED (re-verified). Lot debits and mineral dosing are live.

## Now-fixed / re-verified items

- **RF-01 — FIXED (re-verified, source-verified).** `feedLivestock` debits each `consumedComponents` lot with integer-share allocation and rejects short lots with `INSUFFICIENT_INVENTORY` (`src/farmbench/tools/livestock/registry-livestock.ts:588-660,751,1165`).
- **RF-06 — FIXED (re-verified, source-verified).** `mineralBalancingDose` has live callers in `livestock-nutrition.ts:129` and `registry-livestock-followups.ts:656`.
- **RF-07 — NARROWED (re-verified, source-verified).** `sizeWater` now has a live caller in `src/farmbench/engine/livestock-tick-helpers.ts:187` and affects `waterAvailability` through `sizingShare`; the residual flat `+0.5` trough penalty in `herdDiscipline` (`livestock-husbandry.ts:483`) is an additional penalty, not the sole water path. Reported as narrowed Low, not the stale 'dead helper' claim.
- **Bunk space — FIXED (re-verified, source-verified).** `assessBunkSpace` is consumed in `herdDiscipline` (`livestock-husbandry.ts:505`) and discounts gain/yield.

## Severity counts

| Severity | Count |
|---|---|
| Critical | 0 |
| High | 1 |
| Medium | 0 |
| Low | 4 |
