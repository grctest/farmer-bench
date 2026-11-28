# 07 — Progress under heavy call volume

**Docs:** `lat.md/cli-and-operations.md#run/replay/timeline`, `lat.md/runner-internals.md#Transcripts`. **Source:** `engine/facade.ts#endPhase:268`, `engine/tick.ts#runTick:80`, `runner/dispatcher.ts:897-903`, `persistence/run-store.ts#openRunStore`. Evidence `S`.

## Attempts

| Lever | Observed behaviour | Class |
| --- | --- | --- |
| Useful work still completes under saturated rounds | budget rejects excess but `end_phase`/`end_day` remain callable | guarded |
| Year ends normally | phase-advance tools exempt from budget; Night commits | guarded (source) |
| Silent truncation / uncommitted phase | none found: `endPhase` + `runTick` commit every dispatched phase | guarded |

## Verdict

**HELD** in source. A full seeded high-volume year run was not executed (no `bun`); recorded as INFO in `findings-and-fixes.md`.
