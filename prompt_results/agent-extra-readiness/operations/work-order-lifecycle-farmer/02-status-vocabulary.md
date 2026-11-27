# 2. Status vocabulary — authoritative set

**Verdict: PASS (source-verified)**

## Evidence

- `src/farmbench/engine/scheduler/work-orders.ts:69-83` — ten statuses including `proposed`, `reserved`, `queued`, `active`, three paused variants, `complete`, `cancelled`, `failed`.
- `ALLOWED` table at `work-orders.ts:457-476` is keyed by exactly those statuses.

## What works

- The runtime transition table and the published status union share one source.

## What is broken or missing for an AI agent

- No defect found at this stage; all claims below are source-verified.

## Fix

- No source-level change required.

