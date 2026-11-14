# 01 — Single phase-transition authority; unified budgets; honest day counts (P0, do first)

Sources: BM-1, BM-2, BM-3, BM-7, BM-17 · EH-8 · CS-1.

## Goal

Exactly one owner moves the simulation clock. Provider loop, lifecycle drivers,
and human play *request* transitions; a single `PhaseController` (or equivalent
transition function) performs them, enforces the one budget table, advances the
correct number of phases, guards bankruptcy, and implements the advertised
multi-day sleep. After this task, simulated time can neither be skipped nor
doubled by any caller.

## Background (as-is)

- **Implementation note (Nov 2026):** probing during this task showed the
  `runPhaseLoop` double-day is currently *masked*: nightly activity (daily "Coop
  bedding" postings, new notices) trips reflection eligibility every day (30/30
  probed days), so `end_day` closes the window without advancing. The bug is a
  latent trap — any quiet day (or ruleset change) silently doubles simulated
  time with no test catching it. Fixed by making the close conditional; the
  quiet-day regression test models the incidental flag explicitly. `runProviderDay`
  itself never double-counted days (its tail only runs when the day is unchanged).
- `providers/session.ts:705-724` — after every phase round-loop, `runProviderDay`
  unconditionally calls `invokeTool(session, 'end_phase')`, even when the model
  already called `end_phase` or the dispatcher already closed the phase on round
  budget (`runner/dispatcher.ts:665-724`). One model `end_phase` therefore advances
  twice; an evening cascade can skip a whole day. The hazard is documented in a
  test comment (`tests/unit/providers/session-day-loop.test.ts:15-20`) but the
  production loop still permits it.
- `providers/session.ts:401` vs `engine/clock.ts:18-47` vs
  `runner/dispatcher.ts:78-82` — provider default budget is 5 rounds for every
  phase; the dispatcher enforces `PHASE_WINDOWS` (5/4/4/0). Afternoon/evening get
  closed by the dispatcher before the provider loop expects it (which then
  triggers the double-advance above). `roundsLeft` reports the dispatcher budget,
  not the provider's effective budget.
- `runner/lifecycle-drivers.ts:1105-1116` — `runPhaseLoop` calls `end_phase` three
  times (morning→afternoon→evening→morning via the evening cascade at
  `runner/dispatcher.ts:579-590`) and then calls `end_day`, which advances a full
  extra day when `reflectionPhase` is false. A 30-day `noop_loop`/`null`/
  `dairy_day_loop`/`apiary_season_loop`/`cash_out` request can simulate ~60 days
  while `DriverResult.days` still reports 30. The direct path
  (`runner/scripted.ts:795-860`) cascades evening identically, so both paths
  double-advance.
- `runner/dispatcher.ts:974-978` and `runner/scripted.ts:801-807` — `end_day`
  loops `while (phase !== 'morning')` with no bound; `endPhase` returns the run
  unchanged when bankrupt (`engine/facade.ts:213-215`), so bankruptcy mid-cascade
  spins forever. Two independent copies of the same loop (fix both or, better,
  extract one helper).
- `tools/registry/clock.ts:17-19,35-106` advertises `wake_in_days=1-30`
  ("engine simulates skipped days") with interrupt modes and a quiet-day floor,
  and validates the range — but the handler returns unchanged state plus advisory
  data, and the dispatcher advances exactly one phase regardless. Engine helpers
  `criticalWakeAlerts` / `shouldWakeEarlyForAlerts` / `quietDayHint`
  (`engine/realism/zone-observation.ts:49-89`) have no runner consumer. Advertised
  behavior with no wiring: integrate, don't delete.

## End state

1. One transition entry point, e.g. `requestTransition(session, { kind:
   'phase_end' | 'day_end', wakeInDays?, interrupt? })`, owned by the runner.
   Direct tool path and dispatcher path both call it. No backstop `end_phase`
   anywhere; the provider loop and drivers only advance when the clock has not
   already moved.
2. One budget table: `PHASE_WINDOWS[phase].maxRounds` is the only default.
   An operator override, if kept, is threaded into *both* provider and
   dispatcher so they agree; `roundsLeft` equals the enforced limit.
3. `runPhaseLoop` advances exactly one day per iteration on both execution paths;
   `DriverResult.days`/`ticks` satisfy `ticks === days × 4` modulo documented
   preludes. A shared day-advance helper replaces the two `end_day` loops, with
   a transition-count guard and a bankruptcy break.
4. Multi-day sleep is implemented (not described-away): quiet-day floor enforced
   via `quietDayHint`, early wake via `criticalWakeAlerts`/`shouldWakeEarlyForAlerts`
   when `interrupt: 'critical'`, and every sleep records
   `{ requestedDays, simulatedDays, wakeReason }` in transcript + persistence.
   Until then, the tool description must not promise what the runner cannot do —
   but the args, helpers, and validation stay (preservation-first).

