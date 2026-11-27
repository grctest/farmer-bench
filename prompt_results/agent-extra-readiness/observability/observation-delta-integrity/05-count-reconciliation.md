# 5. Count reconciliation — counts vs `changes` sets

**Verdict: PARTIAL**

## Evidence

- `src/farmbench/engine/observe.ts:2743-2750` — count deltas subtract `workOrderCount`/`noticeCount`.
- `observe.ts:2717-2734` — `changes` comes from `optionalChanges` on capped arrays.
- Runtime-probed: a +1 notice with a new id produced `noticeCountDelta:1` and `changes.notices.added:["N4"]` — reconciled in the simple case.

## What works

- Simple, uncapped changes reconcile exactly.

## What is broken or missing for an AI agent

- Beyond 100 notices the full count and capped changes diverge (OD-03).

## Fix

- Expose dropped counts in the delta as described in OD-03.

