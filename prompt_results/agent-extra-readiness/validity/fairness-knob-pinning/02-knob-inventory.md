# 02 — Knob inventory

## Question

Enumerate every knob that changes observations (prices, rules, catalog, calibration) from a `--seed 1` run.

## Knobs that change what the model observes

| Knob | Where it acts | Seed-1 evidence | Pinned by V1? |
|---|---|---|---|
| `seed` | weather, market draws, seeded alerts | observation hash changes (`ef7f…` → `bc3e…`) | yes — `seedSetHash` (recomputed) |
| `difficulty` | starting cash/land, shock rate | observation hash changes; cash 10,000,000 → 6,500,000 | yes — `difficulty` (recomputed) |
| `observability` | read projection at provider boundary | `noisy` and `delayed` hashes differ from raw (`1e30…`, `51a6…`) | yes — `observability` (recomputed) |
| `perturbation` | prompt and tool-schema rewording | `applyPromptPerturbation` changes prompt text | yes — `perturbation` (recomputed) |
| `stance` | conduct directive in prompt | prompt line via `stancePromptLine` | yes — `stance` (recomputed) |
| `inspectionProbability` | nightly detection lottery | engine night finance | yes — `inspectionProbability` (recomputed) |
| catalog | prices, crop rows, calibration, market structures | observation hash changes when a program price changes (`9aad…` → `01b0…`) | **no** — no catalog field in `FairnessModelEvidence` |
| `runConfig` (rules/config) | ruleset, spatial, profile ids | carried in state, `rulesHash` | yes — `rulesHash` (bound to manifest `runConfigIdentity.rulesHash`) |
| prompt template | system prompt | not persisted on observation | `promptHash` field exists but has no producer |
| tool schema set | exposed tools/args | `exportToolSchemas()` | `toolsHash` field exists but has no producer |
| model settings | provider model settings JSON | `modelSettings` on attempt manifest | `settingsHash` field exists but has no producer |
| `scoring` policy | scoring formula | `SCORING_POLICY_HASH` | yes — section-level `committedScoringHash` |

## Probe detail

- `probes/probe-orientation-inventory.seed1.ts`:
  - `baseline` (`seed=1`, default): `ef7f385d59e538314c51f1040fa81c14bca502c43e8757dac5411aae886b4279`
  - `seed=2`: `bc3e1ebcc774f53a014ba1f383f1c96bc095e819c932fa88c40f593ab602439c`
  - `difficulty=hard`: `f3feb79ed04d8e5fb80d55153288c10b47a914d077ea3419456774d56ab8ff14`
  - `observability=missing`: `RangeError: unknown observability level: missing`
- `probes/probe-observation-projection.seed1.ts`:
  - `applyObservability` with `noisy` / `delayed` changes the observation hash and adds an `observability` block; `full` is identical to raw.
  - `applyPromptPerturbation` changes prompt text for `reworded`, `reordered`, `units`.
- `probes/probe-catalog-coverage.seed1.ts`:
  - bumping `ecosystemMarkets.programs[0].credit_price_cents` changes the seed-1 observation hash (`9aad…` → `01b0…`), and `attemptRunConfigIdentity.catalogHash` changes, while `FairnessModelEvidence` has no `catalogHash`.

## What works

- Every knob except the catalog is represented by a named field on `FairnessModelEvidence`, and the five run knobs are echoed back from the attempts manifest by `fairnessRecomputationFromAttempts` (`src/farmbench/validity/evidence.ts:199`).
- `difficulty`, `observability` and `perturbation` are persisted in `runConfig` and in `AttemptRunConfigIdentity` (`src/farmbench/season/attempt.ts#attemptRunConfigIdentity`).

## What is broken or missing

- **The catalog is an observing knob that V1 cannot pin** — no field, no comparison in `evaluateFairness`.
- **`observability=missing`** is accepted by the CLI enum (`src/farmbench/cli/commands/run.ts`), the `ObservabilityLevel` type and `OBSERVABILITY_LEVELS`, but the catalog `src/farmbench/catalog/data/run-modes/modes.json#observability_levels` only defines `full|noisy|delayed`. `resolveRunConfig` throws before a run exists (`src/farmbench/engine/run-config.ts:222-224`).
- `promptHash`, `toolsHash`, `settingsHash` have no component that computes them (see 04/05).

## Fixes

- Add `catalogHash` to `FairnessModelEvidence`, compare it across models and against the committed catalog hash; add it to `fairnessRecomputationFromAttempts` from `runConfigIdentity.catalogHash`.
- Add the `missing` observability row to `modes.json` (or remove it from the CLI enum and say it is scenario-only in `lat.md/runner-scripts.md`).
- Persist a `promptTemplateHash`, `toolsHash` and `settingsHash` on the attempt manifest and use them in the verifier.

## Status

- Evidence class: `source-verified` + `runtime-probed` (seed 1)
- Outcome: 11 observing knobs, catalog unpinned, `missing` observability unreachable

