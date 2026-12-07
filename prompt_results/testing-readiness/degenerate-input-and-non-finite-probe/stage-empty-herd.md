# Stage: empty herd

## Claim under test

"Per-head calculations on a zero-head cohort must not divide by zero or emit `NaN`
health."

## Evidence matrix

| Axis | Evidence |
| --- | --- |
| Tool/schema | Livestock tools (`manage_livestock`, herd/cohort tools). |
| Registration/availability | `src/farmbench/tools/livestock/*`, `src/farmbench/engine/livestock-cohorts.ts`. |
| Handler | Cohort aggregation and incidence helpers. |
| Engine mutation | `aggregateCohort` returns `{ head, healthPct: 100 }` when `head === 0` before dividing (`src/farmbench/engine/livestock-cohorts.ts:503`). `withinHerdIncidencePct` clamps head and returns 0 when `head <= 0` (`livestock-cohorts.ts:624-630`). |
| Scheduler/Night caller | Night herd pass uses the same helpers. |
| Persisted state/invariants | `assertLivestock` checks `healthPct` 0..100 (`src/farmbench/engine/state/invariants-livestock.ts`; `lat.md/invariants.md#Livestock and community`). |
| Observation/alert | Bounded values; no NaN. |
| Ledger/NAV | Livestock bucket stays an integer. |
| Source symbol | `src/farmbench/engine/livestock-cohorts.ts#aggregateCohort`; `#withinHerdIncidencePct`. |
| Evidence class | source-verified |

## Verdict

Fully functional for the inspected per-head helpers: zero-head is handled before division
and yields a neutral 100 health / 0 incidence, never `NaN`. Other per-head sites
(`livestock-nutrition.ts:571`, `783`) divide by a head value derived from a validated herd;
the invariant hub bounds herd shape.
