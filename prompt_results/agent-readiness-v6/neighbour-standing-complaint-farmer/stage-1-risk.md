# Stage 1 - Risk

`driftComplaintRisk` derives complaint likelihood from wind, buffer and neighbour state, not a caller flag.

## Evidence matrix

| Gate | Status | Evidence |
| --- | --- | --- |
| Exposed | Pass | `get_drift_risk` readout and `spray_field` gate |
| Reachable | Pass | Nearby neighbours make the risk non-zero |
| Executed | Pass | [[src/farmbench/engine/community.ts#driftComplaintRisk]] called by `spray_field` (`field-work.ts:374-384`), Night drift filing (`crop-interventions.ts:395-405`) and the readout (`community.ts:1842`) |
| Effective | Pass | Wind speed/direction, proximity, neighbour sensitivity and bearing alignment are the inputs (`community.ts:753-780`); no caller risk arg |
| Observable | Pass | Returns risk plus `sprayDriftDecision` and tolerance |

## Trace

- Engine: `driftComplaintRisk` -> `sprayDriftDecision` against `SPRAY_DRIFT_RISK_TOLERANCE = 0.25` (`community.ts:784-802`).
- Handler gate: `spray_field` refuses with `PRECONDITION_FAILED` and `enablingTool: get_drift_risk` when risk exceeds tolerance (`field-work.ts:385-398`).
- Night: drift filing uses the same risk in the complaint probability (`crop-interventions.ts:403-409`).
- Source symbol: [[src/farmbench/engine/community.ts#driftComplaintRisk]]. Evidence class: **source-verified**.

Fully functional.
