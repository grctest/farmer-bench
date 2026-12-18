# Stage 3 — Plan and cash-flow evidence (government direct credit)

Verdict: **Fully functional**. Evidence class: **source-verified** (no runtime probe).

Both evidence inputs are read from persisted, year-stamped state. A bare caller name or boolean cannot satisfy either gate; the cash-flow projection requires a verified accountant artifact.

## Gate levels

- **Exposed** — Pass: `file_lender_package` (`finance-credit.ts:602`, order 21.65) and `record_farm_plan` (`farm-plan.ts#record_farm_plan`, order 97.1) are registered, phase `M/A/E`, provider-visible.
- **Reachable / Executed / Effective** — Pass: `request_credit` derives `cashFlowProjectionFiled` and `farmPlanFiled` from `lenderFiledDocuments` / `extendedSystems.farmPlan.plans` / year-stamped `filed:` markers (`finance-credit.ts:252-266`). Caller booleans are echoed in `ignoredArgs` (`:238-243`).
- **Observable / Recoverable** — Pass: a missing artifact returns `MISSING_DOCUMENT` with `enablingTool: 'manage_consultation'` (`:651-666`); `creditDecision` returns `FILING_REQUIRED` and the denial response names `file_lender_package`.

## Complete trace

| Layer | Value | Exact source symbol | Evidence |
|---|---|---|---|
| Public tool | `file_lender_package`, `record_farm_plan`, `get_farm_plan_status` | `finance-credit.ts#file_lender_package` (`:602`), `farm-plan.ts#record_farm_plan` (`:22`) | source-verified |
| Handler | Requires `lender_doc:cash_flow_projection:<consultId>` resolved through `resolveProjectionArtifact`; refuses a bare name; writes year-stamped `lender_doc:<year>:…` markers | `finance-credit.ts#file_lender_package` `:621-686` | source-verified |
| Engine mutation | `resolveProjectionArtifact` checks accountant/finance/deliverable kind/quality; `verifiedProjectionDocumentKeys` is the read twin | `consultation.ts#resolveProjectionArtifact` (`:1711`), `#verifiedProjectionDocumentKeys` (`:1690`) | source-verified |
| Night caller | none — filing is a tool-time state write; Night reads the same markers via `lenderFiledDocuments` for line terms | `lender.ts#lenderFiledDocuments` (`:592`) | source-verified |
| Observation | `get_credit_status` publishes the same derived filing booleans | `finance.ts#get_credit_status` `:1284-1298` | source-verified |
| Ledger effect | none (document filing moves no cash) | `finance-credit.ts#file_lender_package` `:703-731` | source-verified |

## Evidence matrix

| Gate | Evidence | Result |
|---|---|---|
| Cash-flow evidence from state | `lenderFiledDocuments(applications, yearIndex).includes('cash_flow_projection')` or `filed:cash_flow_projection:` marker (`finance-credit.ts:256-260`) | Pass |
| Farm-plan evidence from state | `extendedSystems.farmPlan.plans.length > 0` or filed `crop_plan` / `filed:farm_plan:` markers (`:261-266`) | Pass |
| Caller booleans rejected | `cashFlowProjectionFiled`/`farmPlanFiled` pushed to `ignoredArgs` (`:238-243`) | Pass |
| Verified projection artifact | `file_lender_package` resolves `lender_doc:cash_flow_projection:<consultId>` through `resolveProjectionArtifact`; a bare name returns `MISSING_DOCUMENT` | Pass |
| Year scoping | `lenderFiledDocuments` filters markers by `yearIndex` (`lender.ts:592-609`) | Pass |
| FILING_REQUIRED | `creditDecision` returns `FILING_REQUIRED` with the 14-day fallback when either filing is missing (`credit.ts:420-431`) | Pass |

## Findings

No finding at this stage. (The related two-authority divergence is tracked as GOV-24-03 in stage 5: `creditProductAvailable` omits the filing checks even though `creditDecision` applies them.)

## Resolved since prior audit

- Verified projection artifact and state-derived filing gates are unchanged and remain closed; no re-report.
