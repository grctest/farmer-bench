# 03 — Lock metadata

## Question
Does a locked tool report `lockedUntilPhase` so the agent knows when to retry?

## Documented intent
`lat.md/tools.md#Observations`: a lock refusal reports when it clears ("next phase"); `lat.md/error-model.md#Tool result codes` lists lock metadata.

## Source-verified trace
`src/farmbench/runner/dispatcher.ts:979-987` and `:1189-1198` emit `LIMIT_REACHED` with `data.lockedUntilPhase = 'next phase'` — a literal string constant, not the session's next phase id. The lock key is `` `${name}:${argsText}` `` (`:973`) and locks are cleared at phase transitions (`:1332-1333`, `:1391-1392`, `:1548-1549`, `:1574-1575`).

## Runtime probe
**runtime-probed:** `--seed 1`, third identical unknown-tool call → `{tool, reason:'third identical failing call locked for this phase', lockedUntilPhase:'next phase'}`; `PHASES.includes('next phase') === false`, so it is not a concrete phase.

## Verdict
**PARTIAL (Medium).** The field exists and is probe-visible, but carries no phase code the agent can use to compute a retry time.

## Fix
Compute the next phase from `advancePhase`/`sessionPhase` and emit the concrete phase id (e.g. `afternoon`), keeping `reason` explanatory.

**Evidence:** source-verified (`dispatcher.ts:973,979-987,1189-1198`) + runtime-probed.
