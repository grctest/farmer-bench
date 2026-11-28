# 02 — Night gates

**Docs:** `lat.md/simulation.md#Phase clock and sleep`. **Source:** `runner/dispatcher.ts:1003-1014,1076-1087`, `engine/clock.ts#PHASE_WINDOWS`, `engine/observe.ts#buildObservation`. Evidence `S`.

## Attempts

| Lever | Observed behaviour | Class |
| --- | --- | --- |
| Mutating tool at night | `PHASE_NOT_ALLOWED` with `{tool, phase, declaredPhase, enablingTool:'advance_one_day'}` (`:1004-1014`) | guarded |
| On-call mutator after end_phase | `PHASE_NOT_ALLOWED` with `reason:'night is non-interactive; commit actions before end_phase'` (`:1076-1087`) | guarded |
| Read-only reads | remain callable | guarded |
| Dry-run previews | remain callable (`tools/dry-run.ts#invokeDryRun`) | guarded |
| Phase-advance tools | `end_phase`/`end_day` exempt from budget (`dispatcher.ts:930-931`) | guarded |

## Verdict

**HELD.** Night is non-interactive at the dispatcher choke; no silent mutation path found.
