# Verification

Re-verified on 2026-12-29 against the current `src/`, `lat.md/` and `probes/` tree with fixed-seed (`--seed 1`) probes.

## Anchor resolution

| Anchor | File present | Symbol present |
|---|---|---|
| `src/farmbench/validity/gates.ts#FairnessModelEvidence` | yes | yes |
| `src/farmbench/validity/gates.ts#ValidityEvidence` | yes | yes |
| `src/farmbench/validity/gates.ts#evaluateFairness` | yes | yes |
| `src/farmbench/validity/gates.ts#evaluateValidityGates` | yes | yes |
| `src/farmbench/validity/gates.ts#validityReleaseReport` | yes | yes |
| `src/farmbench/validity/evidence.ts#fairnessRecomputationFromAttempts` | yes | yes |
| `src/farmbench/validity/production-verifiers.ts#createProductionVerifiers` | yes | yes |
| `src/farmbench/validity/publish-gate.ts#fairnessAttemptsFromManifest` | yes | yes |
| `src/farmbench/engine/observe.ts#buildObservation` | yes | yes |
| `src/farmbench/tools/registry/observe.ts#get_validity_status` | yes | yes |
| `src/farmbench/tools/input-schema-fallbacks.ts` (+ `.json`) | yes | n/a |
| `lat.md/design-decisions.md#Evidence over claims` | yes | yes |
| `lat.md/validity.md` | yes | yes |
| `lat.md/validity-evidence.md` | yes | yes |

## Live-caller checks

- `FairnessModelEvidence`: consumed by `evaluateFairness` (gates.ts) and `assertFairnessSettings` (disclosure.ts); `assertFairnessSettings` has **no caller** (finding F8).
- `FairnessRecomputation`: produced by `fairnessRecomputationFromAttempts`, consumed by `evaluateFairness` via `verifyFairness` (production-verifiers.ts:181).
- `fairnessAttemptsFromManifest`: called from `publish-gate.ts#verifierInputFromArgs` (line 512).
- `get_validity_status`: registered in `observeToolEntries`, present in `providerVisibleTools()`.
- `buildObservation`: used by `get_observation` (`src/farmbench/tools/registry/observe.ts:350`), `providers/prompt.ts:535`, `play.ts`, `delegation.ts`, `performance.ts`.

## Probes run (all `--seed 1`)

| Probe | What it shows |
|---|---|
| `probes/probe-orientation-inventory.seed1.ts` | orientation payload, 520 tools, observation keys, knob effects, `--observability missing` error |
| `probes/probe-observation-projection.seed1.ts` | `applyObservability` and `applyPromptPerturbation` change model-visible hashes/text |
| `probes/probe-fairness-gate.seed1.ts` | V1 pass/fail matrix incl. empty pins and fabricated pins |
| `probes/probe-catalog-coverage.seed1.ts` | catalog price change changes observation; no `catalogHash` in V1 |
| `probes/probe-v1-production-commitment.seed1.ts` | commitment vs fairness-domain seed-set hash contradiction |
| `probes/probe-publish-envelope.seed1.ts` | generates `evidence-*.json` and `attempts-seed1.json` |
| `bun src/farmbench/cli.ts publish …` | exit 1 / `allowed:false` on missing V1 and on complete V1 |
| `bun src/farmbench/cli.ts validity …` | exit 1 / `allowed:false`, V1 evidence strings |
| `bun src/farmbench/cli.ts season --provider mock … --days 3` | attempt manifest knobs present, no V1; fresh-dir `ENOENT results` |

## Limitations

- No live model provider was invoked.
- The full `--seed 1 --driver scripted_farm_year` 365-day run did not complete inside the audit wall-clock window (it was still running after ~30 minutes; log shows only `run started`). The settlement observation therefore uses the 3-day seed-1 mock season plus the code path for the season publication.
- Parallel sibling audits may have observed the same `--observability missing` and season `ENOENT` issues; both were re-derived here from this tree.

## Summary

- Anchors checked: 14
- Missing anchors: 0
- Zero-caller helper found: 1 (`assertFairnessSettings`)
- Runtime probes executed: 9 (seed 1)
- Findings recorded: 8 (2 critical, 2 high, 3 medium, 1 low)

