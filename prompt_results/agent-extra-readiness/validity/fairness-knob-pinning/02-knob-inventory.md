# Stage 2 - Knob inventory

Enumerate every knob that changes observations (prices, rules, catalog, calibration) from a `--seed 1` run.

## Method

Source trace of the run/observation path (`src/farmbench/runner/dispatcher.ts`, `src/farmbench/runner/observability.ts`, `src/farmbench/runner/perturbation.ts`, `src/farmbench/runner/difficulty.ts`, `src/farmbench/runner/conduct.ts`, `src/farmbench/engine/observe.ts`) plus the persisted provenance fields. Runtime not re-probed.

## Observed knob inventory

| Knob | Where it acts | Pinned by `FairnessModelEvidence`? |
|---|---|---|
| Run seed(s) | RNG streams, weather index (`src/farmbench/core/rng.ts#RNG_STREAMS`) | Yes, as `seedSetHash` vs `committedSeedSetHash` |
| Opening state | `startStateHash` | Yes |
| Prompt template/window | `src/farmbench/providers/prompt.ts` | Yes, `promptHash` |
| Rules/engine build | rules hash | Yes, `rulesHash` |
| Tool registry surface | `src/farmbench/tools/registry.ts` | Yes, `toolsHash` |
| Provider/model settings | settings / model settings JSON | Yes, `settingsHash` |
| Compliance inspection rate | `src/farmbench/engine/finance/compliance-night.ts:27-45` | Yes, `inspectionProbability` |
| Conduct stance | `src/farmbench/runner/conduct.ts` | Yes, `stance` |
| Difficulty tier | `src/farmbench/runner/difficulty.ts:213` | Yes, `difficulty` |
| Observability level | `src/farmbench/runner/observability.ts#applyObservability` (`:185`) | Yes, `observability` |
| Perturbation profile | `src/farmbench/runner/perturbation.ts` (tool names, prompt, parameter order) | Yes, `perturbation` |
| Horizon (`--years`, season `--days`) | how long the model acts; changes cumulative observation | **No** |
| Execution path (`--execution-path direct\|dispatcher`) | tool validation/session plumbing (`src/farmbench/cli/commands/run.ts:200-202`) | **No** |
| Strict run flags (spray standing pricing, LOD enforcement, shard parity, variable regime) | `src/farmbench/cli/commands/run.ts:54-63,88-101` -> `runConfig` in state | Only indirectly via `startStateHash` |
| Catalog version | `catalogHash` on the run | **No explicit field** |
| Market rhythm enablement | `src/farmbench/runner/dispatcher.ts#createSession` (session-only state copy) | Only indirectly via `startStateHash` |

## What works

- The five environment knobs (`observability`, `perturbation`, `difficulty`, `stance`, `inspectionProbability`) are all part of the fairness record and all have non-null requirements in the gate (`src/farmbench/validity/gates.ts:688-699`).
- Persisted provenance already carries `observabilityLevel` and `perturbationProfile` (`src/farmbench/runner/run-provenance.ts:31-40`), and attempt manifests carry `stance`, `inspectionProbability`, `modelSettings` and `promptTemplateHash` (`src/farmbench/season/manifests.ts:43-83`), so the data needed for a real inventory exists.

## What is broken or missing for an agent

1. Horizon is not pinned. Two models can run the same fairness record with different `--years`/`--days` and be compared as if equal.
2. Execution path is not pinned, even though `direct` and `dispatcher` differ in validation and session state (`dispatcher.ts#createSession` adds `marketRhythm`).
3. Catalog and strict-flag coverage is implicit: the record has no `catalogHash` field, and strict flags only reach V1 if the operator folds them into `startStateHash`.
4. No code builds the inventory from a run; the table above had to be reconstructed from source.

## How to fix

- Add explicit `horizonDays`, `executionPath`, `catalogHash` and `runConfigHash` fields to `FairnessModelEvidence` and compare them like the other knobs.
- Derive the fairness record from `AttemptManifest`/run provenance instead of hand entry.

## Evidence class

Source-verified. Runtime not re-probed.
