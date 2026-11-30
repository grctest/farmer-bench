# Stage 3 — Plan and cash-flow evidence

Verdict: **Fully functional**. Evidence **source-verified**; runtime not re-probed.

## Evidence matrix

| Gate | Current source | Result |
|---|---|---|
| Cash-flow filing | `lenderFiledDocuments(applications, yearIndex)` + `filed:cash_flow_projection:` (`finance-credit.ts:196-204`; `lender.ts#lenderFiledDocuments:458-480`) | Pass |
| Farm plan | `state.extendedSystems.farmPlan.plans.length > 0` or filed `farm_plan` marker (`finance-credit.ts:205-210`) | Pass |
| Caller text ignored | `cashFlowProjectionFiled`/`farmPlanFiled` pushed to `ignoredArgs` (`finance-credit.ts:182-187`) | Pass |
| Gate | `FILING_REQUIRED` when either is absent (`credit.ts:250-261`) | Pass |

## Complete trace

- **Public tool**: `request_credit`; the read-only `get_credit_status` accepts the same flags only under `whatIf:true` and mutates nothing (`finance.ts:991-1004`).
- **Handler**: derives both booleans from persisted applications/farm-plan state; caller values are echoed as ignored.
- **Engine mutation**: none at this stage (the flags only gate scheduling).
- **Night caller**: none.
- **Observation**: `get_credit_status` reports the derived `cashFlowProjectionFiled`/`farmPlanFiled`; filings are produced through the farm-plan and lender-document tools, not a caller string.
- **Ledger/NAV**: none.
- **Exact symbols**: `lenderFiledDocuments`, `LENDER_FILED_DOC_PREFIX`, `COMPLIANCE_FILED_PREFIX`, `creditDecision`, `farmPlan.plans`.

## Finding

None at this stage. Source-derived filing checks are state-bound; no caller text can substitute.

## Renewal (current source, 2026-11-30)

Renewed against current `src/farmbench` on 2026-11-30: this stage is **partially functional** in current source. GOV-01 duplicate approved request still stacks a loan (money-mint risk); GOV-02..05 remain. Post-remediation context: OL-04 horizon guard returns `LEAD_TIME_EXCEEDS_HORIZON` before the guarantee fee posts. Current authoritative symbols: `src/farmbench/engine/credit.ts#lenderStandingTermFactor`. Evidence class: **source-verified** (symbol existence and wiring read directly); no runtime provider or full suite was run. See `findings-and-fixes.md` for the ranked open/resolved set.
