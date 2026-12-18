# Stage 3 — Lease terms and renewal (`dads_place_240`)

**Claim audited**: `createLeaseAgreement`, `LEASE_NOTICE_DAY = 185`, `LEASE_INSTALLMENT_DAYS = [1,215]`, rent settlement, `renewLeasesOnNoticeDay`, missed-notice deadline with `request_rent_renegotiation` recovery (14-day expiry).

**Stage verdict**: **Fully functional** (technical), with the economic caveat from F-01.

## Evidence matrix

| Claim | Source symbol | Evidence class | Result |
|---|---|---|---|
| Notice/instalment constants | `engine/lease-engine.ts#LEASE_NOTICE_DAY` (re-exported from `lease-shared.ts`, value 185), `#LEASE_INSTALLMENT_DAYS = [1, 215]` | source-verified | Pass |
| Agreement builder | `lease-engine.ts#createLeaseAgreement` sets `noticeDay/renewalDay = LEASE_NOTICE_DAY`, `installmentDays = LEASE_INSTALLMENT_DAYS` | source-verified | Pass |
| Rent settlement live | `lease-engine.ts#leaseStructureSettlement`, `#settleDueCropShare`, `#flexLeaseRentCents`; `leases.ts#cropShareSettlementCents`; `finance/lending-night.ts` calls `settleDueCropShare` and `renewLeasesOnNoticeDay` | source-verified | Pass |
| Renewal on notice day | `lease-engine.ts#renewLeasesOnNoticeDay` reads `leaseNoticeRequiredDay()` and applies `missedNoticeRecurrenceDay`; Night caller confirmed | source-verified | Pass |
| Missed notice is a real loss + recovery | `lease-engine.ts#renewLeasesOnNoticeDay` applies `MISSED_NOTICE_RENT_UPLIFT_PCT` and names `request_rent_renegotiation`; `land-auctions.ts` registers `request_rent_renegotiation` (order 108/108.5); `renegotiateLeaseRent` decides; expiry = `RENT_RENEGOTIATION_EXPIRY_DAYS = 14` | source-verified | Pass |
| Renegotiation expiry live | `financial-lifecycle.ts` calls `expireRentRenegotiations`; `lease-engine.ts#expireRentRenegotiationsForState` also used at decision time | source-verified | Pass |
| Notice status observable | `leases.ts#leaseNoticeStatus` (via `get_lease_status`), `observe-alerts.ts` publishes `lease_notice`/`lease_renewal` deadlines with `give_lease_notice`/`get_lease_status` enabling tools | source-verified | Pass |
| Duplicate/second-lease guard | `lease-engine.ts#leaseIdentityConflict`, `#nextLeaseSequenceId`; `create_lease` calls both | source-verified | Pass |

## Full trace

- **Public tools / actions**: `create_lease` (leases, M/A/E, order 29? registered at line 380), `give_lease_notice`, `terminate_lease`, `get_lease_status`, `request_rent_renegotiation` and its decision entry (land-auctions, orders 108/108.5), `settle_crop_share` (leases domain). `create_lease` requires `parcelId` and rejects caller-supplied `annualRentCentsPerAcre` (echoed in `ignoredArgs`), defaulting to `catalogLeaseRentPerAcreCents` → `STORY_COUNTY_LAND.cashRentCentsPerAcre.overall` for a parcel like `dads_place_240` whose `annual_rent_cents_per_acre` is null.
- **Registration / availability**: all registered once, provider-visible, phase M/A/E except `get_lease_status` (`*`). `create_lease` requires owner binding authority (`hasLeaseBindingAuthority` → `UNAUTHORIZED_BINDING` with `assign_report`).
- **Handler → engine**: lease agreement persisted in `state.leases.agreements`; leased parcel + plantable field materialized; rent due on days 1/215 via `leaseRentNight` (`finance/obligations-night.ts`), with shortfalls booked through `postUncoveredObligation` carrying the instalment day.
- **Scheduler / Night**: `settleDueCropShare` and `renewLeasesOnNoticeDay` are called in `finance/lending-night.ts#settlementSweepsNight`; `expireRentRenegotiations` in `financial-lifecycle.ts`.
- **Persisted state / invariants**: lease identity and non-overlap guarded; notice entries are term-scoped and cleared on renewal/termination; `assertStateInvariants` covers scheduled items and lease-rent liability.
- **Observation / alerts**: day-185 notice and renewal deadlines published by `observe-alerts.ts#namedDeadlines` with enabling tools; pending flex/crop-share settlements exposed by `pendingLeaseSettlements` through `get_lease_status`.
- **Ledger / NAV**: contracted rent is a liability in `scoring.ts#outstandingObligationsCents`; crop-share settlement posts cash/receivables through the crop-share flow.
- **Evidence class**: source-verified throughout.

## Notes / resolved-since-prior

- The source-current note in the prompt is confirmed: `expireRentRenegotiations` is live via `financial-lifecycle.ts`; `leaseNoticeRequiredDay`/`missedNoticeRecurrenceDay` are live helpers called by `lease-engine.ts`. They are **not** dead or advisory-only.
- Prior finding LAND-B (buyout price from another parcel's minimum) applies only to `starting_lease === true` parcels; `dads_place_240` is not one, so it is out of scope and not re-reported.
- `leaseEarlyTerminationCents`/`leaseImprovementCompensationCents` are called only in `terminate_lease`'s `settlementAdvisory` block — advisory quotes, no posting, matching the docs.
