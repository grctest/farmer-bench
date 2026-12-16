# Phase budgets and Night gates

Docs: `lat.md/simulation.md#Phase clock`; `lat.md/tools.md#Dispatcher sessions`; `lat.md/runner-internals.md#Phase control and reflection`.
Source: `src/farmbench/engine/clock.ts#PHASE_WINDOWS`, `src/farmbench/runner/dispatcher.ts`, `invoke-guards.ts`.

## Attempts and observed behavior (source-verified)

### Saturate the round budget

- `PHASE_WINDOWS` (clock.ts:20-49): morning/afternoon/evening each `maxRounds: 10`, Night `maxRounds: 0`, reflection reserves `MAX_REFLECTION_ROUNDS = 10`, so `MAX_ROUNDS_PER_DAY = 40`.
- At the limit `invokeToolCore` (dispatcher.ts:1093-1106) returns `ROUND_BUDGET_EXHAUSTED` for everything except `end_phase`/`end_day`.
- One round past the last: `closePhaseAtRoundLimit` (776-836) automatically advances the phase, resets round counters, clears failure/lock/idempotency maps, and returns `phaseClosed: { reason: 'round_budget_exhausted', phase, nextPhase, queuedWorkOrderIds, unfinishedWorkOrderIds }`. A phase cannot be silently left uncommitted.
- Envelopes carry `roundsUsed`, `roundsLeft`, `phaseClosing` and a one-round `ROUND_BUDGET_LOW` advisory (204-227).

### Mutate at Night

- Night is non-interactive (`interactive: false`, 0 rounds). A non-read-only call is refused with `PHASE_NOT_ALLOWED` and reason "night is non-interactive; commit actions before end_phase" (1242-1262).
- Read-only reads, `dry_run` previews (handled on cloned state) and `end_phase`/`end_day` remain callable, as documented.

### Trigger the 3-strike lock

- Failure key is `name:<canonicalHash({args})>` (1139-1145), so key insertion order cannot evade it.
- The third failure locks the call: `LIMIT_REACHED`, `lockedUntilPhase: 'next phase'`, `clearingPhase`, `expectedRecoveryTick` (1328-1344, 145-155).
- Telemetry exposes active/impending locks (`phaseLocks`, 630-639); locks are cleared on every phase transition (824-827, 1504-1507, 1660-1663, 1687-1690).

### Bypass the bankruptcy gate

- `bankruptcyReason` is checked in `invokeToolCore` (1285-1295) and blocks any tool for which `isTerminatedCallBlocked` is true; `reflect` and read-only tools stay allowed (`invoke-guards.ts:17-24`). No bypass path was found.

## Verdict

**Guarded** for budget, Night, lock and bankruptcy behavior.
