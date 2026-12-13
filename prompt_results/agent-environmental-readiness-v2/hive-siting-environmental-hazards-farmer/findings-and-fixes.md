# Findings and fixes - hive-siting-environmental-hazards farmer

Severity is judged for an AI agent playing a 365-day season through the public tools: can it perceive the hazard, choose a site, and be rewarded for the choice?

Counts: Critical 0, High 2, Medium 7, Low 4.

| Id | Severity | Summary |
|---|---|---|
| HS-01 | High | `manage_bees place` does not persist the chosen site as seam `siteKind` (unless briefed) |
| HS-02 | High | No 365-day fixed-seed siting profit comparison; the persona lens is a static lot rewrite |
| HS-03 | Medium | `assess_hive_siting` advertises `site` but reads `siteKind`; unknown kinds silently score `SITING_OK` |
| HS-04 | Medium | Hazard inputs are caller labels, never validated against persisted landscape |
| HS-05 | Medium | Two disagreeing drift models; persisted `driftExposureFactor` is the roll's, not the assessment's |
| HS-06 | Medium | Hazards are bounded debuffs: no mortality, no occupancy/season gate, `allowed` always true, herd debit farm-wide |
| HS-07 | Medium | Neighbour-distance default differs between tick (0 km -> max hazard) and tool (5 km -> 0.2) |
| HS-08 | Medium | Hazard magnitudes are uncalibrated provisional constants; catalog provenance is estimate/low |
| HS-09 | Medium | No siting code reaches observation or `get_apiary_quality`; only a numeric factor |
| HS-10 | Medium | `reposition` cannot target `stock_route`/`water_point` and overwrites a briefed site kind |
| HS-11 | Low | Hazard notice duplicated 4x/day with one id; sprayer route coded `HIVE_STOCK_HAZARD` |
| HS-12 | Low | Hive placement near sensitive neighbours does not move neighbour standing |
| HS-13 | Low | An unbriefed first `place` is priced as an unplanned hive move (-3 health) |

## HS-01 - `manage_bees place` does not persist the chosen site

- **Evidence class:** source-verified.
- **Location:** `src/farmbench/tools/livestock/registry-livestock-bees-actions.ts:90-292`; the seam is upserted only from a briefing/move plan at lines 217-224 while `placement` is written at 205-216. Consumption: `src/farmbench/engine/bees.ts:1195-1202`.
- **Why it matters:** `assessHiveSiting` runs on `seam.siteKind`. A plain `place` (site only) leaves the seam absent, so no hazard, no health cost, no notice and no siting alert - even at `spray_adjacent`. The fallback at `bees.ts:1258-1259` only covers spray-adjacent and only while a spray order yields `driftExposure > 0`. A stale seam kind can also survive a later placement.
- **Exact fix:** build the seam patch on `place` exactly as `reposition` does: `siteKind: briefing.seam?.siteKind ?? site` (mapped into `HIVE_SITE_KINDS`) merged with `briefing.seam` and `seamFromPlan`, then `upsertApiarySeam`; include `assessHiveSiting(...)` in the result data.
- **Positive regression:** place at `spray_adjacent` with no briefing, tick once, `sitingHazardFactor > 0` and a `HIVE_STOCK_HAZARD` notice; `get_apiary_quality` reports a non-zero `sitingHazardFactor`.
- **Negative regression:** place at `yard`; the seam is `yard`, the hazard is 0 and no notice is filed.

## HS-02 - No 365-day siting profit comparison

- **Evidence class:** source-verified absence plus committed artifact.
- **Location:** `src/farmbench/runner/lifecycle-drivers-environmental.ts:974-981` (static `lotLens`); `src/farmbench/runner/scenario-library.ts:119-126` and `src/farmbench/runner/lifecycle-drivers.ts:921-927` (14-day inspect-only apiary scenario); `docs/reference/scripted-year-baseline.json` has no apiary keys.
- **Why it matters:** the question "does a fixed-seed year reward careful siting" cannot be answered; the hazard's economic levers are real but unmeasured.
- **Exact fix:** add a fixed-seed 365-day driver that establishes colonies, sites them at hazard vs safe kinds, harvests and sells, and asserts a signed NAV gap and relocation payback; publish the artifact beside the scripted-year baseline. Replace this persona's lot lens with a state transform that sets `apiarySeams[].siteKind` and `sitingHazardFactor`.

