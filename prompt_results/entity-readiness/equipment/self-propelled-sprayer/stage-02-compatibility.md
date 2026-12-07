# Stage 02 — Work enabled and compatibility

## Stage question

Does the sprayer carry `spray` and `transport_machine`, bind only to spray-capable work, require `sprayer_applicator` + `wps_handler`, consume label/PHI/REI/bee-hazard conditions, queue a spray order with an actionable path, and change crop_protection state?

## Gate verdicts

| Gate | Verdict | Evidence class | Note |
|------|---------|----------------|------|
| Exposed | Pass | source-verified | Spray work-order tool registered |
| Reachable | Pass | source-verified | Requires certified applicator + WPS handler + spray_hand specialty; otherwise queued |
| Executed | Pass | source-verified | Drift, label rate, window and threshold gates run |
| Effective | Pass | source-verified | Spray settlement consumes product and changes crop protection |
| Observable & recoverable | Pass | source-verified | `PRECONDITION_FAILED` with `get_drift_risk`; queue path |
| Settled & durable | Pass | source-verified | Order/effect persisted |
| Repeatable & economical | Pass | source-verified | Gates re-run each pass |

## Evidence matrix

| Claim | Exact file:line or symbol | Evidence class | Verdict |
|-------|--------------------------|----------------|---------|
| Sprayer has `spray` | `src/farmbench/catalog/data/equipment.json:180` | source-verified | Confirmed |
| Bound machine must carry the operation | `src/farmbench/engine/scheduler/machine-capability.ts:1006-1021` | source-verified | `NO_CAPABLE_EQUIPMENT` |
| Applicator + WPS certs | `machine-capability.ts:370-374`; `SPRAY_REQUIRED_CERTIFICATION` (`scheduler/index.ts:186`), `WPS_REQUIRED_CERTIFICATION` (`:192`) | source-verified | Both required |
| Specialty | `machine-capability.ts:333-349` | source-verified | `spray_hand` |
| Drift gate | `src/farmbench/tools/registry/field-work.ts:374-398`; `src/farmbench/engine/application-constraints.ts#sprayDriftDecision` (`:43-70`), `#DRIFT_RISK_TOLERANCE` (`:33`) | source-verified | `DRIFT_RISK_EXCEEDED`, `get_drift_risk` |
| Label rate | `field-work.ts:405-409` | source-verified | `labelRateExceeded` |
| Window / threshold blocks | `field-work.ts:367-370, 400-403` | source-verified | `closedWindowBlock`, `sprayThresholdBlock` |
| PHI/REI/plant-back/buffer | `field-work.ts:357` description; `src/farmbench/engine/application-constraints.ts` | source-verified (description) + partial | Hard gates described; exact handler lines not all traced |
| Queue when unbound | `field-work.ts:357` | source-verified (description) | Order QUEUED, activate later |

## Full trace

- Tool: `spray_field` (field-work registry), `activate_work_order`.
- Handler: window → drift → threshold → product/rate/label → ticket/setup → order.
- Engine: spray effect settlement; product inventory; crop protection.
- Scheduler: binds machine + operator; activation gates.
- Observation: drift risk, queue status, notices.
- Ledger / NAV: product consumption and cost; no sprayer asset change.
- Invariants: order and effect state.

## Source-verified specifics and gaps

- The sprayer cannot perform tillage/planting: the bound machine's own capabilities must include the operation.
- No certified applicator exists in the shipped labour catalog, so the first spray requires workforce certification/specialty.
- No runtime probe.
