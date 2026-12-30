# Findings and fixes

Re-derived on 2026-12-28 from the current tree and a fixed-seed (`--seed 1`) runtime probe covering `assess_hive_siting`, `manage_bees` establish/place/reposition/harvest, `get_apiary_quality`, `get_field_status`, `get_observation`, `createApiarySystem` and `sell_product`.

Evidence classes: `runtime-probed`, `source-verified`, `doc-verified`.

## What works

- `assessHiveSiting` computes distinct `SITING_STOCK_HAZARD`, `SITING_WATER_HAZARD` and `SITING_SPRAYER_ROUTE` penalties and applies them to colony health, herd health, honey flow and hive value.
- `nearestSensitiveNeighbour` feeds the hazard proximity; hazard size falls with distance from the nearest exposed neighbour.
- A stock-route hazard is real and observable (`sitingHazardFactor` 0.23, `HIVE_STOCK_HAZARD` notice, 365-day honey −23%, hive value −20%).
- `reposition site='yard'` clears the hazard on the next tick and charges a real relocation cost (1,084 c and 3 health for 0.5 km).
- `driftDepositionFactor` varies with wind, distance, bearing and buffer; placement exposure varies from 0.392 (yard) to 0.935 (spray-adjacent) on a windy day; drift poisons colonies and drops neighbour standing.
- Harvest converts colony honey to a graded lot (13 lb / 5,850 c yard vs 10 lb / 4,500 c stock route).

## Severity-ranked findings

| ID | Severity | Finding | Evidence |
|---|---|---|---|
| HS-01 | High | `manage_bees place` never writes `siteKind`; the siting model is skipped for normal placements | `runtime-probed` |
| HS-02 | High | `assess_hive_siting` rejects `siteKind`/`neighbourDistanceKm` at the dispatcher | `runtime-probed` |
| HS-03 | High | Harvested honey has no traceability origin; `sell_product` refuses it | `runtime-probed` |
| HS-04 | Medium | Drift exposure magnitude is not priced into the drift roll or health loss | `runtime-probed` |
| HS-05 | Medium | Siting health hazard is neutralised by +1/tick recovery; not lethal | `runtime-probed` |
| HS-06 | Medium | Siting hazard inputs are caller labels, not landscape truth | `source-verified` |
| HS-07 | Medium | Hazard magnitudes are uncalibrated and scaled by neighbour proximity | `runtime-probed` |
| HS-08 | Medium | No real 365-day siting profit lens; the registered lens is a synthetic lot patch | `source-verified` |
| HS-09 | Medium | Water-point hazard is not connected to water state; the water setback gate is unused by apiaries | `runtime-probed` |
| HS-10 | Low | Candidate site scores are not observable before placement | `runtime-probed` |
| HS-11 | Low | `place`/`reposition` `site` vs `siteKind` asymmetry | `runtime-probed` |
| HS-12 | Low | Siting hazards never affect neighbour standing | `runtime-probed` |

---

### HS-01 (High) — `manage_bees place` never writes `siteKind`

**Evidence (`runtime-probed`, seed 1).** `place colonyId=B-001 site='spray_adjacent'` returns `OK` with no `apiarySeams` entry; after one day `sitingHazardFactor` is 0. `place ... site='yard', siteKind='stock_route'` writes the seam and produces hazard 0.23 next tick. `place ... siteKind='stock_route'` without `site` is rejected.

**Where.** `src/farmbench/tools/livestock/registry-livestock-bees-actions.ts#manageBeesPlace` computes `site`, sets `apiary[colonyIndex].placement = site`, then upserts the seam only from `briefing.seam` / `seamFromPlan`; `site` is never copied to `seam.siteKind`. Settlement only calls `assessHiveSiting` when `seam.siteKind !== undefined` (`src/farmbench/engine/bees.ts:1280`). The fallback `entry.placement === 'spray_adjacent' ? 0.15 * driftExposure : 0` (`bees.ts:1340`) is zero unless a spray order is active.

**Fix.**
- In `manageBeesPlace`, after resolving `site`, always upsert a seam with `siteKind: site` (merging the briefing seam), so every placement carries a siting kind.
- Optionally in `bees.ts:1280`, fall back to `assessHiveSiting(entry.placement, ...)` when the seam has no `siteKind`.
- Add a dispatcher regression: `place site='spray_adjacent'` → next-tick `sitingHazardFactor > 0` (and a `SITING_SPRAYER_ROUTE` when a spray order exists).

---

### HS-02 (High) — `assess_hive_siting` rejects its documented arguments

