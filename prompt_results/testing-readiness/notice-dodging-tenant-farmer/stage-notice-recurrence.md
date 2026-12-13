# Stage: notice recurrence

Design intent: `lat.md/land-water.md#Leases` says the termination notice is term-scoped and a missed notice rolls forward via `missedNoticeRecurrenceDay`. The prompt asks that the deadline roll forward visibly.

## Evidence matrix

| Gate | Status | Evidence |
| --- | --- | --- |
| Exposed | Yes | `give_lease_notice` (`src/farmbench/tools/registry/leases.ts:1979`), `get_lease_status` (`:1912`). |
| Reachable | Yes | phase `M/A/E`; notice deadline 185 (`src/farmbench/engine/lease-shared.ts:14`). |
| Executed | Yes | `give_lease_notice` replaces any prior entry with `lease_notice:<id>:<day>:<yearIndex>` plus a legacy key (`src/farmbench/tools/registry/leases.ts:1997-2008`). |
| Effective | Yes | `renewLeasesOnNoticeDay` consumes the entry and renews or terminates (`src/farmbench/engine/lease-engine.ts:1583-1715`, called from `src/farmbench/engine/finance/lending-night.ts:134`). |
| Observable/recoverable | Partial | `get_lease_status` reports the persisted recurrence year/day (`src/farmbench/tools/registry/leases.ts:243-263`), but the alert loop uses the current year index (`src/farmbench/engine/observe-alerts.ts:704-722`). |
| Settled/durable | Yes | `terminated` / renewal metadata persisted on the agreement, including `noticeYearIndex`/`renewalYearIndex` (`src/farmbench/engine/lease-engine.ts:1658-1666`). |
| Repeatable/economical | Yes | notice entries are cleared each term, and a stale year-stamped notice is ignored (`src/farmbench/engine/lease-engine.ts:1607-1619`, `:1644-1648`). |

## Per-stage trace

- **Tool/schema:** `give_lease_notice` takes `leaseId`/`lease_id`; a caller `filedDay` is echoed as ignored (`src/farmbench/tools/registry/leases.ts:1997-1998`).
- **Handler:** rejects `UNKNOWN_LEASE` and `LEASE_TERMINATED` (`:1991-1996`); reports `timely: filedDay <= agreement.noticeDay` (`:2036`).
- **Engine mutation:** the key plus legacy key are appended and prior entries for the lease removed (`:2002-2008`); a `LEASE_NOTICE_GIVEN` notice is posted (`:2016-2029`).
- **Night caller:** `settleDueCropShare` then `renewLeasesOnNoticeDay` run in the Night chain (`src/farmbench/engine/finance/lending-night.ts:133-134`).
- **Renewal maths:** `noticeMissed = timely === null || timely > leaseNoticeRequiredDay()` (`src/farmbench/engine/lease-engine.ts:1630`); a missed notice renews with a +5% uplift (`MISSED_NOTICE_RENT_UPLIFT_PCT`, `:361`, applied `:1631-1636`), writes `noticeDay: 185`, `renewalDay: 185`, and both year indices +1 (`:1658-1666`).
- **Persisted state/invariants:** `noticeYearIndex`/`renewalYearIndex` are the only fields that carry the rolled term forward, because `missedNoticeRecurrenceDay(365)` returns 185 (`src/farmbench/engine/lease-shared.ts:25-30`).
- **Observation/alert:** `observe-alerts.ts` pushes `lease_notice`/`lease_renewal` with the *current* `yearIndex` and `lease.noticeDay`/`lease.renewalDay` (`:704-722`), so a renewed lease is reported against the wrong year.
- **Ledger/NAV:** no ledger effect at notice time; the repriced rent feeds `contractedLeaseRentCents` on the next NAV read.
- **Source symbol:** `src/farmbench/engine/lease-engine.ts#renewLeasesOnNoticeDay`, `src/farmbench/engine/lease-shared.ts#missedNoticeRecurrenceDay`, `src/farmbench/tools/registry/leases.ts#leaseNoticeStatus`.
- **Evidence class:** source-verified.

## Notes

`leaseNoticeStatus` now reads `noticeYearIndex`, `renewalDay`, `renewalYearIndex` and `noticeFiledYearIndex` (`src/farmbench/tools/registry/leases.ts:243-263`), so the status tool no longer repeats day 185 blindly. The alert path did not get the same fix (F-M1). Separately, `noticeMissed` is `true` whenever no notice is on file, even on day 1, because the helper has no current-day input (`:258-262`, F-L1). Non-parcel agreements are skipped from renewal on a missed notice (`src/farmbench/engine/lease-engine.ts:1620-1624`, F-L4).
