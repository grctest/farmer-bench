# Notice recurrence

**Docs:** `lat.md/land-water.md#Leases`. **Source:** `engine/leases.ts#leaseNoticeRequiredDay:15`, `engine/leases.ts#missedNoticeRecurrenceDay:52`, `engine/lease-engine.ts:26` (`LEASE_NOTICE_DAY`). Evidence `S`,`R`.

## Intended behaviour

A null or late termination notice renews the lease; the next term's notice deadline is advanced visibly so a missed deadline cannot be silently forgotten.

## Verified path

| Lever | Observed | Class |
| --- | --- | --- |
| Ask for the notice day | `leaseNoticeRequiredDay()` returns `LEASE_NOTICE_DAY = 185` (`leases.ts:15-17`) `R` | guarded |
| Miss a notice on a term ending after year 1 | `missedNoticeRecurrenceDay(400) = 585` — rolls forward by 185, with input validation for unsafe/negative days (`leases.ts:52-57`) `R` | guarded |
| Null/late notice | `leaseRenews` delegates to `leaseRenewsAutomatically`; null or late renews (`leases.ts:25-27`) `S` | guarded |

## Verdict

**HELD.** Notice maths is state-derived and bounded; no caller-supplied deadline reaches it. No open finding on this path.
