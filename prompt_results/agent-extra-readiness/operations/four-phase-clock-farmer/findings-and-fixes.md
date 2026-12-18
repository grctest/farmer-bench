# Findings and fixes — four-phase clock farmer

Severity-ranked. There are **no High or Medium findings**: the exact-tick canonical clock is live,
observable and correct in the current checkout. All findings are advisory/edge-case. Every entry
cites a file/symbol pair with its live-caller chain (operator forbade a fixed-seed dispatcher
probe, so no runtime-probed evidence exists).

## F1 [Low] Multi-day sleep clamp has a defensive gap at/beyond the attempt horizon

- **Where:** `src/farmbench/runner/dispatcher.ts#clampSleepToHorizon` (line 870):
  `return { ...request, wakeInDays: Math.max(1, remaining) };` when `remaining < request.wakeInDays`.
- **Live-caller chain:** `invokeTool` → `invokeToolDispatch` (dispatcher.ts:1047) → on `end_phase` OK
  with `wake_in_days` (lines 1651–1655) → `parseSleepRequest` (phase-controller.ts:41) →
  `clampSleepToHorizon` → `advanceSleepDays` (phase-advance.ts:287) → `advanceInteractivePhase` →
  `advanceSessionPhase` → `endPhase` → `runTick`. The parser/advance pair is also exercised by
  `lifecycle-drivers.ts#advanceDriverDay` via `phase-controller.ts#advanceDriverDay`.
- **Why it matters for the lens:** if `remaining <= 0` (a direct tool caller after the horizon has
  closed), `Math.max(1, remaining)` still returns a one-day sleep, so `advanceSleepDays` simulates a
  full extra day and pushes the clock to the next crop year instead of refusing. A published doc
  claims the opposite: `lat.md/tools.md#Dispatcher sessions` says `clampSleepToHorizon` "keeps
  multi-day sleeps inside the attempt horizon".
- **Reachability note (source-verified, not probed):** inside the standard provider loop
  (`season/attempt.ts` line 566: `while (absoluteRunDay(...) < targetAbsoluteDay)`), `remaining >= 1`,
  so a clamped sleep lands exactly on the exclusive horizon bound — tick 1460, the correct
  end-of-year state. The gap is therefore reachable only by a direct/dashboard caller at or past
  the horizon, not by a well-behaved `--seed 1` provider run. It is a defensive contract mismatch,
  not an observed clock defect.
- **Fix:** in `clampSleepToHorizon`, when `remaining <= 0` return a zero-day outcome (e.g.
  `wakeInDays: 0`) or a horizon-refusal `SleepRequest`, and make `advanceSleepDays` short-circuit
  without stepping when `wakeInDays <= 0`; alternatively throw a named `LIMIT_REACHED` from the
  clamp and let `invokeToolDispatch` envelope it. Add an explicit `absoluteRunDay` upper-bound
  guard inside `advanceSleepDays` so the sleep path cannot outlive the horizon even if called
  outside a provider loop. Align `lat.md/tools.md#Dispatcher sessions` with the new behavior.
- **Evidence:** source-verified + committed-artifact (`tools.md`).

## F2 [Low] `MAX_ROUNDS_PER_DAY` is published but never enforced

- **Where:** `src/farmbench/engine/clock.ts#MAX_ROUNDS_PER_DAY` (lines 54–58) = 10+10+10+10 = 40.
  Its only readers are re-exports/manifest: `public/engine-core.ts:27`, `public/engine.ts:615`,
  `api-manifest.json:125`.
- **Live-caller chain that *does* bound rounds:** `dispatcher.ts#maxRoundsForPhase` (lines 187–191)
  returns `PHASE_WINDOWS[phase].maxRounds` (or `MAX_REFLECTION_ROUNDS` in reflection);
  `invokeToolCore` enforces `ROUND_BUDGET_EXHAUSTED` at that per-phase limit (lines 1093–1106);
  `closePhaseAtRoundLimit` closes the phase at the limit. `MAX_REFLECTION_ROUNDS` is live;
  `MAX_ROUNDS_PER_DAY` is not.
- **Why it matters for the lens:** `lat.md/simulation.md#Phase clock` publishes a 40-round daily
  total. With no runtime reader, an agent that spends 10 rounds in each of three interactive
  phases plus 10 reflection rounds is bounded only phase by phase; the documented daily ceiling is
  advisory. This does not change tick arithmetic, but it is a published guarantee with no caller —
  the exact pattern the prompt asks to flag.
- **Fix:** either enforce the daily total in the dispatcher's round accounting (a per-day counter
  checked alongside `maxRoundsForPhase`), or rename the constant to a derived-documentation name
  (e.g. `PUBLISHED_MAX_ROUNDS_PER_DAY`) and state in `lat.md/simulation.md#Phase clock` that only
  per-phase limits are enforced.
- **Evidence:** source-verified (grep of all callers).

## F3 [Low] `PHASE_WINDOWS` hour fields are duration metadata, not phase-transition gates