## HS-03 - `assess_hive_siting` argument mismatch and no kind validation

- **Evidence class:** source-verified.
- **Location:** `src/farmbench/tools/registry/quotes.ts:1164-1196` (reads `siteKind`/`site_kind` at 1176, no validation); `assessHiveSiting` default branch `src/farmbench/engine/apiary-quality.ts:792-801`; `HIVE_SITE_CONSTRAINTS` at 655-661.
- **Why it matters:** `site` is a shared provider-vocabulary key (`COMMON_TOOL_ARG_KEYS`, `src/farmbench/tools/input-schema-fallbacks.ts`), so an agent may naturally pass `site: 'stock_route'` and receive a `SITING_OK` assessment for `yard` with no warning. A typo (`stock-route`) is also silently safe.
- **Exact fix:** `stringArgAny(input, 'siteKind', 'site_kind', 'site')`; reject values not in `HIVE_SITE_CONSTRAINTS` with `VALIDATION_ERROR` and `{ allowed }`; add `siteKind` to the tool's fallback inventory so the documented spelling is first-class.

## HS-04 - Hazard inputs are caller labels, not landscape truth

- **Evidence class:** source-verified.
- **Location:** `src/farmbench/tools/livestock/registry-apiary-upkeep.ts:33-93` (seam from `siteKind`, `waterCheckPassed`, `standId`), `:398` (`waterCheckPassed: true` on stand upkeep); `src/farmbench/engine/apiary-quality.ts:608-632` (`apiaryGeographyFromLandscape`). `waterSetbackGate` (`src/farmbench/engine/community.ts:742-772`) is called only by `get_drift_risk` (`src/farmbench/tools/registry/community.ts:1912`).
- **Why it matters:** the agent asserts its own hazard. There is no stock-route entity in state and water features (`PaddockState.waterId`, `field.distanceToWaterM`) are never consulted, so the siting score measures a claim, not the farm.
- **Exact fix:** derive the water hazard from `waterSetbackGate(state, fieldId)` and paddock troughs; reject or downgrade a claimed `water_point` inside the 30 m setback; document `stock_route` as a claimed label until a lane entity exists.

## HS-05 - Two disagreeing drift models

- **Evidence class:** source-verified.
- **Location:** model A `src/farmbench/engine/apiary-quality.ts:787,814-821` (published only); model B `src/farmbench/engine/bees.ts:197-262` used by the roll at `:1210-1246`; persisted at `:1528-1529`; reads recompute A at `src/farmbench/engine/observe-views.ts:3722-3737` and `src/farmbench/tools/registry/foundation.ts:867-870`.
- **Why it matters:** the number an agent reads (`driftExposureFactor`) can disagree with the probability that actually damages the colony, and it is 0 whenever no spray is active even at a spray-adjacent site.
- **Exact fix:** pass A as `severity` into B (`bees.ts:213`) or remove A and publish B as the single authority; key the standoff on `seam.siteKind`.

## HS-06 - Hazards are bounded debuffs

- **Evidence class:** source-verified.
- **Location:** `src/farmbench/engine/apiary-quality.ts:750-802` (`allowed: true` everywhere); `src/farmbench/engine/bees.ts:1308-1328` (flow), `:1355-1369` (health), `:1950-1966` (every herd).
- **Why it matters:** no site can kill a colony or block placement, penalties apply every tick with no season or livestock gate, and one route stings every herd. The "lethal" framing overstates the mechanic.
- **Exact fix:** add an extreme-hazard mortality path or rename the hazard; gate on season/occupancy; scope the herd debit to the herd on the route's paddock.

## HS-07 - Neighbour default mismatch

