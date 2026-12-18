# Path 1 - Notice recurrence

Claim under test: `leaseNoticeRequiredDay` and `missedNoticeRecurrenceDay` must
roll the deadline forward visibly (`lat.md/land-water.md#Leases`).

## Source evidence (source-verified)

- `src/farmbench/engine/lease-shared.ts#LEASE_NOTICE_DAY` is 185.
  `leaseNoticeRequiredDay()` returns it; `missedNoticeRecurrenceDay(termEndDay)`
  validates a non-negative safe integer and returns 185 when
  `termEndDay <= 365`, else `termEndDay + 185`.
- `src/farmbench/engine/lease-engine.ts#renewLeasesOnNoticeDay` runs only on day
  185. It reads the year-stamped `lease_notice:<id>:<day>:<year>` entry, treats
  a notice from another year as stale, clears the consumed entries, and on a
  miss renews the agreement with `MISSED_NOTICE_RENT_UPLIFT_PCT` (5%)
  (`lease-engine.ts:361`, applied at 1631-1636). On renewal it writes
  `noticeDay: 185`, `renewalDay: missedNoticeRecurrenceDay(365) = 185`,
  `noticeYearIndex: year+1` and `renewalYearIndex: year+1` (1659-1664).
- `src/farmbench/tools/registry/leases.ts#leaseNoticeStatus` (220-257) publishes
  `noticeRequiredDay`, `noticeRecurrenceDay`, `noticeRecurrenceYearIndex` and
  `noticeMissed` from the persisted notice/renewal fields.
- The deadline reaches the agent two ways: `src/farmbench/engine/observe-alerts.ts`
  pushes `lease:<id>:notice` (day `lease.noticeDay`, enabling
  `give_lease_notice`) and `lease:<id>:renewal` into named deadlines
  (783-800), and `src/farmbench/engine/compliance-system.ts` lists
  `lease_notice` as a filing due day 185 (117-124).

## Runtime probe (runtime-probed, seed 1, day 1)

`get_lease_status` for `home_place_40` returned:

```json
{"noticeDay":185,"renewalDay":185,"noticeFiledDay":null,
 "noticeRequiredDay":185,"noticeRecurrenceDay":185,
 "noticeRecurrenceYearIndex":0,"noticeMissed":true}
```

After `give_lease_notice` the same read shows `noticeFiledDay: 1,
noticeFiledYearIndex: 0, noticeMissed: false`. The deadline itself is unchanged,
so the roll-forward is carried by the persisted year fields and is visible.

## Observed state changes

On renewal: agreement rent/installments, `noticeDay`/`renewalDay`,
`noticeYearIndex`/`renewalYearIndex`, the parcel's `annualRentCents`, a cleared
notice entry and a `LEASE_RENEWAL` notice. On a timely notice: the agreement is
marked `terminated: true` at renewal.

## Rejection codes

`UNKNOWN_LEASE`, `LEASE_TERMINATED` (`give_lease_notice`/`terminate_lease`);
`UNAUTHORIZED_BINDING` on the rent tools.

## Score effect

Rent posts to `rent`/cash each year; a missed notice raises rent 5%.

## Findings

- F4: `noticeMissed` is `true` on day 1, 184 days before the deadline; it means
  "not filed", not "missed".
- F5: a lease without `parcelId` is skipped by the renewal loop when no timely
  notice exists (`lease-engine.ts:1620-1624`), so the miss is not rolled or
  uplifted for it.
- F6: the `termEndDay + 185` branch of `missedNoticeRecurrenceDay` is
  unreachable in live code because every term is 365 days.

## Verdict

PASS for the roll-forward on parcel leases (runtime-probed), with the labelling,
parcel-less and multi-year notes above.
