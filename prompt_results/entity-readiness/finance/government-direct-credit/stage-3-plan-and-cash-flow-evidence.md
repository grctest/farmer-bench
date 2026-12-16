# Stage 3 — Plan and cash-flow evidence (government direct credit)

Verdict: **Fully functional**. Evidence class: **source-verified**.

| Gate | Evidence | Result |
|---|---|---|
| Cash-flow evidence from state | `request_credit` reads year-stamped filed documents or `compliance_filed:cash_flow_projection:` markers | Pass |
| Farm-plan evidence from state | `extendedSystems.farmPlan.plans` or filed `crop_plan`/`farm_plan:` markers | Pass |
| Caller booleans rejected | `cashFlowProjectionFiled`/`farmPlanFiled` are echoed in `ignoredArgs` | Pass |
| Verified projection artifact | `file_lender_package` requires `lender_doc:cash_flow_projection:<consultId>` resolved through `resolveProjectionArtifact`; a bare name is refused | Pass |
| FILING_REQUIRED | `creditDecision` refuses with `FILING_REQUIRED` and the fallback product/lag | Pass |

Trace: `creditDecision` prerequisites; `file_lender_package`. No finding.
