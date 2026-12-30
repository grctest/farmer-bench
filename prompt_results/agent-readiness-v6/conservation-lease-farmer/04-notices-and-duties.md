# Stage 4 — Notices and duties

## Verdict

**Fully functional for normal-season enrollments; partial for late-year
enrollments** (source-verified). A duty is created at enrollment, published in
alerts, acknowledged once before its due day via
`honour_land_enterprise_duty`, and breached on the first Night past the due day
with a saved clawback. A duty whose due day is scheduled to day 365 can never
breach because the expiry sweep removes the enrollment first (CF-04).

## Evidence matrix

| Gate | Tool / action + schema | Registration / availability | Handler → engine mutation | Night caller | Persisted / invariant | Observation / alert | Source symbol | Evidence |
|---|---|---|---|---|---|---|---|---|
| Honour duty | `honour_land_enterprise_duty`; exported schema admits `enrollment_id`, `duty_code` (and camelCase via aliases/handler) | order 159.5, `operations`, `M/A/E`, always available | reads `enrollmentId`/`enrollment_id`, `dutyCode`/`duty_code`; calls `honourLandEnterpriseDuty` | — | sets `duty.acknowledgedYearIndex/Day` | emits notice `<code> Honoured`, `uniqueNoticeId('NOTICE-LAND-DUTY-...')` | `honourLandEnterpriseDuty` (`land-enterprises.ts:508`) | source-verified |
| Unknown ids | — | — | `UNKNOWN_ID` (enrollment), `UNKNOWN_DUTY` (code) | — | — | — | same | source-verified |
| One-time | — | — | `ALREADY_RESOLVED` if `breached` or `acknowledgedDay !== undefined` | — | — | — | `land-enterprises.ts:522-524` | source-verified |
| Due-day timing | — | — | overdue when `dueYearIndex < yearIndex` or (same year and `day > dueDay`) → `DUTY_OVERDUE`; acknowledgement on the due day itself is allowed | — | — | — | `land-enterprises.ts:525-528` | source-verified |
| Duty creation | inside `enrollLandEnterprise` | — | `firstDutyDueDay(profile.dutyDueDay, clock.day)`: `dutyDueDay` if enrolled on/before it, else `min(365, enrolledDay + max(1, dutyDueDay - 1))` | — | duty starts `breached:false` | notice `<profile.notice>`, message `${label} active on ${fieldId}` | `firstDutyDueDay` (`land-enterprises.ts:192`) | source-verified |
| Observable alerts | `get_observation`, `get_land_enterprise_status` | — | `landEnterpriseAlerts` maps duties | — | — | unacknowledged duty: medium severity, `enablingTool:'honour_land_enterprise_duty'`, id `land-duty:<id>:<code>`; honoured: low; breached: high without enabling tool | `landEnterpriseAlerts` (`land-enterprises.ts:688`) | source-verified |
| Night breach | events tick | `createEventSystem` always runs in a session; `advanceLandEnterpriseNight` called only when `clock.phase === 'night'` (`events.ts:1234`) | finds unacknowledged duties past due | yes — `events` system on night phase, after `sweepExpiredLandEnterprises` | marks `duty.breached=true`; posts clawback once; emits `LAND_ENTERPRISE_BREACH` | `LAND_ENTERPRISE_BREACH` mapped to `enroll_land_enterprise` (`observe-alerts.ts:5645`) | `advanceLandEnterpriseNight` (`land-enterprises.ts:579`) | source-verified |
| Breach clawback | — | — | `clawbackCents = round(annualPaymentCents * 0.2 * breached / max(1, duties.length))`; cash pays what it can, remainder to `accounts_payable` | night | no cycle written; enrollment stays active and restricted | notice includes clawback and any payable | `advanceLandEnterpriseNight` (`land-enterprises.ts:596-672`) | source-verified |

## Trace

1. Enrollment posts the informational notice and a duty whose code is the
   profile's `notice` (`Easement Stewardship` for the easement at day 120,
   `Hunting Lease Safety` for the hunting lease at day 90).
2. `get_land_enterprise_status` / `get_observation` expose the duty and its
   due day; unacknowledged duties are medium-severity alerts naming
   `honour_land_enterprise_duty`.
3. `honourLandEnterpriseDuty` validates the enrollment and duty code, refuses a
   re-acknowledgement (`ALREADY_RESOLVED`), refuses after the due day
   (`DUTY_OVERDUE`), and stamps the acknowledgement plus a notice.
4. On the first Night tick with `completedClock.day > dueDay` (same year), the
   events system calls `advanceLandEnterpriseNight`, which marks the duty
   breached and posts the 20% clawback (cash first, remainder to
   `accounts_payable`).
5. A breach does **not** free the field or terminate the enrollment: the
   conservation restriction remains active until expiry or explicit
   termination, and termination would claw back another 20%.

## Gaps

- **CF-04 (Medium)**: `firstDutyDueDay` returns `min(365, …)`. At the day-365
  night tick `completedClock` has already rolled to `yearIndex+1`, and
  `advanceLandEnterpriseNight` runs `sweepExpiredLandEnterprises` **before**
  evaluating duties, so an enrollment with `dueDay:365` (enrolled after day 245
  for the easement, after day 275 for the hunting lease) is removed without
  ever being breached or honoured. Fix: evaluate unhonoured duties before the
  sweep, or cap `firstDutyDueDay` below `365`.
- **CF-07 (Low)**: the `LAND_ENTERPRISE_BREACH` notice's enabling tool is
  `enroll_land_enterprise`, which cannot resolve an active enrollment. Fix the
  map entry to `get_land_enterprise_status` or `terminate_land_enterprise`.
- Runtime probe: not performed.
