# Stage 3 - Lease terms and renewal

**Stage question:** Are notice day, installments, rent split, crop-share, structure settlement and renewal live and non-destructive?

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
| Rent due/payable | `#leaseRentDueToday`, `#payableLeaseInstallmentCents` | source-verified | confirmed |
| Split | `#splitLeaseRent` | source-verified | confirmed |
| Flex | `#flexLeaseRentCents` | source-verified | confirmed |
| Crop share | `#cropShareSettlement`, `#settleDueCropShare`; tool `settle_crop_share` | source-verified | confirmed |
| Structure settlement | `#leaseStructureSettlement` | source-verified | confirmed |
| Renewal | `#renewLeasesOnNoticeDay` | source-verified | confirmed |
| Missed notice uplift | `MISSED_NOTICE_RENT_UPLIFT_PCT` (5) | source-verified | confirmed |
| Renegotiation expiry | `#RENT_RENEGOTIATION_EXPIRY_DAYS` (14), `#expireRentRenegotiations` | source-verified | confirmed |

## Trace

Rent-auction win → agreement → installments → notice/renewal → renegotiation or crop share.
