# Path 1 - Notice recurrence

Claim under test: `leaseNoticeRequiredDay` and `missedNoticeRecurrenceDay` must
roll the deadline forward visibly (`lat.md/land-water.md#Leases`).

## Source evidence (source-verified)

- `LEASE_NOTICE_DAY` = 185 (`src/farmbench/engine/lease-shared.ts:12`);
  `leaseNoticeRequiredDay()` returns it, and
  `missedNoticeRecurrenceDay(termEndDay)` returns 185 for a term ending within
  the year, else `termEndDay + 185` (validated non-negative safe integer).
- `renewLeasesOnNoticeDay` (`src/farmbench/engine/lease-engine.ts`) runs on day
  185, reads the year-stamped `lease_notice:<id>:<day>:<year>` entry, treats a
  notice from another year as stale (so it neither terminates nor excuses the
  current term), auto-renews a missed notice with
  `MISSED_NOTICE_RENT_UPLIFT_PCT` = 5 (`lease-engine.ts:361`), and clears the
  consumed notice entries.
- `terminate_lease` also clears notices; a shortfall on one installment no
  longer suppresses the other (`uncovered_obligation:lease_rent:<id>:<day>:<year>`).
- The deadline reaches the agent: lease notice is one of the eight
  `COMPLIANCE_FILING_REQUIREMENTS` (due day 185) and appears in the observation's
  60-day named deadlines (`lat.md/observe` in `information-programs`/`compliance`).

## Observed state changes

On renewal: agreement term/rent fields, a cleared notice entry, possibly a
landlord standing adjustment, and a `lease_renewed`-style record. On
termination: `terminated: true` and the parcel released.

## Rejection codes

Notice filing errors (`VALIDATION_ERROR`), `UNKNOWN_LEASE`, expired
renegotiation refusal.

## Score effect

Rent posts to `rent`/cash each year; a missed notice raises rent 5%.

## Verdict

PASS (source-verified). A passed deadline is visible and priced, not silent.
