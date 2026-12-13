# Stage 3 - Best time to engage

Verdict: **Functional.** The review window, due day and covenant check day are live, predictable and observable before the agent commits.

## Evidence matrix

| Claim | Evidence | Class |
|---|---|---|
| Review window opens day 1 and closes day 30 | `lender.ts#REVIEW_WINDOW_OPEN_DAY:38`, `#REVIEW_WINDOW_CLOSE_DAY:41`, `#lenderReviewWindowOpen:120-128` | source-verified |
| A second window opens at the operating-line due day | `lender.ts:124-127` (`day >= OPERATING_LINE_DUE_DAY`), `#OPERATING_LINE_DUE_DAY:44` | source-verified |
| Filing inside the window earns full terms | `finance-credit.ts:686-699` passes package status only when `inReviewWindow`; otherwise forces incomplete | source-verified |
| Day 275 and day 306 are published as obligations | `src/farmbench/tools/registry/finance.ts:266-267` (`line_due`, `covenant_check`, enabling `get_lender_status`) | source-verified |
| Status exposes window, package, missing docs, deadlines | `get_lender_status` data `reviewWindowOpen`, `package`, `nextCovenantCheckDay`, `rollover` (`finance.ts:1450-1518`) | source-verified |
| Night actually runs the covenant/rollover pass | `finance/lending-night.ts#covenantsNight:152-204`; composer `finance-system.ts:204` | source-verified |
| Six required documents are enumerable before filing | `lender.ts#LENDER_PACKAGE_DOCUMENTS:63-70`; `get_credit_status`/`get_lender_status` expose package missing list | source-verified |

## Trace

Observation -> `get_lender_status` (`reviewWindowOpen`, `package.missing`, `lineLimit`, `rollover.reason`) -> `file_lender_package` with the six documents plus a verified accountant projection artifact (`consultation.ts#resolveProjectionArtifact:1595-1616`) -> persisted year keys -> draw/rollover terms.

## Notes

- Best practice is to file early in days 1-30 with a verified `cash_flow_projection` artifact; the projection requires an accountant consultation deliverable of sufficient quality (`MIN_PROJECTION_QUALITY`).
- The status readout reports the window for any day, so the agent can see that day 275 re-opens it.
