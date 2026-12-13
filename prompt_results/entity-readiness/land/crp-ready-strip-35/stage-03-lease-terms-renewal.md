# Stage 3 - Lease terms and renewal

**Stage question:** Are notice day, installments, rent split, crop-share, structure settlement and renewal live and non-destructive if the strip is leased?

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
| Crop share | `#cropShareSettlement`, `#settleDueCropShare` | source-verified | confirmed |
| Structure settlement | `#leaseStructureSettlement` | source-verified | confirmed |
| Renewal | `#renewLeasesOnNoticeDay` | source-verified | confirmed |
| Missed notice uplift | `MISSED_NOTICE_RENT_UPLIFT_PCT` | source-verified | confirmed |
| Renegotiation expiry | `#RENT_RENEGOTIATION_EXPIRY_DAYS`, `#expireRentRenegotiations` | source-verified | confirmed |
| CRP cover restriction on a leased parcel | `enroll_crp` sets `conservationRestriction: { code: 'CRP_COVER', noticeDay: 185, clawbackCents: 25,000 }` | source-verified | confirmed |

## Trace

Lease (if any) → installments → notice/renewal → renegotiation; a leased CRP parcel carries the conservation restriction and clawback.
