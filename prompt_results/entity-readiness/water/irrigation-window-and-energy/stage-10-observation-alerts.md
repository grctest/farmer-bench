# Stage 10 - Observation and alerts

**Stage question:** Do the status and observation surfaces disclose the window, the bill basis, winterisation/burst deadlines and the next enabling tool, with no hidden scarcity?

## Gate verdicts

| Gate | Verdict | Evidence class |
|------|---------|----------------|
| Exposed | Pass | source-verified |
| Reachable | Pass | source-verified |
| Executed | Pass | source-verified |
| Effective | Pass | source-verified |
| Observable & recoverable | Pass | source-verified |
| Settled & durable | Pass | source-verified |
| Repeatable & economical | Not verifiable | - |

## Evidence Matrix

| Claim | Exact file/symbol | Evidence class | Verdict |
|-------|-------------------|----------------|---------|
| `get_water_status` publishes window advice, winterisation, burst, budget and energy estimate | `src/farmbench/tools/registry/water.ts` (230-300) | source-verified | confirmed |
| Observation carries the window advice | `src/farmbench/engine/observe-alerts.ts` (3309-3312); `observe.ts` (1172) | source-verified | confirmed |
| Budget view is advisory and read-only | `water-rights.ts#fieldWaterBudgetView` (2118-2188) | source-verified | confirmed |
| Rejection codes map to sentences | `observe-alerts.ts#fieldDecisionProjection`, `#WATER_REJECTION_SENTENCES` | source-verified | confirmed |
| Notice/deadline caps | `src/farmbench/engine/observe-views.ts#MAX_OBSERVED_NOTICES` (31), `#NEAR_TERM_DEADLINE_DAYS` (34) | source-verified | confirmed |
| Right expiry is not shown | `registry/water.ts` (224-230); `water-rights.ts#fieldWaterBudgetView` | source-verified | cross-ref WRA-01 |

## Trace

`get_water_status` → window + sources + fields → `buildObservation` → alerts with enabling tools.

## Gaps

- None source-verified here; the missing expiry readout is recorded in the water-right-acquisition audit (WRA-01).
