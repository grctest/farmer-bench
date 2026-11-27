# 2. Tick base — TICKS_PER_CROP_YEAR equals 1460

**Verdict: PASS (runtime-probed)**

## Evidence

- `src/farmbench/core/calendar.ts:12-30` — 365 days × 4 phases = 1460.
- `src/farmbench/engine/clock.ts:118-130` — `advancePhase` increments `ticks` by exactly one per phase and rolls day/year at boundaries.
- Runtime-probe: importing `TICKS_PER_CROP_YEAR` under Node 26 returned `1460`.

## What works

- The published constant is the one used by the clock increment path.

## What is broken or missing for an AI agent

- The phase count is mirrored in a separate module (FC-02).

## Fix

- Apply FC-02.

