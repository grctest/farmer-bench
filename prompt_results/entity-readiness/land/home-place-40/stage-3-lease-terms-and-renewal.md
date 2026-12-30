# Stage 3 — Lease terms and renewal

**Verdict: Partially functional (source-derived; runtime not re-probed).**
Lease creation, schedule, rent posting, crop-share settlement, notice/renegotiation and expiry are all implemented and wired into Night. Two defects affect the starting home-place lease itself: its opening agreement omits `parcelId`, so day-185 renewal and the missed-notice uplift are skipped; and terminating the lease leaves the parcel held, which blocks re-leasing through the public auction.

## Evidence matrix

| Gate | Evidence | Class |
|---|---|---|
| `LEASE_NOTICE_DAY = 185`, `LEASE_INSTALLMENT_DAYS = [1,215]` | `src/farmbench/engine/lease-shared.ts:10-13`; `lease-engine.ts:41` | source-verified |
| `createLeaseAgreement` validates acres/rent, splits installments | `lease-engine.ts:236-317` | source-verified |
| `splitLeaseRent`, `leaseRentDueToday`, `payableLeaseInstallmentCents` | `lease-engine.ts:325-458` | source-verified |
| `flexLeaseRentCents`, `leaseStructureSettlement`, `cropShareSettlement`, `settleDueCropShare` | `lease-engine.ts:531-643,1192-1445` | source-verified |
| Night rent posting on days 1 and 215, once-keyed, standing hit on shortfall | `finance/obligations-night.ts:393-500`; `finance-system.ts:166` | source-verified |
| Day-185 renewal hook | `finance/lending-night.ts:177-178` calls `settleDueCropShare` then `renewLeasesOnNoticeDay` | source-verified |
| `renewLeasesOnNoticeDay` uses `leaseRenewalTerms` and 5% missed-notice uplift | `lease-engine.ts:1615-1744` | source-verified |
| Starting lease `parcelId` | `scenario.ts:543-552` calls `createLeaseAgreement` without `parcelId`; `renewLeasesOnNoticeDay` skips `parcelId === undefined && timely === null` (`lease-engine.ts:1652-1655`) | source-verified |
| Missed-notice recurrence helper used | `lease-engine.ts:1668-1720`; `lease-shared.ts:17-27` | source-verified |
| Renegotiation request pending + 14-day deadline | `land-auctions.ts:820-923`; `lease-engine.ts:1107-1121` | source-verified |
| Renegotiation expiry live on Night + decision guard | `obligations-night.ts:401`; `financial-lifecycle.ts:354`; `lease-engine.ts:1893-1910,1934-1995` | source-verified |
| `get_lease_status` publishes notice day/missed flag | `leases.ts:2229-2290` | source-verified |
| Terminate / notice handlers | `leases.ts:2296-2454`; both set `terminated: true`; neither removes `state.land.parcels` | source-verified |
| Re-acquire guards read `state.land.parcels` | `leases.ts:579`, `land-auctions.ts:373-380` (`ALREADY_HELD`) | source-verified |

## Trace

| Element | Evidence |
|---|---|
| Public tools | `get_lease_status` (`*`), `give_lease_notice`, `terminate_lease`, `request_rent_renegotiation`, `decide_rent_renegotiation` (M/A/E), `bid_on_land_auction`, `create_lease` |
| Opening record | `LeaseAgreement { leaseId:'home_place_40', acres:40, annualRentCents:108000, installments:[54000,54000], noticeDay:185, renewalDay:185, terminated:false }` |
| Scheduler/Night | `leaseRentNight` (obligations) → `settlementSweepsNight` → `renewLeasesOnNoticeDay` (day 185) → `expireRentRenegotiationsForState` (every Night, plus financial lifecycle) |
| Persisted state | `state.leases.agreements`, `state.programsState.applications` (`lease_notice:*`), `state.landAuctions.renegotiations`, `state.land.parcels`, notices |
| Invariants | `assertLeaseRentObligations` requires two positive installments summing to annual rent (`invariants.ts:1625-1655`); active lease ids and leased parcels unique (`invariants.ts:1475-1493`) |
| Observation | `get_lease_status` returns `noticeRequiredDay`, `noticeRecurrenceDay`, `noticeMissed`, `upcomingRent`, `settlements`; no lease-notice alert in `buildObservation` (see stage 10) |
| Ledger/NAV | rent posts `rent`/`cash`; `contractedLeaseRentCents` is a `leaseRent` liability; terminated lease stops future rent |

## Findings

- **HP-02 (High): starting lease misses the day-185 notice/renewal mechanic entirely.** The opening agreement has no `parcelId` (`scenario.ts:543`). `renewLeasesOnNoticeDay` skips every agreement with `parcelId === undefined` and no notice (`lease-engine.ts:1652-1655`). No `LEASE_RENEWAL` notice, no `noticeYearIndex` rollover and no +5% missed-notice rent uplift occurs for `home_place_40`; rent silently continues at the opening amount while `get_lease_status` reports `noticeMissed: true`. Fix: pass `parcelId: lease.id` when building the starting agreement, or treat `leaseId === parcelId` as a parcel lease in the renewal gate. Regression: advance to day 185 with no notice and assert the starting lease receives the missed-notice uplift and a `LEASE_RENEWAL` notice; a timely notice terminates it.
- **HP-03 (High): terminating the lease does not release the parcel, blocking re-acquisition.** `terminate_lease` / timely `give_lease_notice` set the agreement `terminated: true` but leave `state.land.parcels` (and the field) in place. `create_lease` and `bid_on_land_auction` both reject `ALREADY_HELD` when any `state.land.parcels` row exists. The advertised `auction_home_place_rent` (day 250–265) therefore cannot be won for `home_place_40` after the agent lets the lease go; only the buyout remains. Fix: release the parcel and field when a parcel lease terminates/expires (or make held checks depend on an active lease and allow replacement). Regression: terminate the starting lease, advance to day 250 and win `auction_home_place_rent`; before the fix it must fail `ALREADY_HELD`.
