# Stage 8: Evidence and settlement

Does a fixed-seed 365-day year produce observable evidence that 1460 canonical ticks hold, or
is the count cosmetic?

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Yes | `clock.ticks` observable |
| Reachable | Yes | Season/horizon path |
| Executed | Yes (solvent) | `runTick` per phase |
| Effective | Partial | Bankrupt runs freeze the clock |
| Observable | Yes | Tick/day/phase in observation |
| Settled | Yes | Tick persisted per phase |
| Repeatable | Yes | Deterministic |

## Trace

- Tick evidence: `clock.ticks` is incremented per committed phase and exposed
  (`observe.ts:3210`). After 365 days × 4 phases the clock is at `ticks = 1460`,
  `yearIndex = 1`, `day = 1`, `phase = 'morning'` (`clock.ts:118-130`).
- Persistence cadence: `run-store.ts` treats `tick === TICKS_PER_CROP_YEAR` as a boundary case
  (`src/farmbench/persistence/run-store.ts:1200`).
- Caveat (bankruptcy): `endPhase` returns the run unchanged when bankrupt
  (`src/farmbench/engine/facade.ts:340-342`), so a bankrupt run's clock stops and cannot reach
  1460 ticks. See LOW finding F01-2.
- Caveat (Night recovery hint): see MEDIUM finding F01-1.
- Evidence class: source-verified; runtime not re-probed.

## Verdict

Partial. For a solvent run the 1460-tick year is real, observable and persisted, not cosmetic.
For a bankrupt run the tick count is capped by the frozen clock, which should be recorded in
evidence metadata so a short tick count is not mistaken for a clock defect.