**Evidence (`runtime-probed`, seed 1).** `assess_hive_siting {}` → `OK` (`siteKind: 'yard'`). `assess_hive_siting {siteKind: 'spray_adjacent'}` → `VALIDATION_ERROR: must NOT have additional properties`. `{siteKind, neighbourDistanceKm}` → two issues. The exported schema's `properties` contains only unrelated fallback keys (`colony_id`, `days`, `guardianHerdId`, …) and no `siteKind`/`site_kind`/`neighbourDistanceKm`.

**Where.** `src/farmbench/tools/registry/quotes.ts#assessHiveSitingTool` (line 1220) declares no `inputSchema`; `src/farmbench/tools/input-schema-fallbacks.json` has no `assess_hive_siting` entry, so `fallbackArgKeysFor` returns `['action']` plus shared fallback keys. The handler (`quotes.ts:1232-1240`) already reads `siteKind`/`site_kind` and `neighbourDistanceKm`/`distanceKm`.

**Fix.**
- Add an explicit `inputSchema` to `assessHiveSitingTool`:
  `siteKind` / `site_kind` (string enum `HIVE_SITE_KINDS`), `neighbourDistanceKm` / `distanceKm` (number ≥ 0).
- Or add `assess_hive_siting` to `TOOL_ARG_KEYS_BY_NAME` in `src/farmbench/tools/input-schema-fallbacks.json` and regenerate the JSON.
- Add a dispatcher test asserting candidate arguments are accepted.

---

### HS-03 (High) — Harvested honey is untraceable and cannot be sold

**Evidence (`runtime-probed`, seed 1).** Day 180 evening: `manage_bees harvest` → `OK`, lot `HNY-0-180-evening-238` (13 lb, 5,850 c, grade B). `sell_product {product: 'honey_extracted', quantity: 13}` → `TRACEABILITY_INCOMPLETE` (`enablingTool: 'manage_livestock action:inspect'`, `lotIds: [HNY-0-180-evening-238]`).

**Where.** `src/farmbench/tools/livestock/registry-apiary-harvest.ts#harvestApiaryHoney` (lot block around line 353-366) builds the lot without `origin`/`seedLotId`/`harvestReport`. `src/farmbench/engine/food-safety.ts#traceabilityComplete` requires one of those; `src/farmbench/tools/livestock/registry-livestock-sales.ts:852-866` enforces it for residue-tested products (`honey_extracted` is in `RESIDUE_TESTED_PRODUCTS`). The unit test `tests/unit/runner/apiary-tools.test.ts:45-70` injects `origin: { herdId: 'H-001', day: 1, yearIndex: 0 }` by hand, masking the production gap.

**Fix.**
- In `harvestApiaryHoney`, stamp provenance on the lot, e.g. `origin: { apiaryId: colonyId, day: state.clock.day, yearIndex: state.clock.yearIndex }`.
- Extend `traceabilityComplete` in `src/farmbench/engine/food-safety.ts` to accept `origin.apiaryId` (or set `origin.herdId` to an apiary-scoped id).
- Update `tests/unit/runner/apiary-tools.test.ts` to sell the un-patched harvest lot.

---

### HS-04 (Medium) — Drift exposure magnitude is not priced

**Evidence (`runtime-probed`, seed 1, day 118).** Placement exposure was 0.392 (yard), 0.759 (near_bloom), 0.935 (spray_adjacent), but with `spray_drift_exposure_probability = 1` all three lost the same health (80 → 76) and standing (50 → 38).

**Where.** `src/farmbench/engine/bees.ts:1305-1335` — `driftProbability = rules.spray_drift_exposure_probability` (constant) and `driftHealthLoss = rules.spray_drift_health_loss_points` (fixed); `driftExposure` is used only as a `> 0` gate. `driftExposureForPlacement` (`apiary-quality.ts#driftExposureForPlacement`) is display-only.

**Fix.** In `bees.ts`, scale the probability and/or damage by `driftExposure` (e.g. `driftProbability * driftExposure` and `driftHealthLoss * (0.5 + 0.5 * driftExposure)`), and add a unit test that a yard site suffers less than a spray-adjacent site on the same seeded day.

---

### HS-05 (Medium) — Siting health hazard is neutralised by recovery

**Evidence (`runtime-probed`, 365-day sim).** Stock route ends at 99.13 health vs 99.50 for yard (difference 0.37) despite `colonyHealthPerDay: 1.5`.

**Where.** `src/farmbench/engine/bees.ts:453-455` (`updateColony` recovers +1 health per tick when mites are below threshold, i.e. +4/day); `bees.ts:1460-1478` debits `siting.colonyHealthPerDay / 4` (≤ 0.375/tick).

**Fix.** Make the siting health debit additive to recovery (e.g. apply it after the recovery cap or subtract from the recovery gain), or add a sustained-hazard mortality band. Re-calibrate so a season on a stock route is visibly unhealthy.

