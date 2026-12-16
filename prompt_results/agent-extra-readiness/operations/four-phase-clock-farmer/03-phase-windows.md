# Stage 3 — Phase windows

Question: are `PHASE_WINDOWS` boundaries enforced so a phase begins and ends at the documented tick?

## What works

- **source-verified** `src/farmbench/engine/clock.ts#PHASE_WINDOWS` (clock.ts:20) publishes
  morning 06-12 (10 rounds), afternoon 12-17 (10), evening 17-21 (10), night 21-06 (0 rounds,
  non-interactive). `isInteractivePhase` (clock.ts:140) reads the `interactive` flag.
- **source-verified** live budget consumers exist: `runner/dispatcher.ts:190` and
  `providers/session.ts:539` cap rounds at `PHASE_WINDOWS[phase].maxRounds`;
  `runner/phase-advance.ts:147` reports the limit in the phase diagnostic;
  `providers/prompt.ts:519` and `persistence/run-manifest.ts:68` read the same table.
- **source-verified** phase transitions are ordinal (`advancePhase`, clock.ts:117-130), so a
  day always has exactly four ticks regardless of hours.

## Gaps

- The `startHour`/`endHour` fields are labels only: no code maps an hour to a tick or validates
  that a phase's tick occupies its documented hour window. A reader can believe 06:00 gates
  morning, but only tick order does.
- `MAX_ROUNDS_PER_DAY` (clock.ts:54) sums the phase budgets plus reflection, but no runtime
  caller enforces the daily total; the dispatcher enforces per-phase limits only.

## Fix

- Either enforce the hour window in `clock.ts#advancePhase` (reject a phase whose `clockAtTick`
  hour falls outside its window) or rename the fields to `labelStartHour`/`labelEndHour`.
- Enforce `MAX_ROUNDS_PER_DAY` in the session budget or mark it derived-documentation-only.
