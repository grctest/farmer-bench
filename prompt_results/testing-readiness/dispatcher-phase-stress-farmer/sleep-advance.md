# Stage 5 — Sleep and phase advancement

## Scope

`parseSleepRequest`, `MAX_END_DAY_TRANSITIONS`, multi-day sleep simulation, horizon clamping, phase cascades, and snapshot/transcript commits per phase.

## Documented contract

- `lat.md/simulation.md` (Sleep and multi-day advance): `wake_in_days` (or `wakeInDays`) must be a safe integer greater than 1 and at most 30, otherwise `parseSleepRequest` returns null and the call degrades to a single-phase advance; `interrupt` is `critical` unless explicitly `none`. `MAX_END_DAY_TRANSITIONS` = `PHASES.length + 1` = 5. Every simulated phase still commits a snapshot and transcript.
- `lat.md/runner-internals.md` (Phase control and reflection; Concurrency and commit helpers): `advanceSleepDays` bounds cascades; `commitSessionPhase` commits the transcript slice from `persistedTranscriptLength`.
- `lat.md/cli-and-operations.md` (Replay and reporting): replay reads committed snapshots.

## Source inspected

- `src/farmbench/runner/phase-controller.ts#parseSleepRequest`, `#MAX_END_DAY_TRANSITIONS`, `#criticalAlertIds`.
- `src/farmbench/runner/phase-advance.ts#advanceSessionPhase`, `#advanceInteractivePhase`, `#advanceSleepDays`, `#phaseRoundKey`.
- `src/farmbench/runner/dispatcher.ts#clampSleepToHorizon`; the `end_phase` branch in `invokeToolCore` for `wake_in_days` and the horizon guard.
- `src/farmbench/runner/session-commit.ts#commitSessionPhase`; `src/farmbench/persistence/run-store.ts#openRunStore`.

## Runtime observations (seed `1`)

Probes: `probes/probe-targeted.seed1.ts` (commits section), `probes/probe-dispatcher-stress.seed1.ts` (sleep section), `probes/probe-year-rollover.seed1.ts`.

### `parseSleepRequest`

| Input | Parsed |
|---|---|
| `undefined`, `{}`, `{wake_in_days:0}`, `{wake_in_days:1}`, `{wake_in_days:31}`, `{wake_in_days:1.5}`, `{wake_in_days:"3"}` | `null` (single-phase advance) |
| `{wake_in_days:2}`, `{wake_in_days:30}` | `{wakeInDays: 2/30, interrupt:"critical"}` |
| `{wakeInDays:7}` | `{wakeInDays:7, interrupt:"critical"}` |
| `{wake_in_days:3, interrupt:"none"}` | `{wakeInDays:3, interrupt:"none"}` |
| `{wake_in_days:3, interrupt:"bogus"}` | `{wakeInDays:3, interrupt:"critical"}` |

`MAX_END_DAY_TRANSITIONS` = 5. Note that the tool handler accepts `wake_in_days` 1-30 while the sleep parser intentionally treats 1 as a single-phase advance; both behave as documented but are worth remembering when constructing probes.

### Per-phase commits (persistent session)

Run id `probe-commit`, SQLite store in a temp directory:

| Point | Clock | Snapshots | Persisted transcript rows | Session transcript length |
|---|---|---|---|---|
| Open | day 1 morning tick 0 | 1 | 0 | 0 |
| After one `end_phase` | day 1 afternoon tick 1 | 2 | 0 | 1 |
| After `end_phase {wake_in_days:3, interrupt:"none"}` | day 4 morning tick 12 | 13 | 1 | 2 |

- The 3-day sleep returned `sleep: {requestedDays:3, simulatedDays:3, reflectionsSkipped:3, wakeReason:{reason:"completed"}, quietDay:true}` and a state hash of `98a9e701a67a25322a32742cc905cb3441f481ab78eedaa838cc538fd570ee2a`.
- Snapshots rose by 1 for the single phase and by 11 for the 3-day sleep (the sleep started from afternoon, so it covered 1 afternoon→evening transition plus two full evening-cascade days plus one morning→afternoon: 11 phase commits). Every simulated phase committed a snapshot.
- Transcript rows lag by one call: the call that triggers a commit has its transcript entry appended after the commit, so the entry rides the following commit. This matches `lat.md/runner-internals.md`.
- **Finding:** at final session end there is no following commit. The full-year probe made 47 dispatcher calls and persisted 46 transcript rows, losing the last entry (`probes/probe-year-rollover.seed1.ts`). The lag is documented, but the final flush is missing.

### Horizon clamping

A session created with `horizonEndAbsoluteDay = absoluteRunDay(0,1) + 2` (day 3):

- `end_phase {wake_in_days:7, interrupt:"none"}` returned `sleep: {requestedDays:7, clampedToDays:2, simulatedDays:2, wakeReason:{reason:"completed"}}`.
- Clock ended at day 3 morning tick 8; state hash `11c0c7b3856e8d54189fe608f31443ea9faa57bc0e471d7fecd5b5c10ae99bf3`.
- `clampSleepToHorizon` never forces a minimum day at the horizon, matching the source comment.

### Phase cascade and night entry

`end_phase` from evening cascades through Night to the next morning and may enter a Reflection window when activity was recorded. In the fast probe, three end-phase calls from day 1 morning produced day 2 morning tick 4 and left `sessionPhase` at reflection; the forced Night session used for stage 2 was therefore built with the engine's raw `endPhase` three times.

## Verdict for stage 5

**Pass with finding.** Sleep parsing, clamping, transition bounds, cascade behavior, and per-phase snapshot commits all match the documented contract. The single residual issue is that the final transcript entry after the last phase is not flushed at session end.
