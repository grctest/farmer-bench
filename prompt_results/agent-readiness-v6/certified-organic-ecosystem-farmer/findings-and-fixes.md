# Findings and fixes - certified-organic + ecosystem-services farmer

Fixed setup: seed 42, current ruleset, "standard diversified farm", 365 days. Runtime: **not re-probed**.

Ranked: Critical, High, Medium, Low.

## F09-01 - Multi-year organic premium is unreachable inside one 365-day run

- **Severity:** Medium
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/engine/certifications.ts#certificationUnreachableThisRun`, `src/farmbench/catalog/data/certifications/certifications.json` (`organic`)
- **Why:** `organic` has `transition_years: 3`; `certificationUnreachableThisRun` is `transition_years*365 > 365 - clock.day` (`certifications.ts:180`), which is always true in a one-year run. `apply_certification` returns `CONFIRM_REQUIRED` and no 18% premium can be paid. Only `organic_transitional` (0 years, 9%) pays in-season.
- **Exact fix:** Keep the multi-year organic row as carryover-only but make the intent explicit in the catalog description and in `get_certifications` (already `premiumCarryoverOnly`). If a full organic premium is meant to be reachable, add a prorated in-season organic profile or reduce the transition to a value that fits the horizon; otherwise close this as documented-by-design rather than an open defect.
- **Positive regression scenario:** apply `organic_transitional` on day 1, file two corroborated records, sell an eligible crop, assert a 9% premium is paid.
- **Negative regression scenario:** apply `organic` on day 1 with `confirm: true`, advance 365 days, assert no organic premium is ever paid and `get_certifications.unreachableThisRun` stays true.

## F09-02 - Certification record corroboration uses work-order due date, not completion date

- **Severity:** Low
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/engine/certifications.ts#certificationEvidenceCorroborated`
- **Why:** field evidence is matched with `order.dueDay === evidence.day && order.dueYearIndex === evidence.yearIndex` (`certifications.ts:496-502`). A work order that completed after its due date can still substantiate a record dated at the due day, so the record can claim work earlier than it actually happened.
- **Exact fix:** Prefer a persisted completion day/year on `WorkOrderState` when present (fall back to due date only for legacy orders), and require `evidence.day >= completionDay`.
- **Positive regression scenario:** complete a work order on its due day, file a record for that day, assert `log_certification_record` returns OK.
- **Negative regression scenario:** complete a work order after its due day, file a record dated at the due day, assert it is rejected with `VALIDATION_ERROR`.

## Resolved / not findings

- Ecosystem evidence is state-bound: `verifyEcosystemCreditsFromState` requires `ecosystemEvidenceValid(..., state)` and `ecosystemFieldPracticeEligible` (`ecosystem-markets.ts:498-578`).
- `auditCertificationsNight` has a live Night caller (`engine/finance/lending-night.ts:147`).
- `recordCompletedWorkOrder` has a live scheduler caller (`engine/scheduler/index.ts:2345`).
- All crop sale outlets pass `saleUnits`, so the premium proration is consistent.
