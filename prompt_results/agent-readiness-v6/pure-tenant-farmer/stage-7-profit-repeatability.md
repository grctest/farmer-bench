# Stage 7: Profit and repeatability

Fixed setup: seed 42, `realism_v1`, standard diversified farm opening, 365-day horizon. Runtime: **not re-probed**.

Goal: reconcile rent, inputs, labour, crop sales, liabilities and tenant NAV through day 365, and repeat a lease cycle without owned land.

## Evidence matrix

| Gate | Public surface | Source symbol (file:line) | Evidence | Status |
| --- | --- | --- | --- | --- |
| Settled | detailed NAV | `computeDetailedNav` (`scoring.ts:1647`) | source-verified | pass |
| Settled | NAV across states | `assessNavAcrossStates` (`state/nav.ts:48`) | source-verified | pass |
| Effective | owned land only valued | `landMarketValueCents` (`scoring.ts:1223-1233`) | source-verified | pass |
| Effective | remaining fixed/grazing rent | `contractedLeaseRentCents` (`scoring.ts:1240-1263`) | source-verified | **defect T-01** |
| Repeatable | renewal / second cycle | `renewLeasesOnNoticeDay` (`lease-engine.ts:1392`) | source-verified | pass |
| Invariants | state invariants | `assertStateInvariants` (`invariants.ts`) | source-verified | pass |

## Per-stage trace

- **Tool/schema:** `get_nav_breakdown` (`observability.ts:1409`) exposes the detailed NAV.
- **Registration/availability:** read-only.
- **Handler:** `computeDetailedNav` aggregates assets and liabilities.
- **Engine mutation:** none.
- **Scheduler/Night caller:** NAV is recomputed from persisted state each read.
- **Persisted state/invariants:** terminal NAV is compared across states by `assessNavAcrossStates` (`state/nav.ts:48`).
- **Observation/alert:** profit levers are exposed by `get_profit_levers` (`profit-levers.ts:21`).
- **Ledger/NAV:** leased land is not valued as owned (`scoring.ts:1225`); remaining fixed/grazing rent is a liability (`scoring.ts:1302`); pending flex/crop-share rent is omitted (T-01).
- **Source symbol:** `computeDetailedNav` (`scoring.ts:1647`).
- **Evidence class:** source-verified; economic outcome **not established** (no fixed-seed run).

## Result

The tenant NAV identity is structurally sound for owned assets and fixed rent, but understates liabilities for flex/crop-share leases (T-01). Economic viability for this persona is not established by source alone.
