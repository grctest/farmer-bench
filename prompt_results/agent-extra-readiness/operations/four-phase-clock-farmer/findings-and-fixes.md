# Findings and fixes — four-phase-clock farmer

Severity order: Critical → High → Medium → Low. Every finding cites a file/symbol pair with its live-caller chain or a fixed-seed `--seed 1` probe that produced the observed result; probe commands and raw fields are indexed in [README.md](README.md). No Critical defect was found in the 1460-tick commit core (365 × 4 canonical phase commits, exact year closure, identical seed-1 replay), so this list starts at High.

---

## F1 — High: ordinary clock advance ignores `horizonEndAbsoluteDay`; an agent can run past the 365-day year

**File/symbol:** `src/farmbench/runner/dispatcher.ts#clampSleepToHorizon:725-737` is the *only* horizon clamp. Its live callers are exactly two: `dispatcher.ts:1266` (`rest_until_fit`) and `dispatcher.ts:1394` (the `end_phase` sleep branch). The ordinary `end_phase` branch (`dispatcher.ts:1421-1429`), the `end_day`/`advance_one_day` branch (`dispatcher.ts:1213-1261`), and `advanceSessionPhase` (`phase-advance.ts:98-161`) never read `session.horizonEndAbsoluteDay` (`dispatcher.ts:246`, set by `createSession:411` from `src/farmbench/season/attempt.ts:429`).

**Live-caller chain:** `createSession:360-424` (horizon set) → `invokeToolCore` → ordinary `end_phase` at `:1421` → `advanceInteractivePhase` (`phase-advance.ts:210-252`) → `advanceSessionPhase` (`:98-161`) → `facade.ts#endPhase:232-289` → `tick.ts#runTick:72-98`. No node in that chain consults the horizon.

**`--seed 1` probe:** `probe-horizon.ts` with `horizonEndAbsoluteDay = absoluteRunDay(0,3) = 2`. Fourteen consecutive `end_phase`/reflection-`end_day` calls all returned `code:'OK'`; final `{ticks:14, day:4, phase:'evening'}`, `exceededHorizon:true`. Contrast `probe-sleep-commits.ts`: a 10-day sleep under the same horizon was clamped to 2 days and stopped at day 3 tick 8 with `clampedToDays:2`.

**Impact:** the exact-tick year is a driver convention, not a dispatcher invariant. A tool-calling agent can emit more than 1460 ticks in an "attempt"; season runs only avoid this because `attempt.ts:471-476` checks the horizon between provider days, so a single day's tool sequence can still cross the boundary.

**Fix:** (1) add a guard at the top of the `end_day`/`advance_one_day` branch (`dispatcher.ts:1213`) and the ordinary `end_phase` branch (`:1421`) that rejects with `HORIZON_REACHED` when `absoluteRunDay(clock.yearIndex, clock.day) >= horizonEndAbsoluteDay`; (2) pass the same guard into `advanceSessionPhase` so direct callers (play/scripted) cannot bypass it; (3) add a regression test mirroring `probe-horizon.ts` that asserts no `OK` advance moves past the declared day and that a 1460-tick year closes exactly on `clockAtTick(1460)`.

---

## F2 — High: `TICKS_PER_CROP_YEAR` is published but has no live caller; the driver hardcodes 1460

**File/symbol:** `src/farmbench/core/calendar.ts#TICKS_PER_CROP_YEAR:8` is defined as `DAYS_PER_CROP_YEAR * PHASES_PER_DAY`. Static search across `src/`, `tests/`, and `scripts/` finds only that definition and a bare re-export at `src/farmbench/runner/limits.ts:25`. The actual no-op year length is `src/farmbench/runner/dispatcher-scripted.ts#runDispatcherNoopYears:46`: `const requestedSteps = years * 1460;`. Year loops in `scripted.ts:192` and `lifecycle-drivers.ts:1282` use literal 365. The engine itself advances by `PHASES`/`PHASES_PER_DAY` in `src/farmbench/engine/clock.ts#advancePhase:100-131` (`:86`, `:119`), never by the year-total constant.

**Live-caller chain:** `bun run farmbench run --seed 1` → `cli.ts#runCli` → `runRunCommand` → `runDispatcherNoopYears:36-49` → literal `1460` → `endPhase`/`runTick`. The chain never touches `calendar.ts#TICKS_PER_CROP_YEAR`.