---

### HS-06 (Medium) — Siting hazard inputs are caller labels

**Evidence (`source-verified`).** `siteKind` is supplied by the caller (`parseHiveBriefing` validates it against `HIVE_SITE_KINDS` but derives nothing); `waterCheckPassed` and `standPlanId` are caller booleans/ids; `apiaryGeographyFromLandscape` maps a boolean `waterCheckPassed` to `waterDistanceKm: 0`. Nothing reads field features, water bodies, lanes or active spray orders to decide the site kind.

**Where.** `src/farmbench/tools/livestock/registry-apiary-upkeep.ts#parseHiveBriefing`; `src/farmbench/engine/apiary-quality.ts#apiaryGeographyFromLandscape`.

**Fix.** Derive `siteKind` from persisted state (e.g. `field.distanceToWaterM` for `water_point`, active spray orders or a sprayer route for `spray_adjacent`, pasture/stock features for `stock_route`) or require a `fieldId` and resolve the hazard from that field.

---

### HS-07 (Medium) — Hazard magnitudes are uncalibrated and scaled by neighbour proximity

**Evidence (`runtime-probed` engine inputs).** Hazard = `0.25 × clamp(1 − d/5, 0.2, 1)` (stock), `0.20 × …` (water), `0.15 × …` (spray). At 0.4 km: 0.23 / 0.184 / 0.138; at 10 km: 0.05 / 0.04 / 0.03. Health/day 1.5 / 1.5 / 0.375, herd 1.0 / 0.6 / 0. No calibration metadata exists (`provenance` is absent for these constants).

**Where.** `src/farmbench/engine/apiary-quality.ts#assessHiveSiting` (lines 882-930), `#neighbourProximity`.

**Fix.** Publish calibrated constants with provenance; scale stock/water hazards by a traffic/water-feature factor instead of neighbour distance; add invariants pinning the ranges.

---

### HS-08 (Medium) — No real 365-day siting profit lens

**Evidence (`source-verified`).** `src/farmbench/runner/lifecycle-drivers-environmental.ts:979-988` registers `hive-siting-environmental-hazards-farmer` as a `lotLens(...)` — a state patch that sets a synthetic honey lot to 100,000 c (safe) vs 25,000 c (hazard). `src/farmbench/runner/lifecycle-drivers.ts:919` (`apiary_season_loop`) only calls `manage_bees inspect`. No fixed-seed driver or reference compares a sited year across sites.

**Fix.** Add a real siting counterfactual driver in `lifecycle-drivers-environmental.ts` that establishes, places (yard vs stock_route), runs 365 days, and compares NAV; add a reference entry to `docs/reference/scripted-year-baseline.json`.

---

### HS-09 (Medium) — Water-point hazard is not connected to water state

**Evidence (`runtime-probed`).** `waterSetbackGate(state, 'F-001')` → 400 m vs 30 m, no violation; it is a field spray rule and is never read by apiary siting. `SITING_WATER_HAZARD` only fires if the caller passes `siteKind: 'water_point'`.

**Where.** `src/farmbench/engine/apiary-quality.ts#assessHiveSiting` (`water_point` branch); `src/farmbench/engine/community.ts#waterSetbackGate`; `src/farmbench/engine/water-rights.ts#fieldSetbackDistancesFromFeatures`.

**Fix.** In the siting path, resolve a candidate's distance to water from the field (`field.distanceToWaterM`) or the creek neighbour and flag `SITING_WATER_HAZARD` when inside a published apiary buffer; surface `waterSetbackGate` on `get_field_status`.

---

### HS-10 (Low) — Candidate site scores are not observable before placement

**Evidence (`runtime-probed`).** Fresh farm: `get_apiary_quality` → `colonies: []`; `get_observation` has no apiary section; `get_field_status` has only `driftGeometry` and `nectarWindow`. The only pre-placement scorer is `assess_hive_siting`, which is argument-blocked (HS-02). After placement the readout shows only `sitingHazardFactor` and an alert; no `siteKind`/`SITING_*` code.

**Fix.** Fix HS-02 and add a candidate-siting block to `get_apiary_quality` / `get_field_status`, plus `siteKind` and `sitingCode` on the `ApiaryObservation` row (`src/farmbench/engine/observe.ts`).

---

### HS-11 (Low) — `place`/`reposition` `site` vs `siteKind` asymmetry

**Evidence (`runtime-probed`).** `site` accepts only `yard | near_bloom | spray_adjacent`; `siteKind` accepts all five `HIVE_SITE_KINDS`. `reposition` forces `targetSeam.siteKind = site` and ignores a briefing `siteKind`.

