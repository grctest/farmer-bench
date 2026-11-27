# Stage 6 — Multi-day sleep

## Question

Does an advance spanning several days still trigger each intervening phase commit, and does the suspected "sleep skips a phase commit" seam exist?

## Intended contract (docs)

`lat.md/simulation.md#Sleep and multi-day advance` states sleep is the only multi-day tool path, is bounded/clamped, and "advances phase by phase through the normal cascade, so every simulated phase still commits a snapshot and transcript." `lat.md/runner-internals.md#Phase control and reflection` says `parseSleepRequest` parses the request and `MAX_END_DAY_TRANSITIONS` bounds end-day cascades. `lat.md/runner-internals.md#Phase advancement module` names `advanceSleepDays` as the bounded multi-day implementation.

## What works

- **The suspected seam is not a defect.** `src/farmbench/runner/phase-advance.ts#advanceSleepDays:275-359` loops with `advanceInteractivePhase`, which calls `advanceSessionPhase` per phase, so each phase runs `runTick` and `commitSessionPhase`. The `--seed 1` probe compared a 5-day sleep against 5 days of single-step advance: `phaseCommitTracesIdentical: true`, both ending at `{day:6, phase:'morning', ticks:20}` with 20 phase commits.
- Sleep returns a truthful settlement record. Probe `end_phase(wake_in_days:5, interrupt:'none')` → `ok:true`, `sleep.simulatedDays:5`, `reflectionsSkipped:5`, `wakeReason.reason:'completed'`, `commitCount:20`. The advisory preview fields (`wouldWakeNow`, `wakeTriggers`) from `src/farmbench/tools/registry/clock.ts#clockToolEntries:71-98` are preserved alongside the executed outcome at `dispatcher.ts:1403-1419` — the tool is not notice-only.
- Reflections are suppressed, not silently lost: the same probe showed `sleepHasReflectionCommits:false` versus `singleHasReflectionCommits:true`, and `reflectionsSkipped:5` is reported in the envelope. This matches the documented "sleep suppresses reflection windows" behavior in `phase-controller.ts#SleepWakeReason:34-45`.
- Mid-day sleeps work. Starting at day 1 afternoon (tick 1), `wake_in_days:3` reached day 4 morning (tick 12) with 12 commits covering `1:afternoon … 3:night` — every intervening phase settled once.
- Horizon clamping is real for sleep: `dispatcher.ts#clampSleepToHorizon:725-737` reduced a 10-day request to 2 days against `horizonEndAbsoluteDay = absoluteRunDay(0,3)`, returning `clampedToDays:2`, ending day 3 morning tick 8.
- `MAX_END_DAY_TRANSITIONS = PHASES.length + 1 = 5` (`phase-controller.ts:26`) bounds each cascade; `advanceSleepDays:316` uses `wakeInDays * MAX_END_DAY_TRANSITIONS` as a runaway guard. Bankruptcy is checked before each step (`phase-advance.ts:300-307`), so a frozen clock stops the loop rather than spinning.

## What is broken or missing for an AI agent

- **The horizon clamp is sleep-only.** `clampSleepToHorizon` is invoked only at `dispatcher.ts:1266` (`rest_until_fit`) and `dispatcher.ts:1394` (the `end_phase` sleep branch). The ordinary `end_phase`, `end_day`, and `advance_one_day` branches (`dispatcher.ts:1213-1261`, `:1421`) never consult `horizonEndAbsoluteDay`. Probe `probe-horizon.ts`: with `horizonEndAbsoluteDay:2` (day 3), 14 ordinary advances all returned `OK` and reached `ticks:14, day:4`, `exceededHorizon:true`. A season's `attempt.ts:471-476` outer loop checks the horizon between provider days, but the dispatcher itself does not enforce it, so a single day's tool sequence can cross the boundary.
- **Sleep's per-phase commits are invisible in the envelope.** The agent sees `simulatedDays` and `reflectionsSkipped` but not the list of phases/ticks committed, so it cannot independently confirm the documented "every simulated phase commits" guarantee through the public surface; this audit had to attach a recording store to observe it.

## Fix

1. Add a horizon guard to the dispatcher's phase-advance path: before `advanceSessionPhase` in the `end_day`/`advance_one_day` branch (`dispatcher.ts:1213-1238`) and the ordinary `end_phase` branch (`:1421-1429`), reject with `HORIZON_REACHED` (or clamp) when `absoluteRunDay(yearIndex, day) >= horizonEndAbsoluteDay`. Add a regression test using the `probe-horizon.ts` scenario.
2. Include the committed phase/tick list from `advanceSleepDays` in the `end_phase` sleep envelope alongside `simulatedDays`, so sleep settlement is auditable without a persistence hook.
3. Keep `parseSleepRequest`/`MAX_END_DAY_TRANSITIONS` as the single shared parser/bound (they are live in both tool and dispatcher — `clock.ts:36` tool validation and `dispatcher.ts:1392`), and add the same horizon guard to `advance_one_day` docs in `lat.md/simulation.md#Sleep and multi-day advance`.

## Evidence citations

`--seed 1` probe fields from `probe-sleep-commits.ts`: `sleep.ok`, `sleep.data.sleep.simulatedDays/reflectionsSkipped/wakeReason`, `sleep.commitCount:20`, `sleep_vs_single.phaseCommitTracesIdentical:true`, `sleep_vs_single.sleepHasReflectionCommits:false`, `sleep_from_afternoon.committedPhases`, `horizon_clamp.data.sleep.clampedToDays:2`; from `probe-horizon.ts`: `trace` (all `OK`), `finalTicks:14`, `exceededHorizon:true`. Source: `src/farmbench/runner/phase-advance.ts#advanceSleepDays:275-359`; `src/farmbench/runner/dispatcher.ts#clampSleepToHorizon:725-737`, `#invokeToolCore:1213-1261,1266,1391-1429`; `src/farmbench/runner/phase-controller.ts#parseSleepRequest:53-70`, `#MAX_END_DAY_TRANSITIONS:26`; `src/farmbench/tools/registry/clock.ts#clockToolEntries:11-109`. Docs: `lat.md/simulation.md#Sleep and multi-day advance`, `lat.md/runner-internals.md#Phase control and reflection`.
