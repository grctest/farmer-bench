# 2. Tick base — TICKS_PER_CROP_YEAR equals 1460

**Verdict: PASS (runtime-probed).**

## Contract / docs

`lat.md/core-primitives.md#Calendar` — the horizon is frozen at 365 days and 1,460 ticks; `lat.md/simulation.md#Absolute day and horizons` — the golden no-op run is pinned to those values.

## Evidence

- **source-verified** — `src/farmbench/core/calendar.ts:12,21,30` — `DAYS_PER_CROP_YEAR = 365`, `PHASES_PER_DAY = 4`, `TICKS_PER_CROP_YEAR = DAYS_PER_CROP_YEAR * PHASES_PER_DAY`.
- **runtime-probed** — `TICKS_PER_CROP_YEAR === 1460`; `PHASES.length === 4`; a two-day sleep advanced the clock by exactly 8 ticks (stage 6), confirming the per-day step of 4 that the constant describes.
- **source-verified** — `src/farmbench/runner/dispatcher-scripted.ts#runDispatcherNoopYears` requests `years * 1460` steps.

## What works

The published constant equals the value the engine steps by; the observed tick deltas match it.

## What is broken / missing

`PHASES_PER_DAY` is a mirrored constant in `core/calendar.ts` with no module-load assertion tying it to `PHASES.length` in `engine/clock.ts` (FC-02, Low). Current values agree; the risk is a future silent desync.

## Fix

Derive or assert `PHASES_PER_DAY === PHASES.length` at module load, or publish a single authority both modules import.
