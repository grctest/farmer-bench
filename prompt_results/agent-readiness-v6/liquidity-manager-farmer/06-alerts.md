# 06 — Alerts and recovery

## Scope

`buildObservation`, the payable/deadline alerts, `MAINTENANCE_DEFERRED`-style finance notices, credit denials, and overdraft/distress warnings, each followed to its exact next tool; prompt truncation must not drop the highest-severity cash warning, and rejection paths must preserve state.

> Evidence provenance — audit date 2026-12-29; runtime **not re-probed**. Committed artifact: seed `1`/`2`/`3`, rulesetId `realism_v1`, opening scenario `farm-year-1y`, horizon 365 days. All claims below are `source-verified`.

## Stage verdict

**Fully functional (source-verified).** Every finance warning has a resolved enabling tool; critical cash alerts outrank high/medium/low under prompt trimming; and refusals are completed before any state commit (state hash unchanged). A minor enabling-tool choice is flagged in LM-10.

## Evidence matrix

| Warning / path | Producing symbol | Emitted to | Next tool | Evidence |
|---|---|---|---|---|
| Payable wall (14 d) | `observe-views.ts` `buildObservation` → `upcomingObligationItems(state, 14)` | `Observation.cashFlow` `{payableCents, overdueCents, lineHeadroomCents, runwayDays, critical}`; `cashFlow:payable_wall` alert when `total > cash+lineHeadroom` | `project_cash_flow` | source-verified |
| Payable wall (30 d) | `upcomingNamedDeadlines` / `get_upcoming_obligations` | `deadlines` (each with `enablingTool`) | e.g. `get_lender_status`, `settle_option`, `close_position`, `get_contract_terms`, `apply_grant`, `file_acreage_report`, `close_program_documents`, `appeal_contract_default`, `get_certifications` | source-verified |
| Covenant breach / default / line frozen | `lender.ts` notices `COVENANT_WAIVER`, `COVENANT_DEFAULT`, `COVENANT_BREACH`, `OPERATING_LINE_FROZEN` | `state.notices` → `noticeEnablingTool` (`NOTICE_TOOL_BY_CODE`), severity from `noticeSeverity` (`COVENANT_DEFAULT`/`COVENANT_BREACH` high; `OPERATING_LINE_FROZEN` medium) | `get_lender_status` | source-verified |
| Overdraft distress | `credit.ts` `OVERDRAFT_DISTRESS` notice | `notices` → alert | `get_lender_status` | source-verified |
| Micro-loan default receipt | `emergencyMicroCreditObservation` (`credit.ts`) → `Observation.finance.emergencyLoan` | detail object with `enablingTool:'get_insolvency_status'` | `get_insolvency_status` | source-verified |
| Credit denial | `request_credit` returns `CREDIT_DENIED` with `enablingTool` | tool result (`creditDenialEnablingTool`: `clear_supplier_hold`, `request_credit`, `file_lender_package`, `build_structure`, `get_credit_status`) | per reason | source-verified |
| Upkeep deferred | `finance-upkeep.ts` / `upkeep.ts` `UPKEEP_DEBT_ACCRUAL`, `MAINTENANCE_DEFERRED` | notices / alerts with mapped tools (`manage_shop`, `schedule_maintenance`, etc.) | mapped | source-verified |
| Lien block | `lienSaleStatusForLot` / guard | `SALE_REQUIRES_LIEN_RELEASE` notice | `pay_off_lien` → `release_lien` (routing through `NOTICE_TOOL_BY_CODE`→`release_lien`) | source-verified |
| Micro-loan cross-year | `MICRO_LOAN_CROSS_YEAR` notice | notices | (informational) | source-verified |

## Complete trace

1. **Observation build.** `buildObservation` (`observe.ts` → `observe-views.ts`) attaches `cashFlow` from `upcomingObligationItems(state,14)` and computes `lineHeadroomCents = min(operatingLineCents − debtCents, persistedLineLimit + pledgedCollateralHeadroom − debtCents)`. It marks the wall `critical` only when `obligations.totalCents > cashCents + lineHeadroomCents`. When critical it appends alert `{id:'cash_flow:payable_wall', kind:'finance', severity:'critical', enablingTool:'project_cash_flow'}`.
2. **Notice → tool.** `noticeEnablingTool` (`observe-alerts.ts`) maps a persisted notice's `code` through `NOTICE_TOOL_BY_CODE` and validates the resolved name against the live provider-visible registry (`validateRegisteredToolReference`); an unresolved reference is dropped rather than advertised. `noticeSeverity` classifies `COVENANT_DEFAULT`/`COVENANT_BREACH`/`OVERDRAFT_DISTRESS` as high. Finance codes mapped: `COVENANT_WAIVER`/`COVENANT_DEFAULT`/`COVENANT_BREACH`/`OPERATING_LINE_FROZEN`/`OVERDRAFT_DISTRESS`/`LIEN_RELEASED` → `get_lender_status`; `SALE_REQUIRES_LIEN_RELEASE` → `release_lien`.
3. **Deadlines.** The 60-day deadline projection names contract, insurance, certification, lease and compliance dates; obligations and scheduled items stay within three days. `get_upcoming_obligations.deadlines` carries per-item `enablingTool` (`loan_due`/`covenant_check` → `get_lender_status`; option → `settle_option`; futures → `close_position`; contract → `get_contract_terms`; FSA → `apply_grant`/`file_acreage_report`/`close_program_documents`; certification → `get_certifications`). LM-10 notes `loan_due`'s tool is an inspection rather than the repayment/refinance action.
4. **Truncation safety.** `selectPromptAlerts` sorts by `alertPriority` (`critical` 0, `high` 1, `medium` 2, `low` 3) then id, dedupes by id keeping the highest severity, and the prompt keeps the first `MAX_PROMPT_ALERTS` (25). A `critical` `cash_flow:payable_wall` alert is therefore never dropped in favour of a lower-severity row; dropped critical alerts are separately enumerated (bounded) in the prompt context (`MAX_DROPPED_CRITICAL_ALERT_IDS`).
5. **Rejection/retry state safety.** Every finance refusal (`LOAN_LIMIT_EXCEEDED`, `VALIDATION_ERROR`, `INVALID_AMOUNT`, `NOT_ELIGIBLE`, `PRECONDITION_FAILED`, `INSUFFICIENT_FUNDS`, `PAYOFF_REQUIRED`, `CREDIT_DENIED`, etc.) returns the original `state` reference unless an intentional record is made (`commercial_denial:` marker on a commercial denial; `COLLATERAL_PLEDGED`/`LIEN_RELEASED` on success). The dispatcher shadows `stateHashBefore` when a refusal leaves state untouched, so the agent sees before == after. Identical failures are locked after three attempts per phase with `lockedUntilPhase` and a recovery hint. `dry_run:true` runs the handler on `structuredClone` and returns the original state plus a `previewDigest`.

## Findings surfaced

- **LM-10 (Low)** — `loan_due` names `get_lender_status` (inspection) rather than the repayment/refinance action.
- **LM-08 (Low)** — the per-round `Observation.finance.navCents` is one basis; the alert theme still surfaces solvency via `cashFlow`.

