# Stage 6 — Inspection (partially functional)

Waste-duty sampling, outcome grading, notices and fines are implemented and have a live Night caller through the automation system; no direct inspection tool is registered for the agent to trigger or preview an audit.

## Gate matrix

| Gate | Status | Evidence class | Exact source |
|---|---|---|---|
| Exposed | Pass | source-verified | `get_waste_status` `operations.ts:71`; constants `WASTE_DUTY_REGULATIONS` `waste-system.ts:552`, `SPILL_RESPONSE_HOURS=24` :45 |
| Reachable | Partial | source-verified | `wasteInspectionOutcome` has no public invoking tool; only `automation.ts:318` |
| Executed | Pass | source-verified | `automation.ts:310-330` builds `missed` duties + spill size and calls `wasteInspectionOutcome` with `sampleSize: WASTE_INSPECTION_SAMPLE_SIZE`, then clamps fine to cash |
| Effective | Pass | source-verified | `noticeFineCents` :291, `wasteDutyCostCents` :142, `pollutionLiabilityCents` :656 |
| Observable | Pass | source-verified | notices and fines are state-persisted; sampled outcome returned to the system |
| Settled | Pass | source-verified | fine clamped to cash and posted through `applyEffects`-style path in automation |
| Repeatable | Pass | source-verified | seeded sample draw |

## Trace

`sampleWasteDutiesForInspection` (`waste-system.ts:622`) samples duties with a seed; `wasteInspectionOutcome` (:687) calls it and returns `liabilityCents` from `pollutionLiabilityCents({...})`. `deadStockCompliance` (:252) is the same predicate the disposal clock uses. `automation.ts` is the only observed caller, inside the Night automation pass — so the prior warning "do not assume a published inspection helper runs" is only partly borne out: it runs, but via automation rather than an agent-facing tool.

## Evidence matrix

| Claim | Class | Source |
|---|---|---|
| Inspection helper has a live caller | source-verified | `automation.ts:41,318` |
| No direct inspection tool | source-verified | no `inspect_waste`-style tool found; `get_waste_status` is read-only |
| Duty cost/fine table | source-verified | `waste-system.ts#wasteDutyCostCents` :142, `#noticeFineCents` :291 |

Finding: DS-04. No runtime probe.
