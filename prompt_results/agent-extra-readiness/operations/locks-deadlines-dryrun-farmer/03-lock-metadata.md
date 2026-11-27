# 03 — Lock metadata

## Question
Does a locked tool report `lockedUntilPhase` so the agent knows when to retry?

## Documented intent
Docs: `lat.md/tools.md#Observations` — lock clears at 'next phase'.

## Source-verified trace
`dispatcher.ts`:982 and :1195 emit `lockedUntilPhase: 'next phase'` — a literal string constant, not the session's next phase name. The lock is stored by key `${name}:${argsText}` (970) and cleared at phase transitions (1527-1529,1553-1555).

## Runtime probe
Runtime-probed (`--seed 1`, third failing call): `data = {tool, reason:'third identical failing call locked for this phase', lockedUntilPhase:'next phase'}` — literal value confirmed.

## Verdict
**PARTIAL (Medium):** the field exists and is probe-visible, but carries no concrete phase code, so an agent cannot compute a precise retry time from it.

## Finding and fix
Compute the next phase from `advancePhase`/`sessionPhase` and emit the concrete phase id.

**Fix:** Medium
