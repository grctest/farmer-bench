# Stage 6 — Inspection (Partially functional)

Waste-duty sampling and fines run, but only from the automation Night pass with no agent preview or trigger.

## Gate matrix

| Gate | Status | Evidence class | Exact source |
|---|---|---|---|
| Exposed | Pass | source-verified | `WASTE_DUTY_REGULATIONS`, `wasteDutyCostCents`, `pollutionLiabilityCents`, `SPILL_RESPONSE_HOURS` (`engine/waste-system.ts`) |
| Executed | Pass | source-verified | `sampleWasteDutiesForInspection:622`, `wasteInspectionOutcome:687`, sole caller `engine/automation.ts:320` |
| Observable | Fail | source-verified | no `inspect_waste` tool or observation preview |
| Recoverable | Partial | source-verified | notices/fines post, but no read-only pre-commit check |

## Trace

`wasteInspectionOutcome` samples duties against `WASTE_DUTY_REGULATIONS` and returns liability/fine outcomes; the automation Night pass invokes it. `get_waste_status` exposes waste state but not a sampled-outcome preview. DS-04 remains: an agent cannot preview inspection liability before committing to a method.

## Evidence matrix

| Claim | Class | Source |
|---|---|---|
| Inspection runs at Night | source-verified | `automation.ts:320` |
| No agent preview | source-verified | no tool/observation caller of `wasteInspectionOutcome` outside automation |

Finding DS-04 (medium). No runtime probe.
