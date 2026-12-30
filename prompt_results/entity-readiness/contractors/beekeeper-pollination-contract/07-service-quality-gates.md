# 07 — Service quality and gates

## Scope

Rented colonies land on the contracted field; pollination-sensitive per-acre requirements; rented hives stop contributing on-farm; a hive shortfall reduces pollination rather than silently succeeding.

## Evidence matrix

| Element | Source symbol | Evidence class |
|---|---|---|
| Per-acre requirements | `src/farmbench/engine/pollination-crops.ts#CROP_POLLINATION`: pumpkin 1, canola 0.5, sunflower 0.5, soybean 0.25, alfalfa 0.5 | source-verified |
| Potato | `BLOOM_CROPS` includes `potato`, but `CROP_POLLINATION.potato` is absent → sensitivity 0, required 0 | source-verified |
| Seam placement at accept | `manageApiaryContracts` writes `{colonyId, fieldId}` seams for every contracted colony | source-verified |
| Effective hives on contracted field | `src/farmbench/engine/bees.ts#rentedHivesForField` (seam field match, living, health × placement) | source-verified |
| On-farm pool stops counting rented | `#effectiveHives(apiary, excluded)` with `activePollinationContractColonyIds` (agronomy ~1323) | source-verified |
| Yield factor | `#pollinationFactor`: `1 + 0.15*sensitivity*(2*coverage*forage - 1)`, clamped | source-verified |
| Coverage | `coverage = min(1, effectiveHives / (acres * required))`; shortfall reduces the factor, not silently succeeds | source-verified |
| Requirement recorded on contract | `requiredHives = ceil(acres * requiredHivesPerAcre)`, `coverageShortfall = max(0, requiredHives - hiveCount)` | source-verified |
| Settlement coverage multiplier | `createApiarySystem`: `coverage = min(1, fulfilledColonies / requiredHives)` folded into `feeFactor` | source-verified |
| Population share omission | `#rentedHivesForField` returns `healthPct/100 * placementFactor`, no `min(1, population / 20000)` | source-verified |
| Bloom-spray yield hazard | `src/farmbench/engine/crop-quality.ts#beeHazardYieldFactor` (0.88 when bloom spray + foraging colonies) wired in `crop-completion-harvest.ts` | source-verified |

## Trace

Acceptance binds the chosen colonies via `apiarySeams`. On a flowering stand, `agronomy` sums `effectiveHives(state.apiary, rentedColonyIds)` + `rentedHivesForField(state, field.id, year, day)`; only the contracted field receives the rented credit and the farm-wide pool no longer sees them. `coverage` shortfall lowers `pollinationFactor`. `pollinationHiveDeficit` publishes required-vs-effective hives.

## Verdict

**Mostly functional.** The quality/density machinery behaves as documented. Two discrepancies: (a) potato is advertised as a bloom crop but has no per-acre pollination requirement; (b) `rentedHivesForField` skips the population-share credit, so a near-empty contracted colony counts as a full hive on the field while it would count ~0 on-farm.

## Findings

- **F-06 (Low)** — potato missing from `CROP_POLLINATION` (contradicts the stated 0.5 hive/acre requirement).
- **F-07 (Medium)** — rented hive credit ignores colony population share.
