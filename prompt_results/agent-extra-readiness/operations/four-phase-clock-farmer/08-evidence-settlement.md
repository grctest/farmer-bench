# Stage 8 — Evidence and settlement

Question: does a fixed-seed 365-day year produce observable evidence that 1460 canonical ticks hold, or is the count cosmetic?

## What works

- **source-verified** `src/farmbench/validity/gates.ts#V5` evidence derives the reference
  horizon from the clock contract (365 days × 4 phases = 1460 ticks) rather than trusting a
  literal, as recorded in `lat.md/design-decisions.md#Evidence over claims`.
- **committed-artifact** the golden no-op run is pinned to the frozen calendar
  (`lat.md/simulation.md#Absolute day and horizons`), and `tests/unit/engine/clock.test.ts`
  asserts the 1460-tick rollover.
- **source-verified** each phase commit persists a snapshot with its tick
  (`persistence/run-store.ts`, `runner/session-commit.ts`), so a 365-day run leaves 1460
  per-phase records the operator can count.

## Gaps

- There is no single published per-year artifact asserting "1460 phase records" from a real
  dispatcher run; the count is reconstructible from the run store but not summarized.

## Fix

- Add a season-level assertion in the validity evidence collector that the attempt's committed
  phase records equal `TICKS_PER_CROP_YEAR`, and surface it in the run manifest.
