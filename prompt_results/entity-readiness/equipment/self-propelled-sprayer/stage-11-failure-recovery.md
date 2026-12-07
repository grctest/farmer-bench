# Stage 11 — Failure modes and recovery

## Stage question

Are breakdown, empty tank, overdue calibration, uncertified applicator, drift/bee-hazard, grounded field, cold start, missing parts, lien sale and a late 35-day acquisition specific, non-destructive and recoverable, with rollback?

## Gate verdicts

| Gate | Verdict | Evidence class | Note |
|------|---------|----------------|------|
| Exposed | Pass | source-verified | Codes |
| Reachable | Pass | source-verified | State-driven |
| Executed | Pass | source-verified | Refusals return state |
| Effective | Pass | source-verified | Enabling tool |
| Observable & recoverable | Pass | source-verified | Table |
| Settled & durable | Pass | source-verified | No partial writes |
| Repeatable & economical | Pass | source-verified | Retry |

## Evidence matrix

| Mode | Code | Location | Recovery |
|------|------|----------|----------|
| Breakdown | `machine breakdown` | `src/farmbench/engine/machinery-system.ts:559-573` | repair |
| Empty tank | `FUEL_EMPTY` | `src/farmbench/engine/scheduler/machine-capability.ts:285-299` | refuel |
| Overdue calibration | `SPRAYER_UNCALIBRATED` | `machinery-system.ts:1253-1262` | calibrate |
| Uncertified applicator | `NO_OPERATOR` (cert gate) | `machine-capability.ts:370-374`; `src/farmbench/tools/registry-work-order-activation.ts:182,278` | manage_workforce |
| Drift | `DRIFT_RISK_EXCEEDED` | `src/farmbench/tools/registry/field-work.ts:385-398` | `get_drift_risk` |
| Label rate | label violation | `field-work.ts:405-409` | lower rate |
| Grounded | `MACHINE_GROUNDED` | `machinery-system.ts:641-652` | repair |
| Cold start | `COLD_START_REFUSED` | `machine-capability.ts:266-284` | winter refuel |
| Missing parts | `PARTS_UNAVAILABLE` | `src/farmbench/tools/registry/machinery-repair.ts:205-226` | parts/dealer |
| Lien sale | `SALE_REQUIRES_LIEN_RELEASE` | `src/farmbench/tools/registry/machinery.ts:1471-1485` | release_lien |
| Late order | `LEAD_TIME_EXCEEDS_HORIZON` | `src/farmbench/tools/registry/machinery.ts:959-974` | order earlier/used/lease |

## Full trace

- Tool: failing action.
- Handler: returns original state and code.
- Engine: none.
- Scheduler: pause.
- Observation: `enablingTool`.
- Ledger / NAV: none.
- Invariants: valid state.

## Source-verified specifics and gaps

- A rejected spray order does not consume chemical, hours or cash: the drift/label gates run before the booking is written.
- Bee-hazard is handled through the label mode described at `field-work.ts:357`; its exact handler lines were not all traced.
- No runtime probe.
