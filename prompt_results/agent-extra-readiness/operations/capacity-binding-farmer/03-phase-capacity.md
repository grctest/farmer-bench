# 3. Phase capacity — per-phase limit enforced

**Verdict: PASS (source-verified)**

## Evidence

- `src/farmbench/engine/scheduler/capacity.ts:284-326` — `phaseCapacity` multiplies window hours by crew/machine/truck counts and applies daylight/night-light rules.
- Live callers: `engine/scheduler/index.ts:695, 1855`, `runner/dispatcher.ts:387`, `tools/registry-work-order-activation.ts:990`, `observe-views.ts:1341`.

## What works

- The documented phase limit is computed and consumed by dispatch, activation, observation and the dispatcher.

## What is broken or missing for an AI agent

- No defect found at this stage; all claims below are source-verified.

## Fix

- No source-level change required.

