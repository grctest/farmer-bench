# Stage 09 — Interaction with the enterprise it serves

## Stage question

Is the sprayer's calibration state visible through observations, is `hire_contractor` a genuine fallback when it is out of service, and does a blocked pass fail safe rather than applying chemical for free?

## Gate verdicts

| Gate | Verdict | Evidence class | Note |
|------|---------|----------------|------|
| Exposed | Pass | source-verified | Status/observe; contractor |
| Reachable | Pass | source-verified | Contractor capacity |
| Executed | Pass | source-verified | Observation and booking |
| Effective | Pass | source-verified | Calibration notice visible; contractor applies product |
| Observable & recoverable | Pass | source-verified | `SPRAYER_UNCALIBRATED` names `calibrate_equipment` |
| Settled & durable | Pass | source-verified | Persisted |
| Repeatable & economical | Pass | source-verified | No free chemical |

## Evidence matrix

| Claim | Exact file:line or symbol | Evidence class | Verdict |
|-------|--------------------------|----------------|---------|
| Status exposes calibration | `src/farmbench/tools/registry/machinery.ts:770` | source-verified | `calibrationDays` |
| Notice enabling tool | `src/farmbench/engine/observe-alerts.ts:3276` | source-verified | `calibrate_equipment` |
| Contractor spraying | `src/farmbench/tools/registry/machinery/hire-contractor.ts#hireContractorToolEntry` (`:193`) | source-verified | Immediate pass needs productId + rate; shared settlement consumes product |
| Contractor availability | `src/farmbench/tools/registry.ts:763-765` | source-verified | External labour predicate |
| Blocked pass fails closed | `src/farmbench/tools/registry/field-work.ts:365-403` | source-verified | Returns before chemical consumption |
| Spray cap gate | `src/farmbench/engine/scheduler/machine-capability.ts:1006-1021` | source-verified | `NO_CAPABLE_EQUIPMENT` |

## Full trace

- Tool: `spray_field`, `hire_contractor`, `get_machinery_status`.
- Handler: gates → booking; contractor booking.
- Engine: spray settlement; contractor settlement.
- Scheduler: activation.
- Observation: drift, calibration, queue.
- Ledger / NAV: product and cash.
- Invariants: order/effect state.

## Source-verified specifics and gaps

- Unlike transport, the contractor fallback for spraying is genuine: an immediate spraying hire with `productId` and `rateLPerAcre` uses the shared settlement and consumes inventory.
- A blocked spray returns before consuming chemical.
- No runtime probe.
