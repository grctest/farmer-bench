# Verification

Re-verified on 2027-01-01 against the implemented tree (initial audit 2026-12-29).

## Anchor resolution

| Anchor | File present | Symbol present |
|---|---|---|
| `src/farmbench/validity/gates.ts#FairnessModelEvidence` | yes | yes |
| `src/farmbench/validity/gates.ts#ValidityEvidence` | yes | yes |
| `src/farmbench/validity/gates.ts#evaluateFairness` | yes | yes |
| `src/farmbench/validity/gates.ts#evaluateValidityGates` | yes | yes |
| `src/farmbench/validity/gates.ts#validityReleaseReport` | yes | yes |
| `src/farmbench/validity/evidence.ts#fairnessRecomputationFromAttempts` | yes | yes |
| `src/farmbench/validity/evidence.ts#fairnessBundleFromSeason` | yes | yes |
| `src/farmbench/validity/production-verifiers.ts#createProductionVerifiers` | yes | yes |
| `src/farmbench/validity/disclosure.ts#assertFairnessSettings` | yes | yes |
| `src/farmbench/validity/publish-gate.ts#fairnessAttemptsFromManifest` | yes | yes |
| `src/farmbench/season/cli.ts` (V1 assembly + verifier attempts) | yes | yes |
| `src/farmbench/season/attempt.ts` (manifest pins) | yes | yes |
| `src/farmbench/tools/registry/observe.ts#get_validity_status` | yes | yes |
| `src/farmbench/catalog/data/run-modes/modes.json` (`missing` level) | yes | n/a |

## Live-caller checks

- `FairnessModelEvidence`: consumed by `evaluateFairness` (gates.ts) and `assertFairnessSettings` (disclosure.ts); `assertFairnessSettings` is now called from `evaluateFairness`.
- `FairnessRecomputation`: produced by `fairnessRecomputationFromAttempts`, consumed by `evaluateFairness` via `verifyFairness`.
- `fairnessBundleFromSeason`: called from `collectAutomatedValidityEvidence` and `season/cli.ts`.
- `fairnessAttemptsFromManifest`: called from `season/cli.ts` and `publish-gate.ts#verifierInputFromArgs`.
- `get_validity_status`: registered in `observeToolEntries`, present in `providerVisibleTools()`.
- `buildObservation`: used by `get_observation` and other providers.

## Commands and results

| Command | Result |
|---|---|
| `bun prompt_results/agent-extra-readiness/validity/fairness-knob-pinning/probes/probe-implementation-verification.seed1.ts` | exit 0 — `F1_v1WithProductionVerifiers.pass=true`; `F2_emptyPins.pass=false` (`pinHashesPresent=false`); `F2_fabricatedStartState.pass=false` (`fairness=mismatch`); `F3_catalogHashOnRecord=true`; `F3_catalogMismatch.pass=false`; `F4_bundlePins` all true; `F5_observabilityMissing.ok=true`; `F6_validityKnobs` = 12 ids; `F6_observationRunConfig` projected; `F7_freshDirRecords=0`; `F8_assertFairnessSettings="rejected: fairness startStateHash is empty for model-a"` |
| `bun prompt_results/agent-extra-readiness/validity/fairness-knob-pinning/probes/probe-orientation-inventory.seed1.ts` | exit 0 — `observability:missing` resolves with `runConfigObservability=missing` |
| `bun test tests/unit/validity/validity-gates.test.ts` | exit 0 — all pass |
| `bun test tests/unit/validity/evidence-assembly-completeness.test.ts tests/unit/validity/mandatory-gates-fail-closed.test.ts tests/unit/validity/stance-evidence.test.ts tests/unit/validity/release-verifiers.test.ts` | all pass except one pre-existing unrelated baseline failure (see Limitations) |
| `bun test tests/unit/tools/registry-inventory.test.ts -t "fairness knobs"` | 1 pass |
| `bun test tests/unit/runner/results.test.ts -t "fresh data dir"` | 1 pass |
| `bun test tests/unit/runner/observability-fidelity-contracts.test.ts` | all pass |
| `bunx biome check <20 touched files>` | exit 0 — 0 errors, 3 pre-existing warnings (console, unused import, optional chain) |
| `bunx biome format --write` on the 4 files with formatting drift | fixed 4 files, then `biome check` exit 0 |

## Limitations

- No live model provider was invoked.
- `probes/probe-catalog-coverage.seed1.ts` cannot import in a single-file run due to a pre-existing circular `TOOL_REGISTRY` TDZ in `src/farmbench/tools/registry.ts`; it was not modified.
- `tests/unit/validity/release-verifiers.test.ts > publish gate accepts an injected lightweight harness` fails on V11 because nightly `baselinePass` is now ANDed with the persisted baseline gate (absent in that fixture). This is pre-existing baseline-gate work outside this report's scope and was left unchanged.
- `tests/unit/tools/registry-inventory.test.ts > the agent tool set is exactly the canonical union` fails because other pending changes added tools (`set_yard_containment`, `spread_pen_manure`, …) without updating the union; unrelated to this report.
- No golden/reference artifacts were regenerated. Comparability impact: adding a `missing` observability row does not change existing `full|noisy|delayed` behavior; V1 records now require `catalogHash` and the four recomputed pin hashes, so hand-written legacy fairness records fail closed until rebuilt with `fairnessBundleFromSeason`.

## Summary

- Findings: 8 (F1–F2 critical, F3–F4 high, F5–F7 medium, F8 low) — all fixed.
- Regression tests added/updated: 7 test files.
- Probes executed: 2 (seed 1).
- Open blockers: none for F1–F8.
