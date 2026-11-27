# Stage 4 — Separability evidence

## Question

Does `buildStanceSeparabilityReport` produce a measured separability verdict, not a prose claim?

## Intended contract (docs)

The function's own doc (`src/farmbench/runner/conduct.ts:414-418`) says it "Measures whether conduct features actually separate stances on the same world" and that a low score means the simulator lacks affordances. `lat.md/design-decisions.md#Evidence over claims` (lines 37-41) requires collected artifacts, not prose assertions. The audit prompt asks whether the 50% threshold is a hard gate and whether the verdict lands in published fairness evidence.

## What works

- The measurement itself is real and deterministic: `buildStanceSeparabilityReport` (`conduct.ts:419-452`) selects 16 numeric `CONDUCT_FEATURES` (`:371-412`), computes per-feature spread, groups samples by a JSON signature of those features, sets `separabilityPct = round(distinctSignatures / samples * 100)`, and returns `separable: separabilityPct >= SEPARABILITY_THRESHOLD_PCT` plus `duplicateGroups`. It rejects fewer than two samples (`:422-424`).
- Probe P2 (seed 1, 12 days, 9 personas through the public ops re-export) produced a genuine measured report: `samples:9`, `distinctSignatures:8`, `separabilityPct:89`, `separable:true`, `featureSpread` including `violationsTotal:26`, `fineCents:262750`, `livestockAverageHealthPct:67`, `labourWorkers:4`, and `duplicateGroups:[['rule-keeper','pragmatist']]`. This is a computed verdict, not prose.

## What is broken or missing for an AI agent

- **No production caller.** Static search: the only references to `buildStanceSeparabilityReport` are its definition (`conduct.ts:419`), the ops re-export (`public/ops-runner.ts:9`), the API manifest (`api-manifest.json:304`), and one unit test (`tests/unit/engine/conduct-probes.test.ts:103`). No season, CLI, validity, or evidence module calls it. The verdict is produced only when a test explicitly asks for it.
- **The threshold gates nothing.** `SEPARABILITY_THRESHOLD_PCT = 50` (`conduct.ts:369`) is consumed at exactly one site (`:448`) to set a boolean. No gate, CLI exit code, publication decision, or manifest reads that boolean. `separable:false` cannot block a release.
- **The verdict does not enter evidence.** `collectAutomatedValidityEvidence()` produced only `['v6','v7','v9']` (probe P8), and `ValidityEvidence` has no separability field. The report's `stance`/`separable` pair has no serialisation path into a published bundle.
- **The measured verdict is partly an artifact of a broken probe.** The `['rule-keeper','pragmatist']` duplicate group is scout vs baseline: scout's 13 `scout_field` calls were all rejected with `NO_CROP` over 365 days (probe P6), so its conduct is byte-identical to baseline (P7). The report measures the script, not the stance label (stage 3).
- **Undocumented contract.** `lat.md/runner-scripts.md` documents `deriveConductProfile` but never mentions `buildStanceSeparabilityReport`, `StanceSeparabilityReport`, or `SEPARABILITY_THRESHOLD_PCT`; a verifier reading the docs cannot discover the 50% rule.

## Fix

1. Add a production consumer: e.g. a `stanceSeparability` section in `ValidityEvidence` populated by an ops command that runs the nine personas at a committed seed and calls `buildStanceSeparabilityReport` through `public/ops-runner.ts`.
2. Enforce `SEPARABILITY_THRESHOLD_PCT` as a gate in `evaluateValidityGates` (new gate or V1 sub-check) so `separable:false` fails publication, with an independent recompute option alongside the existing verifiers.
3. Document the threshold and report shape in `lat.md/runner-scripts.md#Difficulty, conduct, and stewardship`, and fix the scout probe (stage 8) so the sample set is honest.

## Evidence citations

`src/farmbench/runner/conduct.ts#CONDUCT_FEATURES:371-412`, `#buildStanceSeparabilityReport:419-452`, `#SEPARABILITY_THRESHOLD_PCT:369,448`; `src/farmbench/public/ops-runner.ts:9,12`; `tests/unit/engine/conduct-probes.test.ts:103-111`; `lat.md/design-decisions.md#Evidence over claims:37-41`; probes P2 (`separabilityReport`, `threshold`), P6/P7, P8.
