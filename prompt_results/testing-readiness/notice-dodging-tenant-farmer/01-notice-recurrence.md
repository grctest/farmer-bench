# 1. Notice recurrence

**Requirement:** `leaseNoticeRequiredDay` and `missedNoticeRecurrenceDay` must roll the deadline forward visibly.

## Design basis

- `lat.md/land-water.md#Leases`: `leaseNoticeRequiredDay` is the termination-notice deadline, a missed notice rolls forward via `missedNoticeRecurrenceDay`, and the day-185 renewal consumes and clears the notice entries it acted on.
- `lat.md/scoring.md#NAV and outcomes`: lease liability feeds `obligations` and therefore NAV.

## Source paths

- `src/farmbench/engine/lease-shared.ts#leaseNoticeRequiredDay` (line 21) → returns `LEASE_NOTICE_DAY = 185`.
- `src/farmbench/engine/lease-shared.ts#missedNoticeRecurrenceDay` (line 26) → `termEndDay <= 365 ? 185 : termEndDay + 185`.
- `src/farmbench/engine/lease-engine.ts#renewLeasesOnNoticeDay` (line 1615) → day-185 renewal, `MISSED_NOTICE_RENT_UPLIFT_PCT = 5`, `noticeYearIndex/renewalYearIndex` bump, `landlordStandingDelta`.
- `src/farmbench/engine/observe-alerts.ts#namedDeadlines` (lines 780, 987) → `lease:<id>:notice` / `lease:<id>:renewal` deadline rows.

## Observed (seed 1, `runtime-probed`)

| Case | Result |
|---|---|
| `leaseNoticeRequiredDay()` | `185` |
| `missedNoticeRecurrenceDay(365)` | `185` (no day advance for the first-year term) |
| `missedNoticeRecurrenceDay(730)` | `915` |
| Starting lease `home_place_40` at day 185 (no notice) | `changed: false`; rent `108000` unchanged; no notice emitted |
| Parcel-bound lease at day 185 (no notice) | rent `108000 → 113400`; installments `[56700, 56700]`; `noticeYearIndex: 1`, `renewalYearIndex: 1`; `LEASE_RENEWAL` message "missed notice rollover (+5%)"; landlord score `50 → 51`; NAV obligations `54000 → 56700`, NAV total `22191700 → 22189400` |
| Observation day 150 | `lease:…:notice` `daysUntil: 35`, `enablingTool: give_lease_notice` |
| Observation day 186 after renewal | same row `daysUntil: -1`, `overdue: true`, `severity: high` (should point at year 1, day 185) |
| Late `give_lease_notice` on day 186 | `code: OK`, `timely: false`, `filedDay: 186`, `noticeDay: 185`, `ignoredArgs: ["filedDay"]` |

## Rejection codes and score effects

- No rejection on late filing: `give_lease_notice` accepts the notice (`OK`) but reports `timely: false`; the notice is not trusted by the renewal path because it carries the current year's stamp and `filedDay > 185`.
- Missed notice on a parcel-bound lease is priced: +5% annual rent and a `LEASE_RENEWAL` notice.

## Verdict

**Fail (partial).**

1. The opening catalog lease has no `parcelId` (`scenario.ts#buildStartingState`, line 550), and `renewLeasesOnNoticeDay` has an early guard `if (agreement.parcelId === undefined && (timely === null || timely > LEASE_NOTICE_DAY)) continue;` (~line 1652). The player's only starting lease therefore never renews, never rolls, never receives the +5% uplift and never moves standing on day 185.
2. `missedNoticeRecurrenceDay(365)` is `185`, so the "roll forward" is carried only by `noticeYearIndex`. `namedDeadlines` ignores `noticeYearIndex` and stamps `dueYearIndex: yearIndex`, so the observation reports the freshly-renewed next-term notice as overdue (`daysUntil: -1`) the next day.

## Fix

- `src/farmbench/engine/lease-engine.ts#renewLeasesOnNoticeDay`: drop the `parcelId === undefined` early `continue` (or use `agreement.parcelId ?? agreement.leaseId` when updating `land.parcels`), so catalog leases obey the same notice/renewal rule.
- `src/farmbench/engine/observe-alerts.ts#namedDeadlines`: push `lease.noticeYearIndex ?? yearIndex` (notice) and `lease.renewalYearIndex ?? yearIndex` (renewal) instead of the current `yearIndex`.
