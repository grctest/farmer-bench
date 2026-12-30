# Phase windows

## Scope

Are `PHASE_WINDOWS` boundaries enforced so a phase begins and ends at the documented tick?

## Contract

- `src/farmbench/engine/clock.ts:24-50` defines the four windows: morning 06:00–12:00 (10 rounds, interactive), afternoon 12:00–17:00 (10, interactive), evening 17:00–21:00 (10, interactive), night 21:00–06:00 (0, non-interactive).
- `MAX_REFLECTION_ROUNDS = 10` and `MAX_ROUNDS_PER_DAY = 40` (`src/farmbench/engine/clock.ts:55-62`).
- `lat.md/simulation.md#Phase clock` documents those budgets and the night mutation gate.
- `advancePhase` in `src/farmbench/engine/clock.ts:112-141` enforces the tick ordering morning → afternoon → evening → night → morning; the clock has no hour field, so `startHour`/`endHour` are duration metadata rather than a second tick authority.

## Runtime evidence (seed 1)

Probe: `probes/probe-clock-core.seed1.ts` (`probes/probe-clock-core.seed1.out`).

- `PHASE_WINDOWS` returned the documented hours and budgets; `MAX_ROUNDS_PER_DAY` was 40.
- Pure 1460-tick loop had exactly 365 occurrences of each phase and the repeating sequence `morning, afternoon, evening, night` (probe `uniquePhaseSequence`).
- Night gate: a session reconstructed at `clockAtTick(3)` (night) rejected a `plant_field` mutation with `PHASE_NOT_ALLOWED` (`reason: "night is non-interactive; commit actions before end_phase"`), while `get_observation` returned `OK`.
- Round budget: ten `get_observation` calls in morning caused the dispatcher to close the phase (`phaseClosed.reason: "round_budget_exhausted"`, `phase: "morning"`, `nextPhase: "afternoon"`), and the clock advanced from tick 0 to tick 1 (`phase: "afternoon"`).

Live consumers of `PHASE_WINDOWS`:

- `src/farmbench/runner/dispatcher.ts:191` (`maxRoundsForPhase`), `src/farmbench/runner/phase-advance.ts:147` (budget diagnostics)
- `src/farmbench/providers/session.ts:601-606` (provider round budget)
- `src/farmbench/providers/prompt.ts:533` (prompt budget)
- `src/farmbench/engine/scheduler/capacity.ts:496-500`, `src/farmbench/engine/market-system.ts:546-547`, `src/farmbench/engine/automation-effects.ts:812-813` (hour-duration math)
- `src/farmbench/persistence/run-manifest.ts:78` (hour stamp)

## Caveat

The hours are not asserted against the tick clock, because `SimClock` only carries `{ yearIndex, day, phase, ticks }`. That is internally consistent (all phase durations sum to 24 hours and the tick order is fixed), but an agent cannot observe an hour to verify 06:00/12:00 etc. If the contract is meant to be read as "phase begins at a wall-clock hour", that is documentation-only today.

## Verdict

**Pass.** The phase boundaries are enforced at the documented tick positions, with the exact published round budgets and a working night non-interactive gate; hour fields are capacity metadata, not tick enforcement.

