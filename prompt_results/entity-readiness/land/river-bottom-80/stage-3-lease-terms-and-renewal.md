# Stage 3 — Lease terms and renewal

## Scope

Verify `createLeaseAgreement`, `LEASE_NOTICE_DAY = 185`, `LEASE_INSTALLMENT_DAYS = [1,215]`, `leaseRentDueToday`, `splitLeaseRent`, `flexLeaseRentCents`, `cropShareSettlement`/`settleDueCropShare`, `leaseStructureSettlement` and `renewLeasesOnNoticeDay`; confirm missed-notice is a real deadline with a renegotiation path.

## Evidence matrix

| Gate | Evidence | Source symbol | Class |
|---|---|---|---|
| Agreement builder | Validates id/identity conflict, splits rent into two equal installments, sets `noticeDay`/`renewalDay` | `engine/lease-engine.ts#createLeaseAgreement` (line 236) | source-verified |
| Notice day | `LEASE_NOTICE_DAY = 185` re-exported; `leaseNoticeRequiredDay()` and `missedNoticeRecurrenceDay()` are live helpers consumed by renewal | `engine/lease-shared.ts`, `engine/lease-engine.ts` (lines 12, 1619, 1662, 1693) | source-verified |
| Installments | `LEASE_INSTALLMENT_DAYS = [1, 215]`; `splitLeaseRent` delegates to `leaseInstallments`; `leaseRentDueToday` identifies the due day | `lease-engine.ts` lines 41, 325, 440 | source-verified |
| Night rent posting | `leaseRentNight` posts the installment on day 1/215 with a once key; uncovered shortfall records an obligation & docks landlord standing | `engine/finance/obligations-night.ts#leaseRentNight` | source-verified |
| Flex / crop-share | `flexLeaseRentCents` and `leaseStructureSettlement` price flex and 50/50 crop-share settlements; `settleDueCropShare` releases reservations and reports shortfall | `lease-engine.ts` lines 576, 643, 1192; `leases.ts#cropShareSettlementCents` | source-verified |
| Notice-day renewal | `renewLeasesOnNoticeDay` runs at day 185: timely notice terminates; missed notice auto-renews with `MISSED_NOTICE_RENT_UPLIFT_PCT` and emits `LEASE_RENEWAL` notice pointing at `request_rent_renegotiation` | `lease-engine.ts#renewLeasesOnNoticeDay`; called from `engine/finance/lending-night.ts` line 178 | source-verified |
| Renegotiation | `request_rent_renegotiation` (phase `M/A/E`) records `pending` with a 14-day deadline; `decide_rent_renegotiation` accepts/refuses; `expireRentRenegotiationsForState` closes expired requests on Night | `tools/registry/land-auctions.ts` (orders 108/108.5); `lease-engine.ts#renegotiateLeaseRent`, `#expireRentRenegotiationsForState`; `obligations-night.ts` line 401 | source-verified |
| Stake/authority | `request_rent_renegotiation` requires owner binding authority (`UNAUTHORIZED_BINDING` otherwise) | `land-auctions.ts` line 830 | source-verified |
| Auction rent lease | `bid_on_land_auction` creates a fixed lease via `createLeaseAgreement` and posts the first installment once (window day 250–265 is after both installment days) | `land-auctions.ts` lines 570–640 | source-verified |
| Observation | Lease notice and renewal are dated deadlines/disclosures in the notice wall; `get_lease_status` exposes notice/renewal days and next due | `engine/observe-alerts.ts` lines 983–1000; `leases.ts#get_lease_status` | source-verified |

## Trace

- **Public tools**: `create_lease`, `get_lease_status`, `give_lease_notice`, `terminate_lease`, `request_rent_renegotiation`, `decide_rent_renegotiation`, `settle_crop_share`, `lease_pasture` (all domain `leases`, phase `*` or `M/A/E`).
- **Availability**: `TOOL_REGISTRY` + phase gate; no hidden state.
- **Handler → mutation**: `create_lease`/auction creates agreement; Night sweeps settle rent, renew on day 185, expire renegotiations.
- **Scheduler/Night**: `finance-system.ts` → `lending-night.ts` (settleDueCropShare, renewLeasesOnNoticeDay) and `obligations-night.ts` (leaseRentNight, expireRentRenegotiationsForState).
- **Persisted state**: `leases.agreements`, `scheduled` items, `landAuctions.renegotiations`, `programsState.applications` markers, ledger.
- **Invariants**: `assertLeaseRentObligations` (installments sum to annual rent for fixed leases).
- **Observation/Alert**: deadline wall entries `lease_notice` (enabling `give_lease_notice`) and `lease_renewal` (enabling `get_lease_status`).
- **Ledger/NAV**: rent posted to `rent`/`cash`; contracted remaining rent is a NAV liability (`contractedLeaseRentCents`).
- **Economic note**: for an auction lease won on day 250–265 only the first installment is posted in year 0 (the second installment day 215 has already passed); documented as F52R-1. Not a loop blocker.

## Status

**Functional in source.** Lease terms, timing, settlement, renewal and renegotiation are live and non-destructive on rejection. Runtime not re-probed; no current dead-helper evidence.
