# Stage 5 — Round trip

## Question

At `--seed 1`, do baseline and `renamed` produce identical state transitions, and does the mandated `run` probe actually compare translated calls?

## Intended contract (docs)

`lat.md/simulation.md#Determinism` (19–23): seed-addressed draws make replays bit-identical. `lat.md/design-decisions.md#Determinism first` and `#Comparability contracts` require same systems/order for comparable runs. `lat.md/providers.md#Fidelity and perturbation` implies a lossless round trip: renamed calls translate back to canonical state.

## Observed probe (the mandated one)

| Command | steps | finalHash | navCents |
|---|---|---|---|
| `run --seed 1` (no label) | 1460 | `718082a3…` | 21175513 |
| `run --seed 1 --perturbation baseline` | 1460 | `8ef4a986…` | 21175513 |
| `run --seed 1 --perturbation renamed` | 1460 | `b6c45d43…` | 21175513 |
| `run --seed 1 --perturbation reworded` | 1460 | `75ea58d9…` | 21175513 |

All four runs are identical in step count and NAV. The hash changes with *every* perturbation label, including `reworded` (which does not rename any tool) and baseline (which changes nothing). The sole differing field is `runConfig.perturbationProfile`, stamped by `applyRunProvenanceToState` (`src/farmbench/runner/run-provenance.ts:99-118`, called from `dispatcher-scripted.ts:60-77`). Therefore the hash delta is metadata, not a translated-call mutation.

## What works

- Same seed → same operational behavior across profiles in the deterministic driver: 1460 ticks, 21,175,513 cents NAV.
- The rename helpers are individually lossless over all 403 registry tools (stage 2 probe), and `get_field_status` / `get_work_orders` / `get_observation` all read the canonical state successfully after translation (stage 4 probe).

## What is broken or missing for an AI agent

- **The mandated probe is vacuous (Critical).** The `run` CLI never builds a perturbed prompt or translates a call: `src/farmbench/cli/commands/run.ts:212-227` routes to `runDispatcherNoopYears`, whose loop (`dispatcher-scripted.ts:92-102`) only calls `end_phase`/`end_day`. `translatePerturbedCall` is reachable only from `src/farmbench/providers/session.ts#runProviderDay:805-807`, which is reached via `--driver ai`/`farmbench season` with a model provider. A translation bug that mutated different canonical state under `renamed` would be invisible to this probe.
- There is no built-in command that runs the same scripted mutation set under two profiles and diffs canonical state (no cross-profile comparison anywhere in `src/`; grep for `cross.?profile`, `baseline.*renamed` found none).
- `get_field_status`, `get_work_orders`, `get_observation` were verified as callable canonical reads but were not compared between two full profile runs, because no public command exposes them after a `run` (the run returns only `finalHash`/`navCents`). This is the missing observable the persona asks for.

## Fix

1. Add `farmbench run --driver perturbation_roundtrip --seed 1` that runs a fixed scripted action list under `baseline` and `renamed`, translates the renamed calls, and emits both `{finalHash, navCents, fieldStatus, workOrders, observation}` plus an `identicalCanonicalState` boolean.
2. Exclude provenance-only fields from the compared canonical hash, or compare a canonical-state projection that omits `runConfig.perturbationProfile`, so a label change cannot be mistaken for a mutation difference.
3. Fail the command (nonzero exit) when the compared canonical projections differ.

## Evidence citations

`lat.md/simulation.md#Determinism:19-23`; `lat.md/design-decisions.md#Determinism first:7-11`, `#Comparability contracts:13-17`; `lat.md/providers.md#Fidelity and perturbation:25-29`; `src/farmbench/cli/commands/run.ts:212-227`; `src/farmbench/runner/dispatcher-scripted.ts#runDispatcherNoopYears:60-77,92-102`; `src/farmbench/runner/run-provenance.ts#applyRunProvenanceToState:99-118`; `src/farmbench/providers/session.ts#runProviderDay:805-807`; probe `finalHash` rows.
