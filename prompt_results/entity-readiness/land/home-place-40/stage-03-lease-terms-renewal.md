# Stage 3 - Lease terms and renewal

**Stage question:** Do the notice day, installments, rent split, crop-share, renegotiation and renewal paths run at the right day and fail non-destructively?

## Gate verdicts

| Gate | Verdict | Evidence class |
|------|---------|----------------|
| Exposed | Pass | source-verified |
| Reachable | Pass | source-verified |
| Executed | Pass | source-verified |
| Effective | Pass | source-verified |
| Observable & recoverable | Pass | source-verified |
| Settled & durable | Pass | source-verified |
| Repeatable & economical | Partial | source-verified |

## Evidence matrix

| Claim | Exact file/symbol | Evidence class | Verdict |
|-------|-------------------|----------------|---------|
| Notice day 185 | `src/farmbench/engine/lease-engine.ts#LEASE_NOTICE_DAY` (exported) | source-verified | confirmed |
| Installments [1, 215] | `#LEASE_INSTALLMENT_DAYS` | source-verified | confirmed |
| Agreement creation stamps notice/renewal day | `#createLeaseAgreement` (lines 262-269) | source-verified | confirmed |
| Rent split into two payments | `#splitLeaseRent` | source-verified | confirmed |
| Rent due today | `#leaseRentDueToday`, `#payableLeaseInstallmentCents` | source-verified | confirmed |
| Renewal on notice day | `#renewLeasesOnNoticeDay` (line 1583) | source-verified | confirmed |
| Auto-renewal unless notice filed | `#leaseRenewsAutomatically` (line 687) | source-verified | confirmed |
| Missed notice is a real deadline loss | `MISSED_NOTICE_RENT_UPLIFT_PCT` (5), `leases.ts#missedNoticeRecurrenceDay` | source-verified | confirmed |
| Notice helper live | `src/farmbench/engine/leases.ts#leaseNoticeRequiredDay` called by lease-engine | source-verified | confirmed |
| Renegotiation request/expiry | `#RENT_RENEGOTIATION_EXPIRY_DAYS` (14), `#expireRentRenegotiations` (live via `financial-lifecycle.ts` per prompt note), `#renegotiateLeaseRent` | source-verified | confirmed |
| Crop share settlement helper has an advisory caller | `src/farmbench/tools/registry/leases.ts` (~1861) uses `leases.ts#cropShareSettlementCents` | source-verified | confirmed (HP-03) |
| Early termination / improvement quotes are exposed in the terminate tool | `registry/leases.ts` (~2103, ~2117) | source-verified | confirmed (HP-03) |

## Trace

Opening lease with notice/renewal day 185 and two installments → Night rent settlement on days 1 and 215 → `give_lease_notice` before day 185 avoids uplift → otherwise renewal applies the 5% missed-notice uplift → renegotiation requests expire after 14 days unless decided.

## Gaps

- HP-03: the prompt's "no live caller" list is stale for the advisory quotes; they are live in tool output, not in cash settlement.
