# Stage 1 - Orientation (field status, drainage risk, microclimate)

Verdict: **Fully functional**. Evidence class: **source-verified**; runtime not re-probed.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | pass | `get_field_status`, `get_drainage_risk`, `get_field_microclimate` registered once. |
| Reachable | pass | Read-only. |
| Executed | pass | Handlers read persisted `field.soil`, drainage state and local weather. |
| Effective | pass | Trafficability and reason come from `src/farmbench/engine/soil.ts#isTrafficable`/`#soilTrafficabilityReason`; WFPS, compaction and tile/outlet condition are published. |
| Observable / recoverable | pass | A blocked field names the reason and enabling operation. |
| Settled / durable | n/a | Read-only. |
| Repeatable / economical | pass | Deterministic. |

## Trace

- Engine reads: `isTrafficable`, `soilTrafficabilityReason`, `fieldCapacityMmForTexture`, `wiltingPointMmForTexture`.
- Observation/alert: `fieldDecisionProjection`.
- Ledger/NAV: none.
- Exact symbols as above.

## Notes

No defect found; the observation and scheduler read the same `isTrafficable` predicate.
