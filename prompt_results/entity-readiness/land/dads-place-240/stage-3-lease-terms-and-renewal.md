# Stage 3 — Lease terms and renewal

**Verdict: Partially functional (source-derived; runtime not re-probed).**
Lease creation, the day-185 notice/renewal sweep, the two-installment rent schedule, flex/crop-share settlement and the 14-day rent renegotiation path are all live and correct for a lease created early in the year. The defect is for leases created after day 185 (DP-03): they keep the same-year day-185 notice deadline, so `get_lease_status` reports `noticeMissed: true` immediately.

## Evidence matrix

| Gate | Evidence | Class |
|---|---|---|
| `createLeaseAgreement`, `LEASE_TERM_LENGTH_DAYS = 365`, start/end 1/365 | `engine/lease-engine.ts:236,365,368,371` | source-verified |
| `LEASE_NOTICE_DAY = 185`; `leaseNoticeRequiredDay`/`missedNoticeRecurrenceDay` live | `engine/lease-shared.ts:12,21,26` | source-verified |
| `LEASE_INSTALLMENT_DAYS = [1, 215]`; `splitLeaseRent`; `leaseRentDueToday` | `lease-engine.ts:41,325,440` | source-verified |
| `leaseRentNight` posts rent once per lease/day with an uncovered-shortfall fallback | `engine/finance/obligations-night.ts:395-470` | source-verified |
| `renewLeasesOnNoticeDay` live in Night | `engine/finance/lending-night.ts:178` → `lease-engine.ts:1615` | source-verified |
| Missed notice → +5% `MISSED_NOTICE_RENT_UPLIFT_PCT` with a `LEASE_RENEWAL` notice naming `request_rent_renegotiation` | `lease-engine.ts:1650-1730` | source-verified |
| `flexLeaseRentCents` and `leaseStructureSettlement` settle flex/crop-share structures | `lease-engine.ts:576,643` | source-verified |
| `cropShareSettlement` / `settleDueCropShare` (lot reservation, shortfall reported) | `lease-engine.ts:531,1192`; `lending-night.ts:177` | source-verified |
| `request_rent_renegotiation` stores `pending` with 14-day deadline (RENT_RENEGOTIATION_EXPIRY_DAYS = 14); expiry sweep live | `land-auctions.ts:820`; `lease-engine.ts:1107,1842`; `financial-lifecycle.ts:354`; `obligations-night.ts:401` | source-verified |
| `decide_rent_renegotiation` accepts/refuses from engine-priced rent; expires past deadline | `land-auctions.ts:926`; `lease-engine.ts:1934` | source-verified |
| Lease created after day 185 keeps same-year notice day with no `noticeYearIndex` | `lease-engine.ts:280-292`; `leases.ts:222-263`; `observe-alerts.ts:984` | source-verified (DP-03) |

## Trace

| Element | Evidence |
|---|---|
| Public tools | `create_lease` (leases, M/A/E, order 28), `get_lease_status` (`*`, 29.5), `give_lease_notice` (M/A/E), `terminate_lease` (M/A/E), `settle_crop_share` (M/A/E), `request_rent_renegotiation` (M/A/E, 108), `decide_rent_renegotiation` (M/A/E, 108.5) |
| Handler | `leases.ts#create_lease`, `#give_lease_notice`, `#terminate_lease`, `#settle_crop_share`; `land-auctions.ts#request_rent_renegotiation`/`#decide_rent_renegotiation` |
| Engine mutation | `createLeaseAgreement` persists `state.leases.agreements[]` + a leased `state.land.parcels[]` row and a new `state.fields[]` |
| Night caller | `lending-night.ts` (`settleDueCropShare`, `renewLeasesOnNoticeDay`), `obligations-night.ts#leaseRentNight` (installments, late-standing -4, uncovered payable), `financial-lifecycle.ts` (renegotiation expiry) |
| Persisted state | `agreements` (`leaseId`, `acres`, `annualRentCents`, `installments [x,x]`, `noticeDay 185`, `renewalDay`, `terminated`, `structure`, `parcelId`), `landAuctions.renegotiations`, `programsState.applications` (`lease_notice:...`) |
| Observation | `get_lease_status` publishes `noticeRequiredDay`, `noticeRecurrenceDay`, `noticeMissed`, `upcomingRent`, pending settlements; `namedDeadlines` publishes the lease notice and renewal deadlines |
| Ledger/NAV | `rent` debit/`cash` credit at days 1/215; `contractedLeaseRentCents` adds remaining fixed rent to NAV obligations |
| Invariants | `leaseIdentityConflict` blocks duplicate ids and a second active lease on one parcel |

## Findings

- **DP-03 (Medium)** — a lease created after day 185 (including the day-250 auction rent path) immediately reports `noticeMissed: true` and publishes an overdue day-185 deadline, while the first real renewal is next year's day 185. Set `noticeYearIndex`/`renewalYearIndex` at creation or roll passed notice days forward.

