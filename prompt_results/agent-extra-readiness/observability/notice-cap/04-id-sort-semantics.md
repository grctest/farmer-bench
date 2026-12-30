# 04 — Id-sort semantics

## Scope

Confirm the truncated slice is sorted by id so the agent's view is stable across phases.

## What works

- The final slice is sorted with `.sort(byId)` in `src/farmbench/engine/observe-views.ts:7793`, where `byId` is code-unit comparison (`compareCodeUnits`, `src/farmbench/engine/observe-alerts.ts:6090`) — locale-independent and deterministic across hosts.
- `mergeNoticesById` (`src/farmbench/engine/observe-alerts.ts:6075`) de-duplicates by id before the sort, so the visible list has no duplicate ids and is stable for a given state.
- In every probe the returned notice ids were code-unit sorted (`sorted: true`), and the ids were identical across the same state read from `get_observation` and from `buildDayPrompt` before the prompt trim.

## Evidence

- `runtime-probed` — every sampled morning in the seed-1 natural probe (days 2–23) returned `sorted: true`.
- `injected-state-probe` — scrambled insertion order still produced `NOTICE-ACTION-031 … POND-010` sorted by code units.
- `runtime-probed` — the 25-notice prompt body was also sorted.

## Gaps for an AI agent

- Id order is not chronological. Event-key ids embed day/year or entity names (`NOTICE-INPUT-ETA-1-1`, `POND-003`, `machine:cold-exposure-comparator:0:200:M-001`), so lexicographic order groups by prefix and does not represent age.
- `src/farmbench/providers/prompt.ts:725-729` then keeps `slice(-25)` — the lexicographically **last** 25 ids — rather than the newest or the most actionable. In the burst probe the prompt dropped 75 notices (`NOTICE-ACTION-031…105`, all with enabling tools) purely because those ids sort earlier. The sort itself is honest; the selection after the sort is what loses decision-relevant notices.
