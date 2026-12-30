# Verification

Re-verified on 2026-12-29 against the current `src/`, `lat.md/`, and `docs/reference/scripted-year-baseline.json` tree. Evidence classes: `source-verified`, `artifact-derived`, and `runtime-probed`. No live model provider was invoked.

## Source symbol anchors

| Anchor | File present | Symbol present | Line | Runtime probed |
|---|---|---|---|---|
| `src/farmbench/validity/evidence.ts#buildValidityEvidence` | yes | yes | 119 | source only |
| `src/farmbench/engine/scoring.ts#scoreFarmRun` | yes | yes | 1408 | via seeded replays |
| `src/farmbench/validity/gates.ts#evaluateValidityGates` | yes | yes | 566 | yes (V5 probe) |
| `src/farmbench/validity/counterfactual.ts` | yes | n/a | — | source only |
| `src/farmbench/runner/scenario-library.ts#selectLensCounterfactualSeed` | yes | yes | 867 | derived from 3 seed replays |
| `src/farmbench/runner/scenario-library.ts#runLensCounterfactual` | yes | yes | 896 | yes (120 pairs) |
| `src/farmbench/runner/lifecycle-drivers-environmental.ts#cropTransform` | yes | yes | 313 | via replay |
| `src/farmbench/engine/realism/zone-nav.ts#zoneCropValues` | yes | yes | 17 | source only |
| `src/farmbench/validity/reference-artifact.ts#referencePolicyEvidenceFromArtifact` | yes | yes | 33 | yes (V5 probe) |
| `src/farmbench/validity/reference-sample.ts#resolveReferenceSampleGate` | yes | yes | 143 | source only |

## Source files cited

- `docs/reference/scripted-year-baseline.json` — present (120 lens entries, 3 attempts)
- `src/farmbench/validity/counterfactual.ts` — present
- `src/farmbench/validity/evidence.ts` — present
- `src/farmbench/engine/scoring.ts` — present
- `src/farmbench/validity/gates.ts` — present
- `src/farmbench/validity/reference-artifact.ts` — present
- `src/farmbench/validity/reference-sample.ts` — present
- `src/farmbench/runner/scenario-library.ts` — present
- `src/farmbench/runner/lifecycle-drivers-environmental.ts` — present
- `src/farmbench/engine/realism/zone-nav.ts` — present
- `scripts/check-reference-year.ts` — present
- `scripts/reference-year-common.ts` — present
- `tests/unit/counterfactual-harness.test.ts` — present
- `tests/unit/validity/reference-prose.test.ts` — present

## lat.md references

| Reference | Resolved |
|---|---|
| `lat.md/validity-evidence.md#Counterfactual lens harness` | yes |
| `lat.md/scoring.md#NAV and counterfactual evidence` | yes |
| `lat.md/scoring.md#Rankability and validity gates` | yes |
| `lat.md/scoring.md#NAV and outcomes` | yes |
| `lat.md/validity.md#Publication gates` | yes |
| `lat.md/validity-evidence.md#Baselines` | yes |
| `lat.md/simulation.md` | yes (phase clock, tick ordering) |

## Runtime probes executed

| Probe | Command / call | Result |
|---|---|---|
| Seed 1 season | `runScriptedFarmYears('1', 1, 'dispatcher', undefined, {allFields:true})` | completed, profit −13,109,562¢, `profitable:false`, hash `2ec0a165…` |
| Seed 2 season | same for `'2'` | **bankrupt**, profit −23,800,623¢, `profitable:false`, hash `48a17737…` |
| Seed 3 season | same for `'3'` | completed, profit −6,297,669¢, `profitable:false`, hash `f46a0f25…` |
| All 120 lens pairs | `runLensCounterfactual(lensId, '3')` per artifact id (10 worker processes) | 120 results; 120/120 careful and control hash mismatches, 85/120 delta mismatches, 12 pass flips |
| V5 publication gate | `evaluateValidityGates({v5}, {verifyReference: referencePolicyEvidenceFromArtifact})` | V5 `pass:true`, `profitable:false`, `recomputed=match` |
| Unit tests (lightweight) | `bun test tests/unit/counterfactual-harness.test.ts -t "publishes one unique spec"` / `"rejects unknown lens ids"` | 1 pass / 1 pass |
| Reference prose tests | `bun test tests/unit/validity/reference-prose.test.ts` | 8 pass, 0 fail (compares artifact to prose, not to fresh replay) |

The full `bun scripts/check-reference-year.ts` was started but not run to completion; its two computations (three seed seasons and 120 lens pairs) were reproduced directly with the same library calls over parallel worker processes. The full script would fail on the same drift recorded above.

## Summary

- Anchors checked: 10; missing: 0
- Runtime seed replays: 3/3; lens replays: 120/120
- Artifact entries compared: 3 attempts + 120 lens pairs
- `lat.md` references unresolved: 0
- Production files modified: 0