**`--seed 1` probe:** `probe-orientation.ts` reported `constants.TICKS_PER_CROP_YEAR:1460`, `product_matches_1460:true`; `bun run farmbench run --seed 1` reported `steps:1460`; the scripted driver reported `ticks:1460`. Behavior is correct today, but the value the engine steps by is a literal, not the named primitive documented at `lat.md/core-primitives.md#Calendar`.

**Impact:** any future calendar change (days/year or phases/day) updates the published constant but silently leaves drivers, horizons, and golden baselines on 1460, breaking the comparability contract in `lat.md/architecture.md#Rulesets and comparability` without a failing check.

**Fix:** (1) import `TICKS_PER_CROP_YEAR` in `dispatcher-scripted.ts` and replace line 46 with `years * TICKS_PER_CROP_YEAR`; (2) replace literal 365 loops with `DAYS_PER_CROP_YEAR` and derive `SEASON_HORIZON_DAYS` (`season/manager.ts:8`) from it; (3) add a compile-time/unit assertion `TICKS_PER_CROP_YEAR === DAYS_PER_CROP_YEAR * PHASES.length` and expose it in the observation clock view.

---

## F3 — Medium: `night` commits 365 times but is never observable; the night mutation gate is unreachable in normal play

**File/symbol:** `src/farmbench/runner/phase-advance.ts#advanceInteractivePhase:210-252` performs two `advanceSessionPhase` calls when `phase === 'evening'` (lines 228-233): evening→night, then night→morning, inside one `end_phase` call. `src/farmbench/engine/observe.ts#buildObservation:895` publishes only the post-call clock (`yearIndex/day/phase/tick/date` at `:1965-1970`), so the intermediate night state is never seen. The night reject gate is `src/farmbench/runner/dispatcher.ts#invokeToolCore:1001-1022`, driven by `clock.ts#isInteractivePhase:139-141`.

**Live-caller chain:** `invokeToolCore:1421` → `advanceInteractivePhase:210-252` → two × `advanceSessionPhase:98-161` → `commitSessionPhase` (`session-commit.ts:61-94`) → `store.commitPhase`. Observation reads (`invokeTool 'get_observation'` → `registry/observe.ts#observeToolEntries:265` → `buildObservation`) happen only between tool calls, i.e. after both commits.

**`--seed 1` probe:** `probe-orientation.ts` short trace phase sequence `morning>afternoon>evening>morning>afternoon>evening>…` with tick increments `1,1,2` — no `night` observation. `probe-full-year.ts` commit trace: `night:365` (one commit per day at ticks 3, 7, 11, …), proving the phase runs while remaining invisible.

**Impact:** the persona's instruction to "count ticks at each phase boundary and reconcile observed phase order against documented windows" cannot be satisfied through the tool surface: the agent sees three phases per day and a two-tick jump. `lat.md/simulation.md#Phase clock`'s `PHASE_NOT_ALLOWED` guarantee describes live code with no reachable caller in the single-agent clock loop.

**Fix:** (1) add `committedPhases: [{phase, day, tick}]` to the `end_phase` envelope in `dispatcher.ts:1421-1429`, listing both commits of the evening cascade; (2) add a read-only `get_clock` tool callable at night so the fourth phase can be observed; (3) if night should stay commit-only, state that explicitly in `lat.md/simulation.md#Phase clock` and mark the dispatcher gate as a defensive boundary for other entry points.

---

## F4 — Medium: commit ledger is 1824 rows for 1460 ticks, with 364 duplicate tick ids

**File/symbol:** `src/farmbench/runner/phase-advance.ts#advanceSessionPhase:147-159` commits `completedClock.ticks` (pre-advance: 0…1459), while `#persistReflectionResolution:164-207` commits `session.run.state.clock.ticks` (post-advance), reusing ticks 4, 8, …, 1456 that also belong to the next morning commit. Both flow through `src/farmbench/runner/session-commit.ts#commitSessionPhase:61-94` with `payload.kind === 'phase_resolution'` (set at `phase-advance.ts:153` and `:191`), so reflection is indistinguishable by kind.

**Live-caller chain:** `end_phase`/`end_day` → `advanceInteractivePhase` → `advanceSessionPhase` (canonical commit) and → `persistReflectionResolution` when `end_day` closes a reflection window (`dispatcher.ts:1213-1221`) → `commitSessionPhase` → `store.commitPhase`. `probe-full-year.ts` installed a recording `SessionPersistence` at this exact seam.

