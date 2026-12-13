# Stage 4 - Notices and renewal

Source-only: no probe. Claims **source-verified**.

Symbols: `give_lease_notice` (`leases.ts:1979`), `terminate_lease` (`leases.ts:2046`), `renewLeasesOnNoticeDay` (`lease-engine.ts:1581`), `leaseNoticeRequiredDay`/`missedNoticeRecurrenceDay` (`lease-shared.ts`), `leaseRenews` (`leases.ts`).

| Check | Source-verified behaviour |
| --- | --- |
| Deadline math | Notice day is 185 (`LEASE_NOTICE_DAY`); a timely notice is `filedDay <= agreement.noticeDay`. |
| Caller filing dates | `filedDay` is ignored; the tool uses `state.clock.day` and echoes `filedDay` in `ignoredArgs`. |
| Notice keys | Writes `lease_notice:<id>:<day>:<year>` and legacy `lease_notice:<id>:<day>` after removing older notice keys for the lease. |
| Year scope | Renewal prefers the year-stamped key and treats a key from another year as stale (`timely = null`), so a prior-year notice neither terminates nor excuses the current term. Prior F1 not reproduced. |
| Missed notice | At day 185, a missing/late notice renews the lease with a 5% uplift (`MISSED_NOTICE_RENT_UPLIFT_PCT`) and a `LEASE_RENEWAL` notice naming `request_rent_renegotiation`. |
| Night renewal | Runs from `renewLeasesOnNoticeDay` in the Night lending pass (`lending-night.ts:133-134`), once on day 185. |
| Immediate termination | `terminate_lease` marks the agreement terminated, clears notice keys and all scheduled items with `productId === leaseId` (which releases crop-share reservations because they derive from scheduled items), and returns advisory settlement values. |
| Future installment/share cleanup | Scheduled items for the lease are removed; rent installments are not scheduled items, so they stop only because `payableLeaseInstallmentCents` returns 0 for a terminated lease. |
| Duplicate notice ids | `uniqueNoticeId` over state notices. |

Evidence matrix: Exposed pass, Reachable pass, Executed pass, Effective pass, Observable pass, Settled pass, Repeatable pass.

Stage verdict: **fully functional**. The legacy 3-segment key is still written beside the year key (FL-4, Low, doc/identity drift) but the year key wins the lookup.