- **Where:** `src/farmbench/engine/clock.ts#PHASE_WINDOWS` `startHour`/`endHour` (lines 11–49).
- **Live-caller chain:** `clock.ts#phaseWindow` is consumed by `engine/scheduler/capacity.ts#phaseCapacity`
  (line 483, `overlapWithDaylight(window.startHour, window.endHour, daylightHours)`),
  `engine/market-system.ts` (line 526, `elapsedHours`), `engine/automation-effects.ts` (line 815,
  night hours), and `persistence/run-manifest.ts` (line 74, timestamp hour). **No caller maps hours
  to ticks.** Phase transition is `clock.ts#advancePhase` (lines 99–131), driven only by
  `PHASES`/`NEXT_PHASE`/`DAYS_PER_CROP_YEAR`, and is called from `tick.ts#runTick`.
- **Why it matters for the lens:** `lat.md/simulation.md#Phase clock` presents "morning 06:00–12:00",
  "afternoon 12:00–17:00" etc. as the phase windows and asks whether a phase "begins and ends at the
  documented tick". In the engine a phase begins and ends at an **ordinal** tick boundary
  (`advancePhase`), not when a wall-clock hour is reached. The hour fields do real work (they size
  capacity/market/automation within a phase) but never gate the transition. This is a doc/source
  clarity gap, not a clock bug.
- **Fix:** state explicitly in `lat.md/simulation.md#Phase clock` that `startHour`/`endHour` are
  duration inputs for capacity, market-rhythm and automation math, while phase boundaries are
  ordinal ticks from `advancePhase`; or, if wall-clock gating is intended, validate them in
  `advancePhase`. Do not rely on the hour fields as a phase gate in new callers.
- **Evidence:** source-verified.

## F4 [Low] Scripted no-op year duplicates `1460` as a literal instead of using the constant

- **Where:** `src/farmbench/runner/dispatcher-scripted.ts#runDispatcherNoopYears` (line 45):
  `const requestedSteps = years * 1460;`.
- **Live-caller chain:** the loop at line 88 steps `invokeTool`/`invokeDirectTool` with
  `end_phase`/`end_day` until `clock.ticks - initialTicks >= requestedSteps`; the canonical constant
  `calendar.ts#TICKS_PER_CROP_YEAR` is not imported here. `lat.md/runner-internals.md#Scripted dispatch`
  documents "years * 1460 steps (four phases × 365 days)".
- **Why it matters for the lens:** `lat.md/core-primitives.md#Calendar` says the horizon is frozen
  at 365 days / 1460 ticks and that changing either invalidates golden hashes. A second, literal
  source of 1460 can silently drift from `TICKS_PER_CROP_YEAR` if the calendar constants ever
  change, breaking the no-op/golden-year parity that stage 8 relies on. Currently numerically
  correct.
- **Fix:** import `TICKS_PER_CROP_YEAR` from `../core/calendar.ts` and use
  `const requestedSteps = years * TICKS_PER_CROP_YEAR;`. Optionally assert in the result that the
  final tick delta equals `requestedSteps`.
- **Evidence:** source-verified.

## F5 [Info] No attempt-level artifact asserts that exactly 1460 phase records were committed

- **Where:** `src/farmbench/validity/gates.ts#evaluateReference` (lines 933–945) checks
  `reference.ticks === REFERENCE_TICKS`, where `REFERENCE_TICKS = DAYS_PER_CROP_YEAR * PHASES.length`
  (line 22). `persistence/run-store.ts#commitPhaseImpl` writes one day-log row per commit and chooses
  a snapshot at `tick === TICKS_PER_CROP_YEAR` (line 1296), but nothing counts the committed rows.
- **Live-caller chain:** `buildObservation` (`engine/observe.ts:4332–4336`) publishes `tick`,
  `yearIndex`, `day`, `phase`, `date` but no "ticks into crop year" summary; the attempt manifest
  (`season/attempt.ts`) records outcome/score/provenance without a committed-phase-record count.
- **Why it matters for the lens:** the 1460 figure is derived correctly in the V5 reference policy,
  but no artifact proves that a *given* fixed-seed year actually committed 1460 phase records. The
  count is inferable, not observable as a guaranteed field — exactly the "cosmetic vs. observable"
  distinction the prompt asks about.
- **Fix:** while collecting attempt evidence, assert `committed phase records === TICKS_PER_CROP_YEAR`
  and attach the count to the attempt manifest; add a derived `ticksIntoYear`/`ticksRemainingInYear`
  to `buildObservation` from `TICKS_PER_CROP_YEAR` so the agent can see crop-year progress directly.
- **Evidence:** source-verified + committed-artifact (`lat.md/validity.md#Publication gates`).

## F6 [Info] Doc says "twelve physics systems"; the canonical order exposes thirteen possible slots

- **Where:** `lat.md/design-decisions.md#Design decisions#Comparability contracts` (line 27):
  "`CANONICAL_SYSTEM_ORDER` names sixteen slots ... and the twelve physics systems run in that order
  every phase."
