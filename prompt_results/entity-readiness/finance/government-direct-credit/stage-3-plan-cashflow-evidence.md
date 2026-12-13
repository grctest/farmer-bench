# Stage 3 - Plan and cash-flow evidence

Evidence class: source-verified unless labelled otherwise. Runtime: not re-probed.

## Derivation

`cashFlowProjectionFiled` is true when the year-scoped filed lender documents include
`cash_flow_projection` (a verified projection key with a non-empty artifact) or a
`compliance_filed:cash_flow_projection:` application marker exists.

`farmPlanFiled` is true when `extendedSystems.farmPlan.plans` is non-empty, or `crop_plan` is
among the filed lender documents, or a `compliance_filed:farm_plan:` marker exists.

Both are read from persisted state. The handler explicitly ignores caller
`cashFlowProjectionFiled` and `farmPlanFiled` arguments and echoes them in `ignoredArgs`.

## Evidence quality

`lenderFiledDocuments` reads year-stamped `lender_doc:<year>:<doc>` keys and legacy ones;
an unverified `cash_flow_projection:` string without an artifact is filtered out. A prior
year's filing cannot satisfy this year's package.

## Evidence matrix

| Claim | Evidence | Class |
| --- | --- | --- |
| Cash-flow evidence is state-derived | `request_credit` 251-259; `lender.ts#lenderFiledDocuments` | source-verified |
| Farm-plan evidence is state-derived | `request_credit` 260-265 | source-verified |
| Caller flags are ignored | `request_credit` 237-242 | source-verified |

## Verdict

Fully functional.
