# 02 — Prompt view

## Scope

Does `applyObservability` change only the prompt view and leave canonical
state untouched?

## Contract traced

- `src/farmbench/providers/prompt.ts#buildDayPrompt` builds `rawObservation`
  through `cachedObservation` (line 537), then calls
  `applyObservability(rawObservation, {level, seed})` at line 554.
- `src/farmbench/runner/observability.ts#applyObservability` returns the input
  for `full`; otherwise it spreads/copies the observation and returns a new
  view with an `observability` metadata block.
- `lat.md/providers.md#Fidelity and perturbation` defines the four levels;
  `lat.md/tools.md#Observations` says the provider loop rebuilds the view and
  trims it to the context window.

## Runtime evidence (seed 1)

`probes/probe-01-baseline-and-prompt.seed1.out`:

| Level | Field soil water | Alerts | Prompt chars | Prompt hash (prefix) | `observability.level` in prompt | State hash after prompt |
|---|---|---|---|---|---|---|
| `full` | 140 | 18 | 78242 | `89557d3a…` | no | `05f4e207…` |
| `noisy` | 134.44 | 18 | 78539 | `b40189cc…` | yes | `05f4e207…` |
| `delayed` | 140 | 18 | 78247 | `1f6509b6…` | yes | `05f4e207…` |
| `missing` | 140 | 12 | 77112 | `3f691a96…` | yes | `05f4e207…` |

- Every prompt hash is distinct (fidelity is visible in the prompt view).
- The canonical state hash is unchanged after every prompt build, and the
  baseline raw observation JSON is unchanged after all four transforms.
- Prompt metadata for non-full levels includes the literal `level` and a
  64-character `reportKey`; `full` has no metadata block.
- The prompt also contains the observation's noise/omission notes, so the
  agent is told what was perturbed.

## What works

- `applyObservability` is a pure view transform and never mutates canonical
  state.
- `full` is a true no-op (object identity preserved).
- Repeated calls produce deterministic output.

## What is broken or missing

- The prompt path itself is correct for the stated guarantee, but the same
  transform is also invoked for tool payloads by
  `runner/dispatcher-transcript.ts#observationWithSessionContext` (H3), so
  fidelity is not prompt-view-only in the running session.
- `reportKey` is published into the prompt (`level` + `reportKey`) with no
  downstream consumer (M3).
- For `missing`, the prompt view still carries dependent views referring to
  omitted ids (H2).

## Fix

- Keep `applyObservability` pure as it is; remove the read-tool projection
  from `observationWithSessionContext` if the intended contract is
  prompt-view-only (H3).
- If the metadata is meant for the agent, document the reason; otherwise drop
  `reportKey` from the prompt payload and rely on run provenance for grouping
  (M3).
- Fix the dependent-view filtering in `applyObservability` (H2).

## Evidence / status

- Probes: `probes/probe-01-baseline-and-prompt.seed1.out`.
- **Status: PASS for prompt-view isolation; FAIL for the wider session
  contract (see H3).**
