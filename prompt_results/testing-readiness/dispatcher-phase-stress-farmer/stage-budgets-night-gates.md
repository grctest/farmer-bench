# Stage: round budgets, phase windows and night gates

Docs: `lat.md/simulation.md` (Phase clock), `lat.md/tools.md` (Dispatcher
sessions), `lat.md/runner-internals.md` (Guards, limits, and validation).

## Published budgets

`PHASE_WINDOWS` (`src/farmbench/engine/clock.ts:20-49`) gives morning 5,
afternoon 4, evening 4 and night 0 rounds; `MAX_REFLECTION_ROUNDS = 3`
(`:52`) and `MAX_ROUNDS_PER_DAY = 16` (`:54-58`).

## Enforcement

- `invokeToolCore` (`src/farmbench/runner/dispatcher.ts:1008-1030`) rejects any
  non-`end_phase`/`end_day` call with `ROUND_BUDGET_EXHAUSTED` once
  `roundsUsed >= maxRounds` in an interactive phase.
- `invokeTool` auto-closes the phase after the final budgeted round
  (`closePhaseAtRoundLimit`, `dispatcher.ts:756-815`) and advances through
  `advanceInteractivePhase` (`runner/phase-advance.ts:225-266`), which commits
  each completed phase through `commitSessionPhase`
  (`phase-advance.ts:166-174`). A phase closed by budget is therefore not
  silently uncommitted.
- Night is non-interactive (`PHASE_WINDOWS.night.maxRounds === 0`). Mutating
  calls are rejected with `PHASE_NOT_ALLOWED` at
  `dispatcher.ts:1164-1184`; read-only tools, dry-run previews and
  `end_phase`/`end_day` remain callable (`lat.md/simulation.md:13`).
- On a bankrupt run, `isTerminatedCallBlocked`
  (`src/farmbench/runner/invoke-guards.ts:18-20`) still allows `reflect` and
  `get_*` reads.

## Guard precedence

The documented order is `ROUND_BUDGET → PAYLOAD_TOO_LARGE → UNKNOWN_TOOL →
TOOL_NOT_AVAILABLE → BANKRUPT → PHASE_NOT_ALLOWED → LIMIT_REACHED`
(`invoke-guards.ts:1-10`, `lat.md/runner-internals.md:29`). In
`invokeToolCore` the actual sequence is round budget, JSON/payload, unknown
tool, tool-phase gate, external labour, dry-run, undefined args, **night
non-interactive gate**, prerequisite, **bankruptcy**, session availability,
**3-strike lock**, schema. Two divergences from the published list:

1. The night `PHASE_NOT_ALLOWED` gate (line 1164) runs before the bankruptcy
   gate (line 1207). A bankrupt run frozen in the night phase therefore reports
   `PHASE_NOT_ALLOWED` for a mutation instead of `BANKRUPT`. Low impact (both
   are terminal-ish refusals) but the precedence contract is not what the code
   does. See DSF-06.
2. The 3-strike `LIMIT_REACHED` check (line 1250) runs after bankruptcy and
   availability, which matches the list's tail.

## Round accounting edge cases

- `countRound` is false inside batches (`invokeBatch` charges one round for the
  whole batch at `dispatcher.ts:1762-1767`), so a 12-call batch is one round,
  not twelve.
- Read-only calls in normal phases still consume a round
  (`dispatcher.ts:1605-1607`); in reflection they do not.
- `end_phase`/`end_day` never consume a round and reset `roundsUsed` on success.
