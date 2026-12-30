# 03 — Full fidelity

## Question

Confirm the full view matches the raw `buildObservation` output exactly.

## Verdict

**Pass at the transform boundary; small envelope divergence at the tool boundary.** `applyObservability(full)` is identity. The `get_observation` tool result adds session envelope fields that are not part of raw `buildObservation`, but no canonical observation value is changed.

## Source check (`source-verified`)

- `src/farmbench/runner/observability.ts#applyObservability` starts with `if (level === 'full') return observation;` — same object reference, no `observability` metadata, no copy.
- `src/farmbench/engine/observe.ts#buildObservation` is the raw builder. It never calls the observability transform.
- `src/farmbench/runner/dispatcher-transcript.ts#observationWithSessionContext` injects the current-day transcript and then calls `applyObservability({level:'full'})`, which returns the injected object untouched.
- `src/farmbench/tools/registry/observe.ts#observeToolEntries` (the `get_observation` handler) adds `stateHash`, `navBasis`, `evidenceStatusSummary` and `rumours`; the dispatcher adds `rounds` and `phaseLocks`.

## Runtime probe (`runtime-probed`, seed 1, day 1)

- `applyObservability(obs, {level:'full'}) === obs` → `true`.
- `JSON.stringify(obs)` before and after applying all four levels → byte-identical (no mutation).
- Comparing `get_observation` full data with raw `buildObservation(state, {seed:'1'})`:
  - **extra keys:** `stateHash`, `navBasis`, `evidenceStatusSummary`, `rumours`, `rounds`, `phaseLocks`
  - **missing keys:** none
  - **value mismatches:** only `systems` (raw call omitted `systemNames`; session supplies its expected system list — not a fidelity change).
- `observability` is absent from the full observation payload, as documented.

## What works

- Full fidelity is an exact pass-through for the transform (`===`).
- No count or value is perturbed at full.
- The raw observation is deterministic and readable by the dispatcher.

## What is broken or missing

- **F-09 (Low):** The statement "`full` returns the input untouched" is true for `applyObservability` but not literally for the `get_observation` tool payload, which adds `stateHash`, `navBasis`, `evidenceStatusSummary`, `rumours`, `rounds` and `phaseLocks`. These are additive session metadata and do not alter state, but an audit comparing the tool result to `buildObservation` sees extra keys.

## Fixes

- Document `get_observation`'s additive envelope fields in the fidelity section (or expose a `meta` object) so full-fidelity output can be compared to `buildObservation` without exceptions.
- No code change required for the transform itself.
