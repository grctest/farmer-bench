# Stage 3 - Lease terms and renewal

**Stage question:** Are lease creation, rent installments, notice day, renewal, missed-notice rollover and renegotiation live and non-destructive for `dads_place_240`?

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
| `create_lease` leases any unheld catalog parcel, dads included; rent defaults to the catalog-derived rate | `src/farmbench/tools/registry/leases.ts#leasesToolEntries` (`create_lease`, 394-546; rent 445-448) | source-verified | confirmed |
| Default dads rent = clamp(790,000 × 0.032 × 1.01 × cycle) = 25,529¢/ac (band 24,500..33,000), annual 6,126,960¢ | `#catalogLeaseRentPerAcreCents` (165-199); `src/farmbench/engine/lease-engine.ts#LEASE_AUCTION_PRICING` (732-743), `#leaseAuctionReserveCentsPerAcre` (791-813), `#LEASE_RENT_PER_ACRE_BAND_CENTS` (97-100) | source-verified | confirmed |
| Rent splits into two installments on days [1, 215] | `#LEASE_INSTALLMENT_DAYS` (41), `#splitLeaseRent` (306-320), `#leaseRentDueToday` (421-434) | source-verified | confirmed |
| Rent is posted by the Night obligations pass, once per lease/day, with shortfall and standing consequences | `src/farmbench/engine/finance/obligations-night.ts#leaseRentNight` (356-430+); `#payableLeaseInstallmentCents` (441-451) | source-verified | confirmed |
| Notice deadline is day 185; a missed notice renews with a 5% uplift and a named recovery path | `src/farmbench/engine/lease-shared.ts#LEASE_NOTICE_DAY` (13), `#leaseNoticeRequiredDay`, `#missedNoticeRecurrenceDay`; `#MISSED_NOTICE_RENT_UPLIFT_PCT` (361); `#renewLeasesOnNoticeDay` (1583-1715); caller `src/farmbench/engine/finance/lending-night.ts` (134) | source-verified | confirmed |
| Renewal consumes the term's notice entries so a stale notice cannot end a later term | `#renewLeasesOnNoticeDay` (1598-1648) | source-verified | confirmed |
| Renegotiation requests persist as `pending` with a 14-day deadline; expiry is swept at Night; expired requests are refused | `src/farmbench/tools/registry/land-auctions.ts#landAuctionsToolEntries` (`request_rent_renegotiation`, 683-784; `decide_rent_renegotiation`, 786-867); `src/farmbench/engine/lease-engine.ts#RENT_RENEGOTIATION_EXPIRY_DAYS` (1075), `#rentRenegotiationDeadline` (1078), `#expireRentRenegotiationsForState` (1863), `#decideRentRenegotiationForState` (1904); caller `obligations-night.ts` (361) | source-verified | confirmed |
| Flex and crop-share settlement paths exist and are scheduled through the Night | `#flexLeaseRentCents` (624), `#cropShareSettlement` (512), `#settleDueCropShare` (1160), `#pendingLeaseSettlements` (1445); caller `lending-night.ts` (133) | source-verified | confirmed |
| Duplicate lease ids and second active leases on one parcel are rejected; ids derive from the highest suffix | `#leaseIdentityConflict` (186-218), `#nextLeaseSequenceId` (219-235) | source-verified | confirmed |
| Termination notice and immediate termination are exposed and non-destructive on failure | `src/farmbench/tools/registry/leases.ts#leasesToolEntries` (`give_lease_notice`, 1979-2042; `terminate_lease`, 2046-2115) | source-verified | confirmed |
| No rent lot exists for dads; the sale lot is its only auction listing | `src/farmbench/catalog/data/land-auctions/auctions.json` (no `dads_place_240` rent/renewal row) | committed-artifact | confirmed |

## Trace

`create_lease{parcelId:'dads_place_240'}` with binding authority → `catalogLeaseRentPerAcreCents` (no stated rent, purchase price present) → `leaseAuctionReserveCentsPerAcre(790000,'B+',cycle)` = 25,529 → clamp into 24,500..33,000 → `createLeaseAgreement` (notice 185, installments [3,063,480, 3,063,480]) → leased parcel + field F-00x. Day 1 Night posts the first installment; day 185 `renewLeasesOnNoticeDay` either renews (with 5% uplift if no timely notice) or terminates on a timely notice; a pending renegotiation expires after 14 days unless `decide_rent_renegotiation` accepts/refuses it.

## Gaps

- Dads rent (25,529¢/ac) is 9.4x the opening home lease's contracted 2,700¢/ac effective rent; the first installment alone is 30.6% of opening cash. Reachable but a real economic burden, recorded in stage 12.
- No rent auction lot for dads, so the auction-specific reserve path (stage 9) applies only to the sale lot.
