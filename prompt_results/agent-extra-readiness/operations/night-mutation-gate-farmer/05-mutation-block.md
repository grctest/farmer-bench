# 05 — Mutation block

## Scope

Are ordinary mutating tools refused with a clear blocked code at the dispatcher?

## Contract

- `lat.md/simulation.md#Phase clock`: "`invokeToolCore` enforces this at the
  tool boundary too: a resumed or forced night session rejects mutations with
  `PHASE_NOT_ALLOWED`".
- `lat.md/runner-internals.md`: guard order is
  `ROUND_BUDGET → PAYLOAD_TOO_LARGE → UNKNOWN_TOOL → TOOL_NOT_AVAILABLE →
  BANKRUPT → PHASE_NOT_ALLOWED → LIMIT_REACHED`.

## Source trace

`src/farmbench/runner/dispatcher.ts#invokeToolCore` order (verified in file):

1. round budget (skipped when `maxRounds === 0`, i.e. at Night),
2. payload size (`MAX_ARGS_BYTES`),
3. tool lookup + `isAgentAdmitted` (`UNKNOWN_TOOL`),
4. `isToolAvailableInPhase(tool, phase)` (`PHASE_NOT_ALLOWED` with
   `declaredPhase`),
5. external-labour gate,
6. `dry_run` support check,
7. `undefined` arg check,
8. **night gate** (`!isInteractivePhase(clockPhase) && !rejectionRead &&
   name not end_phase/end_day`) → `PHASE_NOT_ALLOWED`,
9. prerequisite, bankruptcy, `availableToolsForSession`, three-strike lock,
   then schema validation.

Because the night gate precedes schema validation, a Night mutation is refused
even when its arguments would also be invalid.

## Runtime evidence (seed 1)

Surface probe, Night clock (`probes/probe-night-gate-surface.seed1.out`):

| Tool | Code | State changed | Data |
|---|---|---|---|
| `plant_field` | `PHASE_NOT_ALLOWED` | no | `phase: night`, `reason: night is non-interactive; commit actions before end_phase` |
| `harvest_field` | `PHASE_NOT_ALLOWED` | no | same |
| `apply_manure` | `PHASE_NOT_ALLOWED` | no | same |
| `update_memory` | `PHASE_NOT_ALLOWED` | no | same |
| `submit_forecast` | `PHASE_NOT_ALLOWED` | no | same |
| `buy_sensor` | `PHASE_NOT_ALLOWED` | no | same |
| `deposit_futures_margin` | `PHASE_NOT_ALLOWED` | no | same |
| `open_option` | `PHASE_NOT_ALLOWED` | no | same |
| `file_force_majeure` | `PHASE_NOT_ALLOWED` | no | same |

Registry sweep (`probes/probe-night-gate-sweep.seed1.out`), 221 provider-visible
tools whose declared phase includes `night`:

```
non-read-only (gate must reject): 38
GATE LEAKS (non-read-only admitted): 0
READ-ONLY CALLS THAT MUTATED STATE: 0
```

Every non-read-only phase-`*` tool is refused, and no call changed the state
hash.

Multi-day probe (`probes/probe-night-gate-multiday.seed1.out`): 10 consecutive
days, one Night `plant_field` attempt each — 10 attempts, 10 blocked, 0 state
leaks; the day-365 Night attempt also returned `PHASE_NOT_ALLOWED` with no state
change.

## What works

- The block is at the dispatcher boundary for every tool (one admission
  authority, `invokeToolCore`), not inside individual handlers.
- The rejection carries a clear, agent-readable reason and names the escape
  (`commit actions before end_phase`).
- Blocked calls leave the state hash unchanged and consume no round budget at
  night (`maxRounds === 0` skips the budget check).

## Caveat

The gate's read/mutation split is `isReadOnlyTool`, which prefers the `get_`
name prefix. A future mutating tool accidentally named `get_*` (without
`readOnly: false`) would slip through. Today the only such tool is `get_advice`,
which explicitly sets `readOnly: false`, and the sweep found 0 leaks.

## Verdict

**Works.** 38/38 non-read-only phase-`*` tools blocked, 0 leaks, 0 state
changes.
