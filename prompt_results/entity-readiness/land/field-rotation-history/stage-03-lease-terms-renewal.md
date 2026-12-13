# Stage 3 - Lease terms and renewal

**Stage question:** Are lease creation, installments, notice day, flex/crop-share settlement, renewal and the 14-day renegotiation live and non-destructive for the parcel behind the zoned field?

## Gate verdicts

| Gate | Verdict | Evidence class |
|------|---------|----------------|
| Exposed | Pass | source-verified |
| Reachable | Pass | source-verified |
| Executed | Pass | source-verified |
| Effective | Pass | source-verified |
| Observable & recoverable | Pass | source-verified |
| Settled & durable | Pass | source-verified |
| Repeatable & economical | Not verifiable | - |

## Evidence matrix

| Claim | Exact file/symbol | Evidence class | Verdict |
|-------|-------------------|----------------|---------|
| Agreement creation sets notice day and two installments | `src/farmbench/engine/lease-engine.ts#createLeaseAgreement` (236-298), `#LEASE_INSTALLMENT_DAYS` (41) = [1, 215] | source-verified | confirmed |
| Installment due/paid helpers and Night posting | `#leaseRentDueToday` (421-434), `#payableLeaseInstallmentCents` (441-451); caller `src/farmbench/engine/finance/obligations-night.ts#leaseRentNight` (356+) | source-verified | confirmed |
| Flex rent and crop-share settlement | `#flexLeaseRentCents` (624), `#cropShareSettlement` (512), `#settleDueCropShare` (1160); caller `src/farmbench/engine/finance/lending-night.ts` (133) | source-verified | confirmed |
| Notice day is 185 and a missed notice renews with a 5% uplift | `src/farmbench/engine/lease-shared.ts#LEASE_NOTICE_DAY` (13), `#missedNoticeRecurrenceDay`; `#MISSED_NOTICE_RENT_UPLIFT_PCT` (361); `#renewLeasesOnNoticeDay` (1583-1715) | source-verified | confirmed |
| Renegotiation stays `pending` with a 14-day deadline; expiry is swept at Night; expired requests are refused | `src/farmbench/tools/registry/land-auctions.ts` (683-867); `#RENT_RENEGOTIATION_EXPIRY_DAYS` (1075), `#expireRentRenegotiationsForState` (1863), `#decideRentRenegotiationForState` (1904); `obligations-night.ts` (361) | source-verified | confirmed |
| Duplicate lease ids and a second active lease on the parcel are refused | `#leaseIdentityConflict` (186-218), `#nextLeaseSequenceId` (219-235) | source-verified | confirmed |
| Termination paths exist and clear the term's notices | `src/farmbench/tools/registry/leases.ts` (`give_lease_notice` 1979, `terminate_lease` 2046) | source-verified | confirmed |

## Trace

`create_lease` → agreement (notice 185, installments) → Day 1/215 Night posts rent → Day 185 renewal or termination → optional `request_rent_renegotiation` → `decide_rent_renegotiation` before the 14-day deadline, else Night expiry.

## Gaps

- None source-verified.
