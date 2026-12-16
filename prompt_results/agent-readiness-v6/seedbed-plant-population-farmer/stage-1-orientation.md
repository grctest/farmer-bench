# Stage 1 - Orientation (field status, soil, replant advice)

Verdict: **Fully functional**. Evidence class: **source-verified**; runtime not re-probed.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | pass | `get_field_status`, `get_soil_status`/`get_soil_report`, `get_replant_advice` registered once. |
| Reachable | pass | Read-only. |
| Executed | pass | Handlers read persisted texture, WFPS, trafficability, stand, seed/lime/compaction state and emerged population. |
| Effective | pass | `src/farmbench/engine/soil.ts#isTrafficable` and `#soilTrafficabilityReason` explain a blocked field; replant advice reads the stand. |
| Observable / recoverable | pass | A blocked field names the reason and the enabling operation. |
| Settled / durable | n/a | Read-only. |
| Repeatable / economical | pass | Deterministic. |

## Trace

- Tools as above.
- Engine: `isTrafficable`, `soilTrafficabilityReason`, `fieldCapacityMmForTexture`, `replantAssumptionsFor`.
- Persisted state: field soil/stand.
- Observation/alert: field decision projection.
- Ledger/NAV: none.
- Exact symbols as above.

## Notes

No defect found.
