# Stage 7: Profit and repeatability

Fixed setup: seed 42, `realism_v1`, standard diversified farm opening, 365-day horizon. Runtime: **not re-probed**.

Goal: reconcile seed, mow/rake/bale, storage, tests, spoilage, feed use and sale proceeds; repeat a cutting cycle and test rain damage, blocked baling, depleted lots and year-boundary storage.

## Evidence matrix

| Gate | Public surface | Source symbol (file:line) | Evidence | Status |
| --- | --- | --- | --- | --- |
| Settled | detailed NAV | `computeDetailedNav` (`scoring.ts:1647`) | source-verified | pass |
| Settled | NAV sync | `detailedNavSync` (`state/nav.ts:75`) | source-verified | pass |
| Effective | score includes stored hay | inventory lot value -> standard NAV bucket | source-verified | pass |
| Observable | cover days / alerts | `forageCoverDays` (`forage.ts:1462`), `forageAlerts` (`registry-work-order-forage.ts:347`) | source-verified | pass |
| Invariants | bounded lots/tests | `assertForageState` (`invariants-extra.ts:1408`) | source-verified | pass |
| Repeatable | one cut per field-year | `forageCutBlockReason` (`forage.ts:451-459`) | source-verified | pass |

## Per-stage trace

- **Tool/schema:** `manage_forage status` plus `get_nav_breakdown` (`observability.ts:1409`).
- **Registration/availability:** read-only and field_work.
- **Handler:** status reports available kg, cover days, budget closure and alerts (`registry-work-order-forage.ts:332-347`).
- **Engine mutation:** none on read.
- **Scheduler/Night caller:** spoilage and test resolution in `labor-system.ts:502`; next year the same field can be cut again (`forage.ts:451-459`).
- **Persisted state/invariants:** `assertForageState` is called from `assertStateInvariants` (`invariants.ts:184`).
- **Observation/alert:** combustion-risk and storage alerts surface through status and domain alerts.
- **Ledger/NAV:** the bale inventory rows are valued once in the standard NAV; no separate forage asset is added.
- **Source symbol:** `assertForageState` (`invariants-extra.ts:1408`).
- **Evidence class:** source-verified; economic outcome **not established**.

## Result

The repeat cycle is supported in source (one cut per field-year, year-boundary storage persists). Profitability and rain-damage economics are not established without a fixed-seed run.
