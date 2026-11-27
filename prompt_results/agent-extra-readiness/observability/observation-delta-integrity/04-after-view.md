# 4. After view — same-day observation selects delta mode

**Verdict: PASS (source-verified)**

## Evidence

- `src/farmbench/runner/dispatcher-transcript.ts:92-95` — `LAST_PROJECTED_OBSERVATION` WeakMap keyed by session; `mode === "delta" ? observationDelta(previous, projected) : projected`.
- `src/farmbench/engine/observe.ts:2683-2689` — a new day/year returns the full `current` observation, so same-day calls select delta.

## What works

- Same-day baseline reuse is session-scoped and cannot mix states (WeakMap keyed by session; full view re-projected each call).

## What is broken or missing for an AI agent

- No defect found at this stage; all claims below are source-verified.

## Fix

- No source-level change required.