**`--seed 1` probe:** `probe-full-year.ts` → `commitCount:1824`; `phaseCounts: {morning:365, afternoon:365, evening:365, night:365, reflection:364}`; `duplicatedTickCount:364` (sample `[4,8,12,16,20]`); `missingTickCount:1` (`[1460]`); `everyCommitKindPhaseResolution:true`. Two seed-1 runs produced identical traces, so the defect is representational, not nondeterminism.

**Impact:** an agent that verifies "1460 canonical ticks" by counting snapshot rows or distinct tick ids gets 1824 and 1459 respectively, and sees a fifth commit phase (`reflection`) not present in `PHASES`. The documented "every simulated phase still commits" (`lat.md/simulation.md#Sleep and multi-day advance`) is true but not countable.

**Fix:** (1) stamp reflection commits with `kind:'reflection_resolution'` and a distinct coordinate (e.g. `commitSeq`, or `tick = completedClock.ticks` plus `reflectionForDay`) in `persistReflectionResolution:185-206`; (2) add a monotonic `phaseCommitIndex` (1…1460) to canonical commits in `advanceSessionPhase:147-159`; (3) publish `ticksCommitted = clock.ticks` and `canonicalPhaseCounts` in a read-only evidence view so counting is unambiguous.

---

## F5 — Medium: `PHASE_WINDOWS` hour bounds are not tick boundaries; agent cannot reconcile window vs tick

**File/symbol:** `src/farmbench/engine/clock.ts#PHASE_WINDOWS:20-49` exposes `startHour`/`endHour` (6–12, 12–17, 17–21, 21–6). Live callers use them only as durations: `src/farmbench/engine/scheduler/capacity.ts#phaseCapacity:110-117` computes `windowHours = (endHour - startHour + 24) % 24` and daylight overlap; `src/farmbench/engine/market-system.ts#createMarketSystem:161-163` computes wet-holding `elapsedHours`. The phase boundary itself comes from `src/farmbench/engine/clock.ts#advancePhase:100-131` walking `PHASES:4` (no window field). `lat.md/simulation.md#Phase clock` describes the windows as the phase clock, which implies hour-based tick placement.

**Live-caller chain:** `runTick:89` → `advancePhase` (PHASES only); in parallel, `createStandardSystems` → `createSchedulerSystem` → `phaseCapacity:110-117` and `createMarketSystem:161-163` → `phaseWindow:134-136` → `PHASE_WINDOWS`. So the table is live, but only for capacity/spoilage duration, never for boundary placement.

**`--seed 1` probe:** `probe-orientation.ts` echoed the full table and produced ticks `0,1,2,4,5,6,8,…` (4 phase-ends/day), not hour-derived boundaries; `buildObservation` exposes no `window` or `ticksRemainingInPhase` (`has_ticks_per_crop_year_field:false`).

**Impact:** a docs-grounded agent expects phases to begin/end at 06:00/12:00/17:00/21:00 tick coordinates; the runtime uses 4 equal phase-ends per day and the agent is given no field to reconcile the two.

**Fix:** (1) clarify `lat.md/simulation.md#Phase clock` that tick boundaries derive from `PHASES`/`PHASES_PER_DAY` and that hour fields are duration inputs; (2) add an invariant that `PHASES.length === Object.keys(PHASE_WINDOWS).length` and the windows partition 24 hours; (3) include the active `phaseWindow` and `ticksRemainingInPhase = 1 - (clock.ticks % PHASES_PER_DAY)` in the observation clock view.

---

## F6 — Low: multi-day sleep is in the `end_phase` schema but absent from the provider prompt cheat-sheet

**File/symbol:** `src/farmbench/tools/registry/clock.ts#clockToolEntries:19-20` describes `end_phase` with `wake_in_days=1-30` and `interrupt=critical|none`, and `src/farmbench/tools/registry.ts#exportToolSchemas:562-587` publishes those keys. The text-only agent's cheat-sheet is built in `src/farmbench/providers/prompt.ts#buildDayPrompt` (table at `:101`, renderer at `:481`) and covers work-order activation, machine breakdown, planting, reflection, reads, storage, and hauling, but not clock arguments.

