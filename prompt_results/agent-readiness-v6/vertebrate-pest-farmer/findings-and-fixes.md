# Findings and fixes — vertebrate-pest-farmer

Current-source snapshot; fixes and regressions are proposed, not applied or executed. Every claimed gap was re-verified against current source.

| ID | Severity | Stage | Grounded finding (source-verified) | Current source path / symbol | Proposed fix | Positive regression (proposed) | Negative regression (proposed) |
|---|---|---|---|---|---|---|---|
| M-62-1 | Medium | 2, 5 | `recordWildlifeObservation` creates `field.wildlife`, and `wildlifeFieldFactor` returns 1 only when the seam is absent. Once an agent pays to scout, seeded `wildlifePressure` damage reduces crop quality/yield on vulnerable days even with no control installed. The tool description now discloses activation, but a paid information action still changes production and the hidden pressure driving the loss is not exposed. | src/farmbench/engine/wildlife.ts#recordWildlifeObservation#wildlifeFieldFactor#wildlifePressure; src/farmbench/tools/registry/wildlife.ts#scout_wildlife; src/farmbench/engine/agronomy.ts#createAgronomySystem | Gate damage on an installed, efficacious control (leave observation-only fields neutral), or publish an explicit bounded estimated damage derived from the fresh noisy observation and keep the disclosure. Preserve no-seam factor exactly 1. | Scouting without installing a control leaves yield unchanged; installing a targeted control reduces damage from the same seeded pressure. | Fields with no seam stay at factor 1; control efficacy math unchanged. |

Severity tally: Medium 1. Total 1.

## Now fixed / resolved since the prior deliverable (verified in current source)

- **M-62-2 (Medium → resolved):** the premise of an advisory-only `economicPaybackAdvisoryOnly` flag no longer holds. Current `src/farmbench/engine/wildlife.ts#wildlifeTreatmentDecision(control, observedPressure, cropValueCentsPerAcre, observations)` returns a real `treat`/`economicThreshold`/`preventableLossCentsPerAcre`/`netBenefitCentsPerAcre`. `src/farmbench/tools/registry/wildlife.ts#get_wildlife_status` now publishes `economicThreshold`, `economicPayback: decision.treat` and `netBenefitCentsPerAcre`, and `install_wildlife_control` accepts `enforcePayback` to refuse below-threshold purchases via `BELOW_ECONOMIC_THRESHOLD`.
- **Stale status pressure (prior closed):** `freshWildlifeObservation` now backs the status read instead of the latest raw observation.
- **Hidden control catalogue (prior closed):** `WILDLIFE_CONTROLS` profiles are published in observation and returned by the status read.
