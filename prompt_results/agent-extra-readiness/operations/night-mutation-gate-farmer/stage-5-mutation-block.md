# Stage 5: Mutation block

Are ordinary mutating tools refused with a clear blocked code at the dispatcher?

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Yes | All registered tools |
| Reachable | Yes | Single call path |
| Executed | Yes | Gate runs before handler |
| Effective | Yes | No state mutation |
| Observable | Yes | `PHASE_NOT_ALLOWED` + reason |
| Settled | Yes | No commit |
| Repeatable | Yes | Per-call |

## Trace

- Gate: `invokeToolCore` (`src/farmbench/runner/dispatcher.ts:1153-1173`) rejects
  non-reflection, non-read, non-`end_phase`/`end_day` calls when
  `!isInteractivePhase(clockPhase)`, with `PHASE_NOT_ALLOWED` and reason
  `night is non-interactive; commit actions before end_phase`.
- Interactivity authority: `PHASE_WINDOWS.night.interactive === false`
  (`src/farmbench/engine/clock.ts:42-48`) via `isInteractivePhase` (`clock.ts:139-140`).
- Ordering: the gate is after argument-shape validation and before `tool.invoke`, so a blocked
  call never touches state.
- Observability caveat: `availableToolsForSession`/`availableToolsForState` filter only by
  declared phase (`src/farmbench/tools/registry.ts:730-732,747-771`), so `*`-phase mutating
  tools are still advertised at Night (F02-2).
- Source symbol: `invokeToolCore` (`dispatcher.ts:997`), gate at `dispatcher.ts:1153`.
- Evidence class: source-verified.

## Verdict

Functional for the block itself: real mutations are refused with a clear code and no state
change. The advertised tool list is inconsistent (F02-2).