- **Live-caller chain:** `engine/tick.ts#CANONICAL_SYSTEM_ORDER` has 16 names; subtracting the three
  reserved slots (`clock`, `scoring`, `observation`, documented as non-tick in
  `lat.md/simulation.md#Tick ordering`) leaves **13** physics names. `engine/systems.ts#standardSystemNames`
  can return 13 (`climate, events, scheduler, agronomy, livestock, apiary, aquaculture, machinery,
  labor, markets, supplyShocks, competitors, finance`), and `facade.ts#endPhase` asserts exactly that
  set on every tick. The engine is self-consistent; only the doc count is off by one.
- **Why it matters for the lens:** the canonical system set is the comparability contract; a wrong
  published count can mislead an auditor reasoning about which systems settle each tick.
- **Fix:** change "twelve" to "thirteen" in `lat.md/design-decisions.md`, and enumerate the optional
  slots (events/livestock/apiary/supplyShocks/competitors) as conditional on catalog options, matching
  `standardSystemNames`.
- **Evidence:** source-verified + committed-artifact.

## Verified working (no finding)

- **source-verified** `calendar.ts#TICKS_PER_CROP_YEAR = DAYS_PER_CROP_YEAR(365) * PHASES_PER_DAY(4) = 1460`
  (line 14) is the sole canonical constant; `clock.ts#advancePhase` increments `ticks` by one per call
  and rolls day 365 into the next `yearIndex`.
- **source-verified** `tick.ts#runTick` advances the clock first, then iterates the supplied systems
  after `validateSystemOrder` (derived from `CANONICAL_SYSTEM_ORDER`) rejects unknown/duplicate/out-of-
  order names; `assertSameSystemSet` enforces the exact set when `expected` is supplied.
- **source-verified** `dispatcher.ts#createSession` binds `systems: createStandardSystems(...)` and
  `expectedSystems: standardSystemNames(...)`; `facade.ts#endPhase` asserts that set on every tick.
- **source-verified** each phase boundary runs `advanceSessionPhase` → `endPhase` → `runTick` once and
  commits once through `session-commit.ts#commitSessionPhase` → `run-store.ts#commitPhase`; evening
  cascades evening→night→morning with exactly one commit per tick.
- **source-verified** multi-day sleep (`phase-advance.ts#advanceSleepDays`) loops through
  `advanceInteractivePhase`, so every intervening phase commits; the suspected "skipped phase
  commit" seam is **not present**. Reflection windows are suppressed and counted, and critical
  alerts/bankruptcy wake early.
- **source-verified** `observe.ts#buildObservation` publishes `yearIndex`, `day`, `phase`, `tick`,
  `date` and enabling tools; `tools/registry/observe.ts#get_observation` (order 0, phase `*`) is the
  live caller; the dispatcher envelope adds `availableTools` and round metadata.
- **source-verified** all phase-controller helpers the docs name have live callers:
  `parseSleepRequest`, `criticalAlertIds`, `MAX_END_DAY_TRANSITIONS` (dispatcher/phase-advance),
  `closeDayIfReflecting` (called by `advanceDriverDay`), `advanceDriverDay` (lifecycle-drivers.ts:1712),
  and `phaseWindow` (capacity/market/automation).
- **source-verified** `run-config.ts#resolveRunConfig` forces `rulesetId: 'realism_v1'` with no switch;
  `core/rng.ts#uniform` is stateless by seed/stream/day/phase/index; `authorized-probe.ts#mixedRulesetRejection`
  is the documented no-op defensive guard (single ruleset) while the leaderboard rejects mixed
  seasons/duplicate runs.

## Resolved / changed since prior audit

The prior report in this folder was treated as a historical lead only. Source-first re-verification:
the clock core findings from that report still hold, and no clock defect was newly introduced.

- **Prior F1 (`MAX_ROUNDS_PER_DAY` never enforced):** still true — retained and re-evidenced as F2
  above (same caller set: public re-exports + manifest only).
- **Prior F2 (`PHASE_WINDOWS` hour fields are labels, not gates):** evidence changed. The hour fields
  now have live consumers beyond `run-manifest.ts` — `scheduler/capacity.ts#phaseCapacity`,
  `engine/market-system.ts`, `engine/automation-effects.ts` — so "labels" is too strong. They still
  do **not** gate phase transitions (`advancePhase` is ordinal); retained as a doc-clarity finding F3.
- **Prior F3 (sleep can advance one day past the declared horizon):** function body unchanged
  (`Math.max(1, remaining)` still present). Reachability re-analysis: inside the standard provider
  loop `remaining >= 1`, so a clamped sleep lands on the exclusive horizon bound (tick 1460, correct
  end-of-year); the overshoot is only reachable by a direct caller at/past the horizon. Retained as
  F1 with that reachability note and a doc-contradiction citation (`tools.md`).
- **Prior F4 (no explicit 1460-record evidence summary):** still true — retained as F5 above.
- **New this run:** F4 (literal `1460` in `runDispatcherNoopYears`) and F6 (doc "twelve" vs 13
  canonical physics slots).
- **Suspected dead/advisory seam from the prompt:** "multi-day sleep may skip a phase commit" —
  **disproved by source**; the sleep path drives the same per-phase commit cascade as single-step
  advancement.
- **Runtime:** no fixed-seed probe or test was run this time; runtime behavior was not re-probed. All
  conclusions are static file/symbol evidence.
