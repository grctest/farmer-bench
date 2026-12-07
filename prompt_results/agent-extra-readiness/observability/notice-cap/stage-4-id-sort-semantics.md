# Stage 4: Id-sort semantics

Confirm the truncated slice is sorted by id so the agent's view is stable across phases.

## Evidence matrix

| Check | Result | Evidence | Class |
| --- | --- | --- | --- |
| final list sorted by id | Pass | `].sort(byId)` `observe-views.ts:3541` | source-verified |
| comparator is code-unit order | Pass | `byId` from `observe-alerts.ts`, built on canonical comparison | source-verified |
| order is stable across phases | Pass | pure function of ids | source-verified |
| suffix order is numeric/chronological | **No** | `uniqueId` uses unpadded `-2`, `-10` (`ids.ts:140-142`) | source-verified |

## Stage trace

- Tool/schema: `NoticeObservation.id` (`observe.ts:1449`).
- Handler: sort at `observe-views.ts:3541`.
- Observation/alert: stability holds; `BASE-10` sorts before `BASE-2` under code-unit order.
- Ledger/NAV: n/a.

Stability is satisfied; monotonicity is not. Whether this misleads an agent depends on how many same-base collisions occur (not re-probed).

**Stage verdict: partially functional.**
