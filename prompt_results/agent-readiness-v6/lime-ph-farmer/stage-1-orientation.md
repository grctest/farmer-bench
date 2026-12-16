# Stage 1 - Orientation (field, soil, nutrient status)

Verdict: **Fully functional**. Evidence class: **source-verified**; runtime not re-probed.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | pass | `get_field_status`, `get_soil_status`/`get_soil_report`, `get_nutrient_status` registered once. |
| Reachable | pass | Read-only. |
| Executed | pass | Handlers read persisted `field.soil`, lime records and soil-test history. |
| Effective | pass | pH, class, nutrient pools, lime status/history and sufficiency come from state, not constants. |
| Observable / recoverable | pass | Stale-lime and pH reads are published through the field decision projection. |
| Settled / durable | n/a | Read-only. |
| Repeatable / economical | pass | Deterministic. |

## Trace

- Engine reads: `phQualityFactor`, `nutrientSufficiency`, `limeStaleStatus`, `soilGradingQualityFactor`.
- Persisted state: field soil, lime record, soil tests.
- Observation/alert: `fieldDecisionProjection`.
- Ledger/NAV: none.
- Exact symbols as above.

## Notes

No defect found.