## Step plan

1. **Failing tests first** (do not skip; these are the task's compass):
   - `ticks === days × 4` per `runPhaseLoop` driver on **both** execution paths
     (pick `noop_loop`, `null`, `dairy_day_loop`); confirm ~2× over-advance today.
   - Double-advance regression: scripted provider calls `end_phase` in round 1
     vs lets the loop close the phase → identical `finalHash` **and** identical
     simulated days. Confirm divergence today.
   - Budget agreement: at round 0, `envelope.roundsLeft` equals the provider's
     configured limit for morning/afternoon/evening. Confirm mismatch today.
   - Wake: `end_phase` with `wake_in_days: 3` on a quiet day simulates 3 days
     and records `{ requestedDays: 3, simulatedDays, wakeReason }`. Confirm the
     single-phase behavior today (this test defines the BM-17 contract).
2. Extract the transition helper: `requestTransition(session, request)` wrapping
   `advanceSessionPhase`/`advanceInteractivePhase` + budget diagnostics +
   transcript commit. Keep behavior identical at this step (pure move).
3. Migrate call sites one by one: provider-loop backstop → conditional advance
   (only when clock unmoved); `runPhaseLoop` → single-day helper (three
   `end_phase` then `end_day` **only** when a reflection window is open);
   `play.ts` → same helper. Run the new tests after each migration.
4. Unify budgets: provider default reads `PHASE_WINDOWS`; thread any override
   into session creation **and** `closePhaseAtRoundLimit`; assert equality in a
   unit test per phase.
5. Implement sleep: N-day advance with per-day alert checks, early wake on
   critical alerts for `interrupt: 'critical'`, full passthrough for `'none'`.
   Reflection windows are *suppressed and counted* (not woken): nightly activity
   trips eligibility daily, so waking would make multi-day sleep unusable on any
   active farm; the model chose not to interact, so the window is auto-closed
   like any unreflected day close (scratchpad cleared once at sleep end on the
   dispatcher path). Record `{ requestedDays, simulatedDays,
   reflectionsSkipped, wakeReason, quietDay }` in the envelope; preserve the
   tool's advisory preview (`wouldWakeNow`, `wakeTriggers`) in the same `sleep`
   object (pinned by `agent-i-observability.test.ts` — do not clobber it).
6. Replace both `end_day` loops with the shared helper (guard:
   `transitions > PHASES.length + 1` → throw; bankruptcy → break with a
   `bankrupt` stop record).

## Acceptance criteria

- [ ] Day-count invariant green for every `runPhaseLoop` driver × both paths.
- [ ] Double-advance regression green (model `end_phase` ≡ loop close).
- [ ] Budget agreement green per phase; one budget table (grep shows a single
      `maxRounds` default source).
- [ ] No unconditional/backstop `end_phase` remains in provider or driver loops
      (grep `end_phase` shows only helper + tool definition + tests).
- [ ] `end_day` cannot loop forever: bankruptcy-break + transition-guard tests.
- [ ] Wake behavior tests green with recorded `{ requestedDays, simulatedDays,
      reflectionsSkipped, wakeReason }` (new phase-ownership sleep tests plus the
      updated `agent-i-observability` sleep test, which now also pins immediate
      critical wake with unmoved clock and 7-day `interrupt: 'none'`
      completion); helpers `criticalWakeAlerts`/`quietDayHint` have runner
      callers (not just a tool description).
- [ ] `bun run check` + `bun test` green; any tick/hash movement gets a
      CHANGELOG `Comparability:` note + `Golden-Update` trailer.

## Verification

- `bun run check` (lint, types, arch, orphans, catalog) + `bun test`.
- Targeted: `tests/unit/providers/session-day-loop.test.ts`,
  lifecycle-driver suites, `tests/unit/engine/*tick*`, `tests/unit/runner/*phase*`
  (run the day-count tests with `--years 2` equivalents where supported).

## Fidelity guardrails (non-negotiable)

- Never "fix" day counts by deleting phases, sleeps, or reflection windows to
  make numbers match. The surviving behavior is the higher-fidelity union:
  evening cascade + reflection + sleep all stay.
- Both execution paths (`direct`, `dispatcher`) must produce identical hashes
  for identical ops; if they diverge, the bug is in the unification, not a
  reason to drop a path.
- Tick/hash comparability *will* break (that is expected): sequence golden
  updates once, after task 05 if NAV also moves, with one trailer.

## Risks / notes

- Reflection interplay: evening cascade sets `reflectionPhase`; the day helper
  must preserve the "close reflection without advancing" semantics
  (`dispatcher.ts:965-993`, `scripted.ts:795-814`). Test reflection and
  non-reflection days separately.
- Wake changes driver horizons and season `daysPerAttempt` accounting: simulated
  days must be derived from ticks, never from the request, everywhere downstream
  (feeds task 05/09).
