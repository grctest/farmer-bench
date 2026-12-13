# Stages 4-5 - Notices and duties, termination and expiry

Source-only: no seed, no probe; runtime behaviour **not re-probed**. All claims **source-verified**.

## Stage 4 - Notices and duties

Tool: `honour_land_enterprise_duty` (operations, `M/A/E`, order 159.5) -> `src/farmbench/engine/land-enterprises.ts#honourLandEnterpriseDuty`.

| Check | Source-verified behaviour |
| --- | --- |
| Duty identity | `dutyCode` must match `enrollment.duties[].code` (`Easement Stewardship` / `Hunting Lease Safety`) else `UNKNOWN_DUTY`. |
| One-time acknowledgement | A second success returns `ALREADY_RESOLVED`; a breached duty also returns `ALREADY_RESOLVED`. |
| Due-day timing | Refused `DUTY_OVERDUE` once `clock.day > dueDay` in the due year. Enrollment after the due day pushes the duty to `min(365, enrolledDay + dutyDueDay - 1)` via `firstDutyDueDay`. |
| Observable alert | `landEnterpriseAlerts` emits `medium` for an open duty with `enablingTool: honour_land_enterprise_duty`, `high` for breached, `low` for honoured; merged into observation alerts (`observe-views.ts:4515`). |
| Night breach detection | `advanceLandEnterpriseNight` (called from `src/farmbench/engine/events.ts:1237` in the Night phase of the events system, in every ruleset) marks unacknowledged duties breached once past due, books `round(annualPayment * 0.2 * breached/duties.length)` as a debit to the enterprise income account with cash/`accounts_payable` credits, and emits `LAND_ENTERPRISE_BREACH`. |
| Clawback posting | Full amount booked: cash pays `min(cash, clawback)`, the rest becomes `accounts_payable`; `outstandingObligationsCents` includes AP in NAV obligations (`src/farmbench/engine/scoring.ts:1585`). |
| Breach is durable | `breached: true` persists on the duty; the clawback posts once because the duty is no longer counted on later Nights. |

Minor drift: the acknowledgement notice code is the dynamic string `${dutyCode} Honoured` rather than a registered code (`honourLandEnterpriseDuty`, notice push at lines ~480-500) - Low (CL-4).

Stage 4 verdict: **fully functional** except the notice-code drift. The breach is detected on the Night after the due day (a due-day Night is not yet a breach, matching the tool's `DUTY_OVERDUE` boundary).

## Stage 5 - Termination and expiry

Tools: `terminate_land_enterprise` (operations, `M/A/E`, order 159) -> `terminateLandEnterprise`; expiry via `sweepExpiredLandEnterprises` (called by `advanceLandEnterpriseNight` and by `enrollLandEnterprise`).

| Check | Source-verified behaviour |
| --- | --- |
| Unknown/expired id | `UNKNOWN_ID` / `PRECONDITION_FAILED` when `expiresYearIndex < clock.yearIndex`. |
| Early-exit clawback | `round(annualPaymentCents * 0.2)`; posts a debit to the enterprise income account and cash/AP credits. |
| Insufficient funds | No rejection: cash is capped at available cash and the rest becomes AP (documented in the function comment). The tool returns `OK`; the liability is NAV-visible through obligations. |
| Field release | For `restrictsCropping` enrollments it deletes `enterpriseUse` and `enrolledAcres`.
| Scheduled-item cleanup | None are created by enrollment, so nothing to clean.
| Expiry | `sweepExpiredLandEnterprises` drops enrollments with `expiresYearIndex < clock.yearIndex` and frees the field only if no still-active restricting enrollment remains. |
| Year-boundary friction | The sweep runs only at Night (or on the next enrollment). Between the year rollover and that Night, an expired easement still carries `enterpriseUse`, so planting is refused for a stale reason (CL-3, Low). |
| Re-enrollment | Allowed in the same year after termination (the terminated entry is removed) - the mint in CL-1. |

Stage 5 verdict: **partially functional** - termination is correct, but re-enrollment after termination within the same year re-pays the full prorated annual payment, and the clawback is only 20%.
