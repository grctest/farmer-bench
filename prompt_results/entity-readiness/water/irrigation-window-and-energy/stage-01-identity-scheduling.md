# Stage 1 - Identity and scheduling

**Stage question:** Does the scheduling loop expose the current stage weight, the peak stages and the source-specific tariff before the agent commits water?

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

## Evidence matrix

| Claim | Exact file/symbol | Evidence class | Verdict |
|-------|-------------------|----------------|---------|
| Stage weights: corn flowering 1.5, corn grain fill 1.25, soybean grain fill 1.4, planted/emergence 0.7, mature/failed 0.5 | `src/farmbench/engine/water-rights.ts#IRRIGATION_STAGE_WEIGHTS` (831-849), `#irrigationStageWeight` (851-875) | source-verified | confirmed |
| Window advice publishes weight, peak flag, peak stages and every stage weight | `#irrigationWindowAdvice` (877-905) | source-verified | confirmed |
| Status exposes per-field window advice | `src/farmbench/tools/registry/water.ts` (277-281) | source-verified | confirmed |
| Observation and field-work readout expose it too | `src/farmbench/engine/observe-alerts.ts` (3309-3312); `src/farmbench/tools/registry/field-work.ts` (1011); `w3-read-tools.ts` (215) | source-verified | confirmed |
| Source-specific tariff is published in the status source rows and stamped on the right | `registry/water.ts` (152-200, 441-453) | source-verified | confirmed |
| Settlement prefers persisted stage/uniformity over caller values | `water-rights.ts#resolveIrrigationAuthority` (1630-1640); `#applyIrrigateCompletion` (1800-1815) | source-verified | confirmed |
| Caller keys are refused-and-echoed through the shared handling table | `#WATER_CALLER_INPUT_HANDLING` (1484-1494), `#resolveIrrigationCallerInputs` (1600-1612) | source-verified | confirmed |

## Trace

Agent reads `get_water_status`/`get_field_status` → windowAdvice (weight, peak stages) + source tariff → calls `irrigate_field` with mm → feasibility → settlement applies persisted stage weight.

## Gaps

- None source-verified.
