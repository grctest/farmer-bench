# 4. Phase advance during Night

**Verdict: PASS (source-verified)**

## Evidence

- `src/farmbench/runner/dispatcher.ts:1069-1070` — `end_phase` and `end_day` are exempt from the Night gate.
- `dispatcher.ts:1300-1325` — `end_day`/`advance_one_day` drive the cascade through `advanceSessionPhase`.

## What works

- The agent can always advance out of Night.

## What is broken or missing for an AI agent

- No defect found at this stage; all claims below are source-verified.

## Fix

- No source-level change required.

