# Stage 3 — Lease terms and renewal

**Stage verdict: Partially functional.** Lease creation, two-installment timing, notice/renewal, missed-notice rollover, renegotiation and the 14-day expiry are all live and non-destructive on failure. The `irrigated_120` lease is only reachable at day 250 (F4), and NAV excludes its rent (F2).

## Persona / evidence

Seed `1`, ruleset `realism_v1`, opening `standard`, horizon 365 days. Source-verified; no runtime probe.

## Complete trace

- **Public tools:** `bid_on_land_auction` (leases, M/A/E, order 107) creates rent/renewal leases from `auction_irrigated_rent`; `get_lease_status` (1894), `give_lease_notice` (1961), `request_rent_renegotiation` (`land-auctions.ts:675`) and `decide_rent_renegotiation` (`land-auctions.ts:781`).
- **Registration / availability:** single entries; land-auction rent entries require lease-binding authority (`hasLeaseBindingAuthority`); `get_lease_status`/`get_land_auctions` are phase `*`.
- **Engine timing:** `lease-engine.ts#LEASE_INSTALLMENT_DAYS = [1,215]` (41); `createLeaseAgreement` stamps `noticeDay/renewalDay = LEASE_NOTICE_DAY = 185` (`lease-shared.ts:12`, re-exported at `lease-engine.ts:38`); `splitLeaseRent` (306) splits annual rent; `leaseRentDueToday` (421) and `leaseStructureSettlement` (557)/`flexLeaseRentCents` (624) price flex/crop-share branches.
- **Scheduler / Night:** `finance/obligations-night.ts#leaseRentNight` (393) posts on days 1 and 215 with stable once keys (`settlement:lease-rent:<id>:<year>:<day>`), docks landlord standing 4 points on a shortfall, and books uncovered amounts through `postUncoveredObligation`. `lending-night.ts#settlementSweepsNight` (130–131) calls `settleDueCropShare` (crop-share reservations released) and `renewLeasesOnNoticeDay` (1583). `financial-lifecycle.ts:344` calls `expireRentRenegotiations`; `obligations-night.ts:401` calls `expireRentRenegotiationsForState` before any rent is touched.
- **Renewal / missed notice:** `renewLeasesOnNoticeDay` uses `leaseNoticeRequiredDay()` and `missedNoticeRecurrenceDay()` (live helpers, `lease-shared.ts:21–30`), clears term-scoped `lease_notice:` markers on renewal; `missedNoticeRecurrenceDay` applies a published uplift and points to `request_rent_renegotiation` as the recovery path (`lease-engine.ts:1697`).
- **Renegotiation:** `request_rent_renegotiation` records a `pending` request with `rentRenegotiationDeadline` = `RENT_RENEGOTIATION_EXPIRY_DAYS = 14` (1075–1087); `decide_rent_renegotiation` refuses an expired request; Night sweeps transition pending → expired. Not dead/advisory-only (prompt source-current note verified).
- **Persisted state / invariants:** `state.land.parcels[].tenure/annualRentCents`; `state.leases.agreements[]`; `assertLand` forbids a leased mortgage.
- **Observation / alerts:** `observe-alerts.ts:783–800` pushes `lease_notice` (due `lease.noticeDay`, enabling tool `give_lease_notice`) and `lease_renewal` deadlines; `get_lease_status#leaseNoticeStatus` publishes notice-day status and missed flag; `observe-views.ts#NEAR_TERM_DEADLINE_DAYS = 3` surfaces near-term deadlines.
- **Ledger / NAV:** `contractedLeaseRentCents` (scoring.ts:1523) feeds the obligations bucket; F2 shows it drops rent for leases created after days 1/215.

## Evidence matrix

| Claim | Source | Class |
|---|---|---|
| Installments [1,215]; notice day 185 | `lease-engine.ts:41`, `lease-shared.ts:12` | source-verified |
| Notice/renewal/renegotiation live, 14-day expiry | `lease-engine.ts#renewLeasesOnNoticeDay/#expireRentRenegotiations/#RENT_RENEGOTIATION_EXPIRY_DAYS`; `obligations-night.ts:401`; `financial-lifecycle.ts:344` | source-verified |
| Crop-share reservation released at settlement | `lending-night.ts:130`; `lease-engine.ts#settleDueCropShare` | source-verified |
| Notice deadlines observable with enabling tool | `observe-alerts.ts:783–800` | source-verified |
| Rent liability zero for day-250-created lease | `scoring.ts:1533–1544`; `auctions.json:53–63` | source-verified (F2/F4) |

**Findings:** F2 (High), F4 (Medium).
