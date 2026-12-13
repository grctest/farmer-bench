# Stage 10 - Observation and alerts

**Stage question:** Do the status and observation surfaces disclose the right's limit, remaining litres, drought cut, winterisation due and the next enabling tool, with no hidden scarcity?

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
| Status publishes per-field capacity, pumped depth, window advice, winterisation, burst and budget | `src/farmbench/tools/registry/water.ts` (230-300) | source-verified | confirmed |
| Source rows publish reliability, availability, drought capacity, costs and recommendation | `#get_water_status` (152-200) | source-verified | confirmed |
| Window advice names peak stages | `water-rights.ts#irrigationWindowAdvice` (877-905) | source-verified | confirmed |
| Budget view lists rights and remaining capacity | `#fieldWaterBudgetView` (2118-...); `observability.ts` (637) | source-verified | confirmed |
| Rejection codes map to sentences | `src/farmbench/engine/observe-alerts.ts#fieldDecisionProjection`, `#WATER_REJECTION_SENTENCES` | source-verified | confirmed |
| Winterisation/burst notices are surfaced | `registry/water.ts` (280-296); `agronomy-field-weather.ts` (293-301) | source-verified | confirmed |
| Notice and deadline caps exist | `src/farmbench/engine/observe-views.ts#MAX_OBSERVED_NOTICES` (31), `#NEAR_TERM_DEADLINE_DAYS` (34) | source-verified | confirmed |

## Trace

`get_water_status` → per-field and per-source rows → `buildObservation` → alerts → agent sees limit, cut, deadline and enabling tool.

## Gaps

- None source-verified. Note the delivery-vs-cutoff mismatch is disclosed in the readout but not in settlement (RS-01).
