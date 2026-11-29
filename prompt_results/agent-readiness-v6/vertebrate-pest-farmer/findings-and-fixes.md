# Findings and fixes — vertebrate-pest-farmer

Current-source re-audit dated 2026-11-29. Fixes and regressions are proposed, not applied or executed. All gaps were re-verified against current source.

## Still open

| ID | Severity | Stage | Grounded finding (source-verified) | Current source / symbol | Proposed fix | Positive regression | Negative regression |
|---|---|---|---|---|---|---|---|
| M-62-1 | Medium | 2, 5 | `recordWildlifeObservation` creates `field.wildlife` (`wildlife.ts:725-745`) and `wildlifeFieldFactor` returns 1 only when the seam is absent (`wildlife.ts:470-472`). Once an agent pays to scout, seeded `wildlifePressure` damage (above `economicThresholdForSpecies`, only on vulnerable days) reduces crop quality/yield even with no control installed. An all-zero observation skips seam creation, but any nonzero sighting activates hidden loss. The tool description now discloses activation, yet a paid information action still changes production and the hidden pressure driving the loss is not exposed. | `wildlife.ts#recordWildlifeObservation#wildlifeFieldFactor#wildlifePressure`; `tools/registry/wildlife.ts#scout_wildlife`; `agronomy.ts#createAgronomySystem` | Gate damage on an installed, efficacious control (leave observation-only fields neutral), or publish an explicit bounded estimated damage derived from the fresh noisy observation and keep the disclosure. Preserve no-seam factor exactly 1. | Scouting without installing a control leaves yield unchanged; installing a targeted control reduces damage from the same seeded pressure. | Fields with no seam stay at factor 1; control efficacy math unchanged. |

Severity tally: Medium 1. Total 1.

## Now fixed / resolved (verified in current source)

- **M-62-2:** `wildlifeTreatmentDecision(control, observedPressure, cropValueCentsPerAcre, observations)` returns a real `treat`/`economicThreshold`/`preventableLossCentsPerAcre`/`netBenefitCentsPerAcre`; `get_wildlife_status` publishes `economicThreshold`, `economicPayback` and `netBenefitCentsPerAcre`, and `install_wildlife_control` accepts `enforcePayback` to refuse below-threshold purchases with `BELOW_ECONOMIC_THRESHOLD`.
- **Stale status pressure:** `freshWildlifeObservation` (`wildlife.ts:490`) backs the status read instead of the latest raw observation.
- **Hidden control catalogue:** `WILDLIFE_CONTROLS` profiles are published in observation and returned by the status read.
