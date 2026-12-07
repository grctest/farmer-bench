# Stage 3 — Plan and cash-flow evidence

**Stage verdict: fully functional.**

The farm plan and cash-flow projection are read from persisted state, not caller text; caller filing flags are ignored and echoed.

## Evidence matrix

| Gate | Evidence |
|---|---|
| Exposed | `request_credit` (`finance-credit.ts:156`). |
| Reachable | Requires a filed projection and farm plan when applying for government direct. |
| Executed | `finance-credit.ts:233-247`, `:282-291`. |
| Effective | `cashFlowProjectionFiled` = filed docs include `cash_flow_projection` or a compliance marker (`finance-credit.ts:237-241`); `farmPlanFiled` = persisted farm-plan entries, a filed `crop_plan`, or a compliance marker (`:242-247`). Caller `cashFlowProjectionFiled`/`farmPlanFiled` go to `ignoredArgs` (`:219-224`). |
| Observable | `ignoredArgs` in the response (`finance-credit.ts:530`); refusal `FILING_REQUIRED` (`credit.ts:294-305`). |
| Settled | No posting on refusal. |
| Repeatable | Reads current-year filed documents through `lenderFiledDocuments(applications, yearIndex)` (`lender.ts:595-629`). |

## Trace

- Authority: `lenderFiledDocuments` and `state.extendedSystems.farmPlan` (`finance-credit.ts:233-247`).
- Decision input: `CreditPrerequisites.cashFlowProjectionFiled` / `farmPlanFiled` (`credit.ts:171-174`).
- Persisted state: applications markers and farm-plan seam.
- Observation: `ignoredArgs` and decision reason.

## Assessment

No caller-supplied filing claim is trusted. No defect found at this stage.
