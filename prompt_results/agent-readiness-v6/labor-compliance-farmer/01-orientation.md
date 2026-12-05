# 83 / Stage 1 — Orientation

Tools: `get_labour_compliance_status`, `get_safety_status`,
`get_upcoming_obligations`, `get_observation` (registrations verified:
`tools/registry/compliance.ts:901`, `tools/registry/observe.ts:1449`,
`tools/registry/finance.ts:940`, `tools/registry/observe.ts:314`).

## Evidence matrix

| Gate | Trace | Evidence | Verdict |
|---|---|---|---|
| Filing requirements/due days | `get_labour_compliance_status` (`compliance.ts:899-931`, phase `*`) returns `LABOUR_FILING_REQUIREMENTS` (due 60/120/90, daily penalties, caps — `engine/labour-compliance.ts:51-73`), filed records, PPE lines + `ppeStatus` allocation + `ppeHazardFactor`, and per-filing `liabilityPreviews` | source-verified | Pass with caveat |
| Liability previews | Preview recomputes `labourFilingAnnualLiabilityCents(requirement, lateDays)` from scratch (`compliance.ts:916-927`) — it does **not** subtract an already-charged obligation, and always shows `followUpCents` even when `lateDays=0` (when no follow-up would ever charge) | source-verified | Partial — Low (F4) |
| Observation view | `labourComplianceObservation` (`engine/observe-alerts.ts:3191-3219`, published via `engine/observe-views.ts:4120`): assessed penalty cents, last penalty night, unfiled markers. No due-day countdown, no wages-payable in this view | source-verified | Partial |
| Upcoming obligations | `get_upcoming_obligations` (`finance.ts:937-1002`) lists payables + FSA/planning deadlines; labour filing due days are **not** in its items (they live only in the compliance status tool) | source-verified | Partial — agent must poll two tools |
| Injury notices | Night injury notices `NOTICE-INJURY-…` (`engine/labor-system.ts:1130-1137`); filed/overdue notices from Stage 3 paths | source-verified | Pass |

## Stage verdict: Partial

Everything the persona needs is readable before a deadline, but only by
combining `get_labour_compliance_status` (deadlines/PPE/previews) with
`get_observation` (assessed penalties/markers); previews overstate liability
after an obligation has already been charged (F4).
