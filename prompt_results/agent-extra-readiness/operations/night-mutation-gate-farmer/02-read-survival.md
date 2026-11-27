# 2. Read survival during Night

**Verdict: PASS (source-verified)**

## Evidence

- `src/farmbench/runner/dispatcher.ts:1016-1084` — gate exempts `rejectionRead` (get_* or explicit `readOnly:true`).
- `src/farmbench/tools/registry-types.ts:127-129` — read-only classification.
- `lat.md/simulation.md#Phase clock` — reads remain callable in Night.

## What works

- Observation and other read tools still return projected state at Night.

## What is broken or missing for an AI agent

- No defect found at this stage; all claims below are source-verified.

## Fix

- No source-level change required.

