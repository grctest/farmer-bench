# Findings and fixes - soil class ceiling stones

Ranked Critical / High / Medium / Low. Every finding is source-verified at file:line.
No runtime probe was authorized, so no finding is runtime-probed.

Counts: Critical 0, High 1, Medium 2, Low 3.

## SOC-01 - Zoned planting bypasses the soil-class yield ceiling

- Severity: High
- Evidence class: source-verified
- Where: `src/farmbench/engine/crop-zones.ts:502` (`yieldPotential({ soilClassMultiplier: 1 })`),
  `:516` and `:559` (`soilClassMultiplier: 1` on the stand); no zone-commit path re-applies it
  (`src/farmbench/engine/crop-zone-commit.ts`, `src/farmbench/engine/scheduler/zone-commit.ts`).
- Why: the whole-field path applies the class ceiling through
  `soilClassYieldMultiplier(field.soilClass)` (`src/farmbench/engine/crop-completion.ts:808`,
  `:1037`), but a zone-planted stand is hardcoded to 1. Every opening field has zones and
  `plant_field` accepts `zoneId`/`zones[]`, so an agent can erase the persona's "ceiling no
  management can erase" by planting per zone. The persisted stand then reports
  `soilClassMultiplier: 1` and the invariant accepts it.
- Exact fix: pass `field.soilClass` into `plantZone` and use
  `soilClassYieldMultiplier(soilClass)` for both `yieldPotential` and `createCropStand` at
  `crop-zones.ts:502`-`559`, as the whole-field path does.
- Regression, positive: a zone-planted stand on class C carries 0.72, equal to a whole-field
  stand on the same field.
- Regression, negative: zone yield-potential ordering and class-neutral fields keep their
  current values and hashes.

## SOC-02 - Observation publishes bare lime status, not the stale-lime drag

- Severity: Medium
- Evidence class: source-verified
- Where: `src/farmbench/engine/observe-views.ts:3029`-`3031` (`limeStatus` only);
  settlement at `crop-completion-harvest.ts:707`-`730`, `soil-grading.ts:557`.
- Why: the 3% stale-lime drag settles at harvest, but the only agent-facing place to see staleness is `get_soil_report`; the main observation/briefing shows the raw status. An agent can lock a crop plan without learning its lime is stale.
- Exact fix: project `limeStaleStatus(...)` (reason, seasons, drag retained, enabling tool
  `soil_test`) into `projectFieldBlocks` beside `limeStatus`.

## SOC-03 - The persona lens never exercises class ceiling or stale lime

- Severity: Medium
- Evidence class: source-verified
- Where: `src/farmbench/runner/lifecycle-drivers-environmental.ts:817`-`822`.
- Why: `soil-class-ceiling-stones-farmer` is a `fieldLens` over `field.stoneLoad + soil N`
  with arms `clean`/`stony`. Stones are covered, but the class ceiling and lime - the two
  levers the persona names first - are not priced by any published artifact.
- Exact fix: add class-A-versus-class-C and stale-versus-fresh-lime lenses on fixed seeds, or
  mark the uncovered levers unmeasured in the lens metadata.

## SOC-04 - Unknown soil class silently returns a neutral ceiling

- Severity: Low
- Evidence class: source-verified
- Where: `src/farmbench/engine/soil-grading.ts:83`-`88`.
- Why: any non-catalog class string yields 1, so a corrupt or misspelled field class removes the ceiling with no warning. Parcel classes are closed elsewhere, but the helper itself does not fail closed.
- Exact fix: throw or emit a fallback warning for a non-empty unknown class; keep
  `undefined` neutral.

## SOC-05 - Harvest explain cannot show the class component

- Severity: Low
- Evidence class: source-verified
- Where: `src/farmbench/engine/crop-completion-harvest.ts:700` (`soilClass: undefined`).
- Why: passing undefined avoids double counting (correct), but the harvest explain/quality split then reports no class term even though the stand carries `soilClassMultiplier`. An agent cannot attribute the ceiling at harvest.
- Exact fix: include `stand.soilClassMultiplier` as an informational (non-multiplying) field in the explain block while keeping `soilClass: undefined` for pricing.

## SOC-06 - No evidence that grading-aware management pays

- Severity: Low
- Evidence class: source-verified
- Where: `README.md:3` (all published seeds unprofitable); no class/lime lens (SOC-03).
- Why: the persona's profit claim is unmeasured and the benchmark is not a playability proof.
- Exact fix: add the paired lenses above and publish their NAV deltas; if the delta is not positive, state that in the band metadata.

Positive regression: a grading-aware strategy is either evidenced as paying or explicitly refuted.

Negative regression: existing reference attempts and hashes are unchanged.
