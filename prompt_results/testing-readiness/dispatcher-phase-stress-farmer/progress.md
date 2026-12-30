# Stage 7 — Progress under heavy call volume

## Scope

Whether an agent that saturates the round budget in every phase can still complete useful work and whether the simulation year ends normally with every phase committed.

## Documented contract

- `lat.md/simulation.md` (Phase clock; Sleep and multi-day advance): 365 days × 4 phases = 1,460 ticks; budgets auto-close phases; multi-day sleep simulates phase by phase and commits snapshots.
- `lat.md/runner-internals.md` (Concurrency and commit helpers): `commitSessionPhase` writes one snapshot/transcript slice per completed phase.
- `lat.md/cli-and-operations.md` (Replay and reporting): replay reads committed snapshots.
- Prompt section 3.7: "despite heavy call volume, useful work still completes and the year ends normally".

## Source inspected

- `src/farmbench/runner/dispatcher.ts#invokeTool`, `#closePhaseAtRoundLimit`, `#invokeBatch`.
- `src/farmbench/runner/phase-advance.ts#advanceSessionPhase`, `#advanceSleepDays`.
- `src/farmbench/runner/session-commit.ts#commitSessionPhase`.
- `src/farmbench/engine/facade.ts#endPhase`, `src/farmbench/engine/tick.ts#runTick`.

## Runtime observations (seed `1`)

Probe: `probes/probe-year-rollover.seed1.ts` (full-year clock/persistence plumbing with physics tick systems removed after session creation for host performance). The full-system attempt (`probe-dispatcher-stress.seed1.ts` without `PROBE_SKIP_YEAR`) exited `1` with `SQLITE_FULL` after ~27 minutes because `openRunStore` defaults to `snapshotMode: 'phase'` and full per-phase grid snapshots filled the 10 GiB `/tmp` tmpfs; season attempts use `snapshotMode: 'nightly'` (`src/farmbench/season/attempt.ts:505`). Full-system ticking for the stress phases was covered by `probes/probe-dispatcher-stress.seed1.ts` and `probes/probe-targeted.seed1.ts`.

### Saturated phases with useful work

| Phase | Calls | Result | Auto-close |
|---|---|---|---|
| Morning day 1 | 10 × `get_observation` | all `OK` | 10th call `phaseClosed` `morning → afternoon`, tick 1 |
| Afternoon day 1 | 10 × `get_observation` | all `OK` | 10th call `phaseClosed` `afternoon → evening`, tick 2 |
| Evening day 1 | 10 × `get_observation` | all `OK` | 10th call `phaseClosed` `evening → morning` (night cascade), tick 4 |

- After saturation, `start_work_order({fieldId:"F-001", operation:"till"})` returned `OK` and created `WO-001` with status `proposed` (work orders 0 → 1). The work order persisted to the end of the year.
- State hashes: opening `05f4e207cc50c37cb50d3d7670b796df3d6a253896de6602945275403f490c29`; final `3eb7b385b8d84d71da6c0353a5ecef2db2daf890466b054080b708766b4a41d1`.
- NAV: opening `22,137,700` cents (holding); final `22,191,700` cents (holding). The change reflects the plumbing-only run (no physics systems) and is not an economic comparison.

### Year rollover

- 12 × `end_phase {wake_in_days:30, interrupt:"none"}` simulated 360 days: first waypoint day 32 morning tick 124; mid waypoint day 182 morning tick 724; last waypoint day 362 morning tick 1444.
- One `end_phase {wake_in_days:4, interrupt:"none"}` moved the clock to `{yearIndex:1, day:1, phase:"morning", ticks:1460}`.
- Three `end_phase` calls then reached `{yearIndex:1, day:2, phase:"morning", ticks:1464}`.
- `assertStateInvariants(finalState)` passed.
- Persisted evidence: `snapshotCount: 1465` (1 opening + 1,464 phase commits), `lastSnapshotTick: 1464`, `dayLogCount: 1464`, `transcriptEntryCount: 46` for 47 dispatcher calls.

### Findings from the year run

- **No silent phase truncation:** every one of the 1,464 phase transitions has a committed snapshot; the last snapshot tick equals the final tick.
- **Last transcript entry not flushed:** 47 calls produced 46 persisted transcript rows because the final commit precedes the final call's transcript append. This is the documented one-call lag with no closing flush (see [findings-and-fixes.md](findings-and-fixes.md) F-5).

## Verdict for stage 7

**Pass with a low-severity evidence gap.** Heavy call volume auto-closes phases and yields acceptance of useful work; the year rolls over normally at the 1,460-tick boundary with all phase snapshots committed. The final transcript entry lags the last commit at session end.
