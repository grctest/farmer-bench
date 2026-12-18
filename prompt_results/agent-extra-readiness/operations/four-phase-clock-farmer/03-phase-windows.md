# Stage 3 — Phase windows

**Agent question:** are `PHASE_WINDOWS` boundaries enforced so a phase begins and ends at the
documented tick, and are the published round budgets real?

## Documented contract (committed-artifact)

- `lat.md/simulation.md#Phase clock`: four phases; morning 06:00–12:00, afternoon 12:00–17:00,
  evening 17:00–21:00 each get 10 rounds, night 21:00–06:00 gets zero; `MAX_REFLECTION_ROUNDS = 10`
  makes `MAX_ROUNDS_PER_DAY = 40`. `invokeToolCore` rejects mutations once `roundsUsed` reaches the
  phase limit, leaving only `end_phase`/`end_day` callable.
- `lat.md/core-primitives.md#Calendar`: the four phases are the crop-year base units.

## Source evidence (source-verified)

- `src/farmbench/engine/clock.ts#PHASE_WINDOWS` (lines 20–49) declares the four windows with
  `startHour`/`endHour`, `interactive` and `maxRounds` (10/10/10/0).
  `#MAX_REFLECTION_ROUNDS = 10`; `#MAX_ROUNDS_PER_DAY` (lines 54–58) sums them to 40.
- `src/farmbench/runner/dispatcher.ts#maxRoundsForPhase` (lines 187–191) returns
  `PHASE_WINDOWS[phase].maxRounds`, or `MAX_REFLECTION_ROUNDS` in reflection — this is the live
  per-phase budget.
- `src/farmbench/runner/dispatcher.ts#invokeToolCore` (lines 1093–1106) enforces
  `ROUND_BUDGET_EXHAUSTED` when `roundsUsed >= maxRounds` and the tool is not `end_phase`/`end_day`;
  `envelope`/`withCurrentRoundMetadata` emit `roundsLeft`, `phaseClosing` and `ROUND_BUDGET_LOW`.
  `#closePhaseAtRoundLimit` (lines 775–836) advances the phase when the budget closes.
- `src/farmbench/runner/dispatcher.ts#invokeToolCore` (lines 1178–1192, 1242–1262) enforces
  `PHASE_NOT_ALLOWED` for non-interactive night (mutations blocked; reads, `dry_run` previews on
  cloned state, and phase-advance tools remain callable), matching the doc.
- **Hour fields have real but non-gating consumers:** `engine/scheduler/capacity.ts#phaseCapacity`
  (line 483 `phaseWindow(clock.phase)`, line 484 elapsed hours, line 487 daylight overlap),
  `engine/market-system.ts` (line 526), `engine/automation-effects.ts` (line 815),
  `persistence/run-manifest.ts:74`. **No caller converts an hour into a tick.**
- `#advancePhase` (clock.ts:99–131) is the only transition authority and uses only
  `PHASES`/`NEXT_PHASE`/`DAYS_PER_CROP_YEAR` — a phase ends when its ordinal tick completes, not at
  a wall-clock hour.

## What works

- Phase boundaries occur at the documented ordinal ticks: morning → afternoon → evening → night →
  next morning, with day 365 rolling into the next `yearIndex`. The round budgets are enforced
  live at the tool boundary, and the night interaction lock is live.

## What is broken or missing for an AI agent

- **F2:** `MAX_ROUNDS_PER_DAY = 40` has no runtime reader — only `public/engine-core.ts:27`,
  `public/engine.ts:615`, `api-manifest.json:125`. Only per-phase limits are enforced. Fix: enforce
  the daily total in dispatcher round accounting, or relabel it as derived documentation and say so
  in `lat.md/simulation.md#Phase clock`.
- **F3:** the hour fields are duration inputs for capacity/market/automation math, not gates on phase
  transition. The doc phrasing can mislead an agent into thinking phases switch at 06:00/12:00/etc.
  Fix: clarify in `lat.md/simulation.md#Phase clock` that transitions are ordinal ticks from
  `advancePhase`; do not rely on hour fields as gates in new callers.

## Verdict

**WORKING** with two advisory published constants/fields (F2, F3). No phase-boundary or tick defect.
No runtime probe was run.
