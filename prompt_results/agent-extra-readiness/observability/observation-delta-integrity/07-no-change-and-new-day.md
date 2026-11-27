# 7. No-change case / new day

**Verdict: PASS (runtime-probed)**

## Evidence

- `src/farmbench/engine/observe.ts:2683-2689` — day change returns full observation.
- `observe.ts:2743-2753` — all delta keys are spread conditionally; identical observations emit only identity/tick fields.
- Runtime-probed: identical observations returned keys `[yearIndex, day, phase, date, fromTick, toTick]` only; next-day call returned a full observation.

## What works

- No phantom deltas on no-op; new day resets the baseline.

## What is broken or missing for an AI agent

- No defect found at this stage; all claims below are source-verified.

## Fix

- No source-level change required.