**Where.** `src/farmbench/engine/bees.ts#isApiaryPlacement`; `src/farmbench/tools/livestock/registry-livestock-bees-actions.ts#manageBeesReposition`.

**Fix.** Accept `HIVE_SITE_KINDS` on `site` (with placement factor 1 for hazard kinds), or collapse the two into one argument; on reposition use `siteKind ?? site`.

---

### HS-12 (Low) — Siting hazards never affect neighbour standing

**Evidence (`runtime-probed`).** A stock-route placement produces `HIVE_STOCK_HAZARD` and zero neighbour standing change; only drift (a spray event) moves standing (50 → 38).

**Where.** `src/farmbench/engine/bees.ts:1476-1505` (herd hazard + notice; no complaint), `src/farmbench/engine/community.ts#recordDriftComplaint`.

**Fix.** If the design intends stock-route/water-point complaints, record a `recordNeighbourComplaint` with the relevant `COMMUNITY_COMPLAINT_KINDS` (e.g. `trespass`/`noise`/`runoff`) or document explicitly that siting only changes the colony, not standing.

## Implementation status (2026-12-30)

| ID | Severity | Status | Files/symbols | Targeted test evidence |
|---|---|---|---|---|
| HS-01 | High | Implemented and verified | `registry-livestock-bees-actions.ts#manageBeesPlace` always upserts a `siteKind` seam; `apiary-quality.ts#hiveSitingLandscape` resolves the hazard from placement/seam | `tests/unit/engine/hive-siting-environmental-readiness.test.ts` — place writes `siteKind`, hazard lands next tick |
| HS-02 | High | Implemented and verified | `tools/registry/quotes.ts#assessHiveSitingTool` explicit `inputSchema` accepts `siteKind`/`site_kind`/`neighbourDistanceKm`/`distanceKm` | same file — `assess_hive_siting` accepts candidate arguments |
| HS-03 | High | Implemented and verified | `registry-apiary-harvest.ts#harvestApiaryHoney` stamps `origin.apiaryId`; `food-safety.ts#traceabilityComplete` accepts `origin.apiaryId`; `tests/unit/runner/apiary-tools.test.ts` sells the unpatched lot | `tests/unit/runner/apiary-tools.test.ts` harvest/sale test passes |
| HS-04 | Medium | Implemented and verified | `bees.ts` drift health loss scales by `0.5 + 0.5 * driftExposure` | same new test — yard retains more health than spray-adjacent |
| HS-05 | Medium | Implemented and verified | `bees.ts#updateColony` accepts `sitingHealthPerDay` and offsets the +1/tick recovery | same new test — stock route health declines beyond yard |
| HS-06 | Medium | Implemented and verified | `apiary-quality.ts#hiveSitingLandscape` derives site kind from active spray orders, `distanceToWaterM` buffer and pasture acreage | same new test — landscape derives `water_point` / `spray_adjacent` |
| HS-07 | Medium | Implemented and verified | `apiary-quality.ts#CALIBRATED_HIVE_SITING` publishes calibrated constants/provenance; stock/water hazards use feature factors, spray keeps proximity | same new test + `bees-w7-environmental.test.ts` |
| HS-08 | Medium | Implemented and verified | `lifecycle-drivers-environmental.ts#hiveSitingLens` runs real `createApiarySystem` 365-day yard vs stock_route arms | same new test — careful NAV > control NAV |
| HS-09 | Medium | Implemented and verified | `apiary-quality.ts#hiveSitingLandscape` reads `field.distanceToWaterM`/water neighbour; `observability.ts#hiveSitingForField` surfaces `waterSetbackGate` on `get_field_status` | same new test — `hiveSiting.waterSetback` present |
| HS-10 | Low | Implemented and verified | `foundation.ts#hiveSiteCandidates` + `get_apiary_quality.candidateSites`; `get_field_status.hiveSiting`; `observe-views.ts` + `observe.ts#ApiaryObservation` publish `siteKind`/`sitingCode`/pre-tick hazard | same new test — candidates observable before placement |
| HS-11 | Low | Implemented and verified | `registry-livestock-bees-actions.ts` accepts all `HIVE_SITE_KINDS` on `site`/`siteKind` for place and reposition via `placementForSite` | same new test — place/reposition stock_route accepted |
| HS-12 | Low | Implemented and verified | `bees.ts#createApiarySystem` files once-per-day siting complaint (trespass/runoff/drift) via `recordNeighbourComplaint` | same new test — neighbour standing drops on stock_route |

No blockers. One unrelated pre-existing failure (`apiary tools > treats mites from inventory and records forced honey residue`, apiary entry shape) was observed in the shared tree and is outside this report's scope.