**`--seed 1` probe:** `probe-schema.ts` → `end_phase.schemaPresent:true`, `end_phase.hasWakeInDays:true`, `end_phase.hasInterrupt:true`, `validateToolArgs({wake_in_days:5, interrupt:'none'}).ok:true`, while `prompt.mentionsWakeInDays:false` (the generated prompt does contain `end_phase`, `end_day`, `night`).

**Impact:** a text-only caller sees the tool name and a list of up to 200 tool names, but no guidance on the only multi-day advance; native tool-callers are fine. The bound sleep path is reachable but under-advertised relative to `lat.md/providers.md#Prompt module`'s described cheat-sheet.

**Fix:** add one cheat-sheet line in `prompt.ts` near `:101`/`:481`: `end_phase(wake_in_days=2..30, interrupt='critical'|'none')` — "simulates each intervening phase commit; horizon-clamped; critical wakes on critical alerts" — and include it only when the current phase is interactive.

---

## F7 — Low: no public clock-contract/run-identity tool; agent cannot cite the tick evidence it is asked to verify

**File/symbol:** `src/farmbench/engine/observe.ts#buildObservation:1965-1970` exposes only current coordinates; `src/farmbench/tools/registry/clock.ts#clockToolEntries:11-136` publishes only `end_phase`, `end_day`, `reflect`; `src/farmbench/runner/dispatcher.ts#availableTools:1453` offers no read-only identity tool. `stateHash` (`facade.ts:328-330`), `seed`, `catalogHash`, `expectedSystems` (`dispatcher.ts:255,414-415`) stay internal to the harness.

**`--seed 1` probe:** `clock_related_tools: ['advance_one_day','end_phase','end_day','reflect']` — all mutators; `orientation.has_ticks_per_crop_year_field:false`; the full-year commit trace was only capturable by injecting a fake `SessionPersistence` into `createSession`, not by any tool call.

**Impact:** the persona's evidence requirement ("a fixed-seed 365-day year produces observable evidence that 1460 canonical ticks hold") is satisfiable only through CLI JSON or source inspection, not through the public agent surface.

**Fix:** add a read-only `get_clock` tool returning `{tick, ticksPerCropYear, phase, phaseWindow, daysRemaining, phaseCommitIndex}` and a `get_run_identity` tool returning `{seed, rulesetId, catalogHash, expectedSystems, stateHash}`; back both with the same primitives used by the CLI so the numbers agree.

---

## Severity summary

| ID | Severity | One-line |
|---|---|---|
| F1 | High | Ordinary `end_phase`/`end_day` ignore the horizon; probe reached tick 14 past a day-3 horizon, all calls `OK` |
| F2 | High | `TICKS_PER_CROP_YEAR` has no live caller; no-op driver hardcodes `years * 1460` |
| F3 | Medium | `night` commits 365×/year but is never observable; night mutation gate unreachable in normal play |
| F4 | Medium | 1460 ticks produce 1824 commits with 364 duplicate tick ids and no row at tick 1460 |
| F5 | Medium | `PHASE_WINDOWS` hours are live only as capacities/spoilage durations, not tick boundaries |
| F6 | Low | `wake_in_days` is in the `end_phase` schema but missing from the prompt cheat-sheet |
| F7 | Low | No read-only clock/run-identity tool; tick evidence is CLI/source-only |

## Verified passing controls (not findings)

- 1460 phase-ends/year, 365 of each canonical phase, exact closure at `{yearIndex:1, day:1, phase:'morning', ticks:1460}`; CLI no-op `steps:1460` and scripted `ticks:1460`.
- `CANONICAL_SYSTEM_ORDER` enforced as index order by `tick.ts#validateSystemOrder:122-141` and as set by `#assertSameSystemSet:105-119`; seed-1 expected set is a subsequence with only reserved/conditional names omitted.
- `PHASE_WINDOWS[phase].maxRounds` enforced by `dispatcher.ts#maxRoundsForPhase:137-141` (probe: evening closed after 4 reads).
- Multi-day sleep commits every intervening phase: phase-commit trace identical to single-step; mid-day sleep and horizon clamp both correct (`lat.md/simulation.md#Sleep and multi-day advance` holds).
- Two `--seed 1` years have identical commit traces and final hash `8a648f99…`; dispatcher-driven year matches the CLI no-op hash.
