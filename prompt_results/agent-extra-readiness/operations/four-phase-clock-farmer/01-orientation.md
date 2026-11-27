# 1. Orientation — tick, phase and crop-year progress visible

**Verdict: PASS (source-verified)**

## Evidence

- `src/farmbench/engine/observe.ts:1704-1708` — `Observation` exposes `yearIndex`, `day`, `phase`, `tick`.
- `observe.ts:2280-2286` — `buildObservation` reads `state.clock` directly.
- `src/farmbench/engine/clock.ts:68-97` — `clockAtTick` reconstructs a clock from a tick for tick-addressed evidence.

## What works

- An agent can read the tick before advancing time; tick-addressed replay frames exist (`runner/replay-cursor.ts`).

## What is broken or missing for an AI agent

- No defect found at this stage; all claims below are source-verified.

## Fix

- No source-level change required.

