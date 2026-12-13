# Findings and fixes

Severity-ranked, source-verified on this tree. No runtime probes were executed (source-only batch), so every finding cites a file/symbol pair and its live-caller chain instead of an observed dispatcher result.

Counts: Critical 0 · High 0 · Medium 1 · Low 6.

- [FB-01-01 - Multi-day sleep can step past the attempt horizon (Medium)](#fb-01-01)
- [FB-01-02 - PHASE_WINDOWS hours are advisory, not the tick cadence (Low)](#fb-01-02)
- [FB-01-03 - wake_in_days=1 degrades to one phase while reported as a sleep (Low)](#fb-01-03)
- [FB-01-04 - Observation `systems` is a state-derived guess, not the live set (Low)](#fb-01-04)
- [FB-01-05 - No crop-year progress readout in the observation (Low)](#fb-01-05)
- [FB-01-06 - Night gate rejects documented dry_run previews and advertises rejected tools (Low)](#fb-01-06)
- [FB-01-07 - Year-boundary snapshot condition is off by one (Low)](#fb-01-07)

## FB-01-01

**Multi-day sleep can step past the attempt horizon.** Medium.

- Where: `src/farmbench/runner/dispatcher.ts#clampSleepToHorizon` (`:838-850`), sleep branch `:1566-1594`; consumer `src/farmbench/runner/phase-advance.ts#advanceSleepDays` (`:294-382`); horizon source `src/farmbench/season/attempt.ts#executeAttemptInner` (`:426-430,458`), unclamped `simulatedDays` (`:542-547`), stewardship horizon (`:594`).
- Live-caller chain: `season/attempt.ts#executeAttemptInner` sets `horizonEndAbsoluteDay` -> `createSession` -> `dispatcher.ts#invokeTool` -> `invokeToolInternal` (`end_phase` with `wake_in_days`) -> `parseSleepRequest` -> `clampSleepToHorizon` -> `advanceSleepDays` -> `advanceInteractivePhase` -> `facade.ts#endPhase`.
- Why it is a defect: `Math.max(1, remaining)` returns 1 at `remaining <= 0`, and a 1-day sleep advances a full day. The attempt can end at absolute day `target + 1` with `simulatedDays = days + 1`, contradicting the declared horizon and inflating horizon-derived stewardship. It also bypasses the `end_phase` horizon hold, which only applies when `wake_in_days` is absent (`dispatcher.ts:1322-1333`).
- Fix: return a zero-day/no-op (or `LIMIT_REACHED`) when `remaining <= 0`; clamp to `Math.max(0, remaining)`; in `executeAttemptInner` assert `simulatedDays <= days` and `absoluteRunDay(...) <= targetAbsoluteDay`. Also key the hold on `parseSleepRequest(args) !== null` rather than one alias.
- Evidence status: source-verified; not re-probed.

## FB-01-02

**PHASE_WINDOWS hours are advisory, not the tick cadence.** Low.

- Where: `src/farmbench/engine/clock.ts#PHASE_WINDOWS` (`:20-49`), `advancePhase` (`:100-131`), `clockAtTick` (`:82-97`); hour consumers `src/farmbench/engine/scheduler/capacity.ts:502-506`, `src/farmbench/engine/market-system.ts:529-530`, `src/farmbench/engine/automation-effects.ts:623-624`.
- Live-caller chain: `runTick` -> `advancePhase` advances one quarter of a day per phase; `markets` tick system -> `stepMarketPrices` + `advanceWetHoldingClocks(elapsedHours)` where `elapsedHours` is the window length; `scheduler` -> `phaseCapacity` -> `overlapWithDaylight(window.startHour, window.endHour, ...)`.
- Why it is a defect: the clock gives every phase 6 simulated hours (four per 365-day year) while windows declare 6/5/4/9. No caller enforces `startHour`/`endHour` at a phase transition, and the clock has no hour coordinate, so "a phase begins and ends at the documented tick" is not expressible. Hour-based accruals and tick-based accruals disagree per phase (they agree over a full day).
- Fix: one authority. Either derive hours from `24 / PHASES_PER_DAY` at the three call sites, or add `hourOfDay` to `SimClock` and advance it by the window length, enforcing the window in `advancePhase`. Publish the phase->tick table in `lat.md/core-primitives.md#Calendar`.
- Evidence status: source-verified; not re-probed.

## FB-01-03

**wake_in_days=1 degrades to one phase while reported as a sleep.** Low.

- Where: `src/farmbench/tools/registry/clock.ts:38-50` (accepts 1-30), `src/farmbench/runner/phase-controller.ts#parseSleepRequest` (`:53-70`, rejects `<= 1`), `src/farmbench/runner/dispatcher.ts:1595-1604` (single-phase branch).
- Live-caller chain: `end_phase` tool -> `invokeToolInternal` -> `parseSleepRequest` -> null -> `advanceInteractivePhase` once.
- Why it is a defect: the envelope still carries the tool's `sleep.days = 1` preview, but only one quarter day is simulated. An agent cannot distinguish this from a one-day sleep except by counting ticks.
- Fix: reject 1 in the schema (minimum 2), or make 1 mean a one-day sleep; make `sleep.days`/`simulatedDays` always agree.
- Evidence status: source-verified; not re-probed.

## FB-01-04

**Observation `systems` is a state-derived guess, not the live set.** Low.

- Where: `src/farmbench/engine/observe.ts#observedSystemNames` (`:3120-3128`), `buildObservation` (`:3670`); caller `src/farmbench/tools/registry/observe.ts:315-360` (does not pass `systemNames`); truth `src/farmbench/engine/systems.ts:142-231`.
- Live-caller chain: `get_observation` tool -> `buildObservation` -> `observedSystemNames(state)` -> `standardSystemNames({events:{}, animals?, apiary?, supplyShocks?})`.
- Why it is a defect: it always lists `events`, omits `livestock`/`apiary` when there are no herds/colonies even though those systems always run when the catalog provides them, and omits `competitors`. The agent's view of "what ticks" can be wrong.
- Fix: thread `session.expectedSystems` into `get_observation` as `options.systemNames`; add `competitors` when the arena exists.
- Evidence status: source-verified; not re-probed.

## FB-01-05

**No crop-year progress readout in the observation.** Low.

- Where: `src/farmbench/engine/observe.ts#Observation` (`:2256-2261`), `DateObservation` (`:1746-1756`), population (`:3634-3639`).
- Live-caller chain: `get_observation` -> `buildObservation` -> fields; agent prompt repeats `day (yearIndex)` each round (`src/farmbench/providers/prompt.ts:622`).
- Why it is a defect: tick and day are exposed, but not tick-within-year, ticks remaining, or percent. The agent must multiply by `PHASES_PER_DAY` and reason across years in a long context.
- Fix: add `cropYearTick`, `ticksRemaining`, `cropYearProgressPct` to `Observation` (pure readout; observations are not hashed state).
- Evidence status: source-verified; not re-probed.

## FB-01-06

**Night gate rejects documented dry_run previews and advertises rejected tools.** Low.

- Where: `src/farmbench/runner/dispatcher.ts#invokeToolCore` night gate (`:1164-1184`); `src/farmbench/tools/dry-run.ts#withDryRun` (`:64-76`, does not set `readOnly`); `src/farmbench/tools/registry-types.ts#isReadOnlyTool` (`:128-133`); `src/farmbench/tools/registry.ts#availableToolsForState` (`:955-984`); `src/farmbench/runner/dispatcher.ts#availableTools` (`:1632-1656`). Documented claim: `lat.md/simulation.md#Phase clock` ("dry_run previews ... remain callable").
- Live-caller chain: provider at night -> `invokeTool` -> `invokeToolCore` -> `isReadOnlyTool(tool)` false for a mutating tool even with `dry_run: true` -> `PHASE_NOT_ALLOWED`. `availableTools` in the same envelope lists that tool because it is phase `'*'`.
- Why it is a defect: a documented agent capability is not implemented, and the advertised tool list contains calls the gate will reject - a dead end for an unattended agent.
- Fix: exempt `dry_run` at the night gate (or route dry runs before it), and filter `availableTools` at night with the same predicate the gate uses; otherwise correct the lat.md claim.
- Evidence status: source-verified; not re-probed.

## FB-01-07

**Year-boundary snapshot condition is off by one.** Low.

- Where: `src/farmbench/persistence/run-store.ts#commitPhaseImpl` (`:1195-1201`); tick source `src/farmbench/runner/phase-advance.ts:162-174`.
- Live-caller chain: `advanceSessionPhase` -> `commitSessionPhase` -> `store.commitPhase` -> `commitPhaseImpl(tick = completedClock.ticks)`.
- Why it is a defect: the night close of day 365 commits tick 1459, so `tick === TICKS_PER_CROP_YEAR` (1460) fires only at the next morning close, storing a post-morning state, and never fires for later years (2920, ...). No data is lost because night closes always snapshot, but the special case is misleading.
- Fix: key on the completed clock (`day === 365 && phase === 'night' && yearIndex` boundary) or `tick % TICKS_PER_CROP_YEAR === TICKS_PER_CROP_YEAR - 1`.
- Evidence status: source-verified; not re-probed.
