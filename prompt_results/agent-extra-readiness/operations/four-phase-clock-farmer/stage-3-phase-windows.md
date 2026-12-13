# Stage 3 - Phase windows

Are `PHASE_WINDOWS` boundaries enforced so a phase begins and ends at the documented tick?

## What works

- `PHASE_WINDOWS` (`src/farmbench/engine/clock.ts:20-49`) declares the four phases with hours and round budgets: morning 06-12 (5 rounds), afternoon 12-17 (4), evening 17-21 (4), night 21-06 (0, non-interactive). `MAX_REFLECTION_ROUNDS` adds 3 and `MAX_ROUNDS_PER_DAY` totals 16 (`src/farmbench/engine/clock.ts:52-58`).
- Round budgets are enforced at three live layers:
  - Dispatcher: `invokeToolCore` rejects everything but `end_phase`/`end_day` once `roundsUsed >= maxRounds` with `ROUND_BUDGET_EXHAUSTED` (`src/farmbench/runner/dispatcher.ts:1015-1030`), and `closePhaseAtRoundLimit` advances the phase when the budget closes (`src/farmbench/runner/dispatcher.ts:762-815`).
  - Provider loop: rounds per phase come from the same table (`src/farmbench/providers/session.ts:427-432`).
  - Prompt: the round budget line is rendered from the table (`src/farmbench/providers/prompt.ts:516`).
- Phase order is clock-owned: `PHASES` + `NEXT_PHASE` + `advancePhase` (`src/farmbench/engine/clock.ts:4,60-65,100-131`); night rolls into the next day/year.
- Night is non-interactive: `isInteractivePhase` gates the dispatcher (`src/farmbench/runner/dispatcher.ts:1164-1184`), read-only tools and phase-advance tools stay callable, and reflection admits only read-only tools plus `end_day`/`reflect`/memory (`src/farmbench/runner/dispatcher.ts:523-540`).
- The hour windows do have live consumers for hour math: field/capacity hours (`src/farmbench/engine/scheduler/capacity.ts:502-506`), wet-holding elapsed hours (`src/farmbench/engine/market-system.ts:529-530`), and dryer night hours (`src/farmbench/engine/automation-effects.ts:623-624`).

## What is broken or missing

- **`FB-01-02` (Low): the hour windows are not the tick cadence and are not enforced at transitions.** The clock advances every phase as exactly one quarter of a day (four phases per 365-day year, `src/farmbench/engine/clock.ts:100-131`), i.e. 6 simulated hours each. `PHASE_WINDOWS` instead declares 6/5/4/9 hours. No caller checks `startHour`/`endHour` when a phase begins or ends; `clockAtTick` cannot even express an hour of day. Hour-based accruals therefore use a different phase length than tick-based accruals: the night phase is 6 ticks but credits 9 hours of wet-holding/drying, the evening 6 ticks but 4 hours. Per day the hours still sum to 24, so there is no annual drift, but any "phase begins and ends at the documented tick" claim is unverifiable because no per-phase tick count is documented or enforced.
- **`FB-01-06` (Low): the night gate advertises tools it rejects and rejects documented `dry_run` previews.** `lat.md/simulation.md#Phase clock` says read-only reads, `dry_run` previews and phase-advance tools remain callable at night. In code the gate rejects any tool where `isReadOnlyTool(tool)` is false (`src/farmbench/runner/dispatcher.ts:1164-1184`); `withDryRun` does not change `readOnly` (`src/farmbench/tools/dry-run.ts:64-76`), so a mutating tool called with `dry_run: true` still returns `PHASE_NOT_ALLOWED`. Worse, `availableTools(session)` at night is built from the phase index only (`src/farmbench/tools/registry.ts:955-984`; `src/farmbench/runner/dispatcher.ts:1632-1656`), so it lists `phase: '*'` mutation tools that the gate will reject - an agent-visible dead end.
- Informational: `MAX_ROUNDS_PER_DAY` is exported publicly (`src/farmbench/public/engine-core.ts:27`) but has no internal consumer outside tests; as a public API constant that is acceptable, not a defect.

## How to fix

- `FB-01-02`: pick one authority. Either (a) treat `PHASE_WINDOWS` hours as labels and derive hour math from the tick cadence (6 h per phase), replacing `(endHour - startHour + 24) % 24` at the three call sites with a `HOURS_PER_PHASE = 24 / PHASES_PER_DAY` helper; or (b) keep the hours and add an hour coordinate to the clock (`hourOfDay`) that `advancePhase` moves by the window length, then enforce `startHour`/`endHour` in `advancePhase`. Document the phase->tick table either way.
- `FB-01-06`: exempt `dry_run` at the night gate (`rejectionRead || asRecord(args)['dry_run'] === true`), or run dry-run previews before the gate; and filter `availableTools` for night to the same predicate the gate uses so the list cannot advertise a call that is immediately rejected. Alternatively correct the lat.md sentence.

## Evidence

- `src/farmbench/engine/clock.ts:4,20-58,100-131`.
- `src/farmbench/runner/dispatcher.ts:762-815,1015-1030,1164-1184,1632-1656`.
- `src/farmbench/engine/scheduler/capacity.ts:502-506`; `src/farmbench/engine/market-system.ts:529-530`; `src/farmbench/engine/automation-effects.ts:623-624`.
- `src/farmbench/tools/dry-run.ts:64-76`; `src/farmbench/tools/registry.ts:218-236,955-984`.
- `lat.md/simulation.md#Phase clock`; `lat.md/core-primitives.md#Calendar`.
- Runtime: not re-probed.
