# Stage 3 - Lease terms and renewal

**Stage question:** Are the lease notice day, installments, rent split, crop-share, structure settlement and renewal live and non-destructive for this parcel when leased?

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
| Notice day 185 | `src/farmbench/engine/lease-engine.ts#LEASE_NOTICE_DAY` | source-verified | confirmed |
| Installments [1, 215] | `#LEASE_INSTALLMENT_DAYS` | source-verified | confirmed |
| Rent due today / payable installment | `#leaseRentDueToday`, `#payableLeaseInstallmentCents` | source-verified | confirmed |
| Rent split | `#splitLeaseRent` | source-verified | confirmed |
| Flex rent | `#flexLeaseRentCents` | source-verified | confirmed |
| Crop-share settlement | `#cropShareSettlement`, `#settleDueCropShare`; tool `settle_crop_share` (`registry/leases.ts` ~1604) | source-verified | confirmed |
| Structure settlement | `#leaseStructureSettlement` | source-verified | confirmed |
| Renewal on notice day | `#renewLeasesOnNoticeDay` (~1583) | source-verified | confirmed |
| Missed notice uplift | `MISSED_NOTICE_RENT_UPLIFT_PCT` (5); `leases.ts#missedNoticeRecurrenceDay` | source-verified | confirmed |
| Renegotiation 14-day expiry | `#RENT_RENEGOTIATION_EXPIRY_DAYS`, `#expireRentRenegotiations` | source-verified | confirmed |
| Auction lease creation | `#createLeaseAgreement` (parcelId, source 'auction') via `land-auctions.ts` | source-verified | confirmed |

## Trace

Rent-auction win → lease agreement with notice/renewal day 185 → rent on days 1 and 215 → notice or auto-renewal → optional renegotiation with a 14-day deadline → crop-share settlement if the structure is crop-share.