- **Evidence class:** source-verified.
- **Location:** `src/farmbench/engine/apiary-quality.ts:754-755,804-812`; `src/farmbench/engine/bees.ts:1196-1202`; `src/farmbench/tools/registry/quotes.ts:1177-1183`.
- **Why it matters:** with no sensitive neighbour the tick scores proximity 1 (hazard 0.25) while the tool scores 0.2 (hazard 0.05) - a 5x divergence for the same site.
- **Exact fix:** pass `nearestNeighbour?.distanceKm` and apply one documented default inside `assessHiveSiting` (e.g. clamp to the drift-adjacent radius), so both paths agree.

## HS-08 - Uncalibrated hazard magnitudes

- **Evidence class:** source-verified plus committed artifact.
- **Location:** `src/farmbench/engine/apiary-quality.ts:750-802`; `src/farmbench/catalog/data/apiary/apiary.json` (`provenance: estimate, confidence: low`).
- **Why it matters:** 0.25/0.2/0.15 and 1.5/1/0.6/0.375 have no source note; the only test asserts `> 0`.
- **Exact fix:** publish a calibration table with the constants and a source note; add a test pinning stock >= water > sprayer and monotonicity in neighbour distance.

## HS-09 - No siting code in readouts

- **Evidence class:** source-verified.
- **Location:** `src/farmbench/tools/registry/foundation.ts:866`; `src/farmbench/engine/observe-views.ts:3757-3759`; alert `src/farmbench/engine/bees.ts:913-921`.
- **Why it matters:** the agent sees a percentage but not whether it is stock, water or sprayer - the action differs (fence, water, spray coordination).
- **Exact fix:** derive and publish `sitingCode` from the seam kind in the apiary observation row and `get_apiary_quality`.

## HS-10 - `reposition` cannot express the hazard kinds

- **Evidence class:** source-verified.
- **Location:** `src/farmbench/tools/livestock/registry-livestock-bees-actions.ts:1235-1262`; `isApiaryPlacement` `src/farmbench/engine/bees.ts:191-195`; `HIVE_SITE_KINDS` `src/farmbench/engine/state/foundation-seams.ts:116-124`.
- **Why it matters:** three placement values vs five site kinds; a briefed `siteKind` is overwritten by `site`, so a move can never enter a hazardous site (only a `place` briefing can), which blocks auditing the hazard-clearing and hazard-entering paths symmetrically.
- **Exact fix:** accept `HIVE_SITE_CONSTRAINTS` as `site` (or read the briefed `siteKind` before the override) and document the allowed values in the tool description.

## HS-11 - Duplicated, mislabelled hazard notices

- **Evidence class:** source-verified.
- **Location:** `src/farmbench/engine/bees.ts:1371-1384` (id has no uniqueness helper; emitted every tick) and `:1975`; code mapping 1378-1381.
- **Why it matters:** four identical notice ids per day bloat state and the observation notice slice, and a sprayer-route hazard is reported as a stock hazard.
- **Exact fix:** emit once per day with `uniqueNoticeId`, and add a `HIVE_SPRAYER_HAZARD` code for the `SITING_SPRAYER_ROUTE` branch.

## HS-12 - Placement does not affect neighbour standing

- **Evidence class:** source-verified.
- **Location:** `src/farmbench/engine/bees.ts:1930-1945` (standing moves only from spray fallout); `src/farmbench/engine/community.ts:945-963`.
- **Why it matters:** an agent can park hives beside a sensitive neighbour with no social consequence, unlike spray drift.
- **Exact fix:** file a neighbour complaint (bounded) when a hazardous site is within the drift-adjacent radius, mirroring the spray path.

## HS-13 - Unbriefed first placement pays move stress

- **Evidence class:** source-verified.
- **Location:** `src/farmbench/tools/livestock/registry-livestock-bees-actions.ts:140-145,254-270`; `src/farmbench/engine/bees.ts:582-605`.
- **Why it matters:** a fresh set-down loses 3 health unless the agent also passes a briefing field, which is not documented in the tool description.
- **Exact fix:** treat the initial placement (no prior `placementConfigured`) as planned, or document the briefing requirement in the `manage_bees` description.
