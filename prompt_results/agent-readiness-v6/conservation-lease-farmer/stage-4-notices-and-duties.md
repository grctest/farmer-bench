# Stage 4 - Notices and duties

Goal: trace `honour_land_enterprise_duty` with `enrollmentId` and `dutyCode`;
verify due-day timing, one-time acknowledgement, observable alerts, Night
breach detection and clawback posting.

## Evidence matrix

| Gate | Result | Evidence |
| --- | --- | --- |
| Exposed | Pass | `honour_land_enterprise_duty`, phase `M/A/E` (`registry/land-enterprises.ts:94-121`) |
| Reachable | Pass | Requires an active enrollment and a matching duty code |
| Executed | Pass | `honourLandEnterpriseDuty` (`land-enterprises.ts:409-471`) |
| Effective | Partial | Acknowledgement is one-time, but due day is absolute day-of-year |
| Observable/recoverable | Pass | Duty alerts with enabling tool (`:580-600`) |
| Settled/durable | Pass | `acknowledgedYearIndex/Day` persist |
| Repeatable/economical | Partial | Cash-capped clawback on breach |

## Trace

- Tool/schema: `honour_land_enterprise_duty`, `enrollmentId`/`enrollment_id`,
  `dutyCode`/`duty_code` (`registry/land-enterprises.ts:105-110`).
- Handler: `honourLandEnterpriseDuty` (`engine/land-enterprises.ts:409`).
- Timing: `overdue = dueYearIndex < year || (same year && day > dueDay)`
  (`:426-429`); overdue returns `DUTY_OVERDUE`.
- One-time: `breached` or `acknowledgedDay !== undefined` returns
  `ALREADY_RESOLVED` (`:423-425`).
- Night breach: `advanceLandEnterpriseNight` marks unacknowledged duties
  past due as `breached` and posts a clawback (`:474-562`), called from
  `events.ts:1228`.
- Notice: `LAND_ENTERPRISE_BREACH` with clawed-back cents (`:538-551`).
- Source symbols: `#honourLandEnterpriseDuty`, `#advanceLandEnterpriseNight`.
- Evidence class: source-verified.

## Notes

- Because `dueDay` is a day-of-year and enrollment can happen on any day, an
  enrollment after day 120 (easement) or 90 (hunting) is already overdue and
  will be breached the next Night. That is finding L2.
- Breach clawback is `min(cashCents, computed)` (`:492-500`), so a shortfall
  is silently forgiven. That is finding L3.
