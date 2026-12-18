# Stage 3 — Lease terms and renewal (land/lease dependency of zones)

**Verdict: Fully functional** [source-verified].

Zone work can be blocked or priced by lease timing; the lease seam is live, not advisory. `createLeaseAgreement` (`lease-engine.ts:236-304`) sets `noticeDay`/`renewalDay = LEASE_NOTICE_DAY = 185` (defined `lease-shared.ts:12`, re-exported by `lease-engine.ts:38` and `leases.ts:7-13`), and installs `LEASE_INSTALLMENT_DAYS = [1,215]` (`:41`) via `splitLeaseRent` (`:306`, wraps `leases.ts#leaseInstallments`). `leaseRentDueToday` (`:421`), `flexLeaseRentCents` (`:624`), `cropShareSettlement`/`settleDueCropShare` (`:512`/`:1160`), `leaseStructureSettlement` (`:557`), `renewLeasesOnNoticeDay` (`:1583`) and `settleLeaseAuction` (`:909`) all have live callers.

## Evidence matrix

| Claim | Source symbol | Live caller / gate | Evidence class |
|---|---|---|---|
| Agreement + day 185 notice + day 1/215 installments | `lease-engine.ts#createLeaseAgreement`, `#LEASE_INSTALLMENT_DAYS`, `lease-shared.ts#LEASE_NOTICE_DAY`, `#leaseNoticeRequiredDay`, `#missedNoticeRecurrenceDay` | `lease-engine.ts:261-268`, `renewLeasesOnNoticeDay:1587-1661`; helpers imported at `lease-engine.ts:10-14` and re-exported by `leases.ts:11-12` | source-verified |
| Rent settlement live at Night | `lease-engine.ts#leaseRentDueToday`, `#leaseStructureSettlement`, `#flexLeaseRentCents`, `#settleDueCropShare` | `finance/lending-night.ts:130-131` calls `settleDueCropShare` and `renewLeasesOnNoticeDay`; `leases.ts:1689` calls `leaseStructureSettlement`; `lease-engine.ts:1227,1487,1853` | source-verified |
| Missed notice = real loss + actionable renegotiation | `lease-engine.ts#renewLeasesOnNoticeDay` (uplift `MISSED_NOTICE_RENT_UPLIFT_PCT = 5` at `:361`, notice text `:1697`), `#renegotiateLeaseRent` (`:999`), `RENT_RENEGOTIATION_EXPIRY_DAYS = 14` (`:1075`) | `request_rent_renegotiation` tool (`tools/registry/land-auctions.ts:675-727`) calls `renegotiateLeaseRent`; `expireRentRenegotiationsForState` (`:1861`) called by `finance/obligations-night.ts:401` | source-verified |
| Crop-share flow has a real consumer | `leases.ts#cropShareSettlementCents` (`:30-45`) | backs public crop-share settlement (`land-water.md#Leases`); `market-sale-paths.ts#cropShareReservedQuantity` reserves lots and `settleDueCropShare` releases on settlement | source-verified |
| Auction replacement | `lease-engine.ts#settleLeaseAuction` (`:909`) | `tools/registry/land-auctions.ts:429` (public `bid_on_land_auction`) | source-verified |
| Advisory-only quote helpers | `lease-engine.ts#leaseEarlyTerminationCents` (`:638`), `#leaseImprovementCompensationCents` (`:665`) | quote callers only, no cash posts (matches `land-water.md#Leases`) | source-verified |

## Complete trace

- **Public tool + schema.** `bid_on_land_auction`, `settle_crop_share`, `request_rent_renegotiation`, `terminate_lease`, `get_lease_status`. `request_rent_renegotiation` alias `lease_id → leaseId` (`registry.ts:540`); 14-day deadline from `rentRenegotiationDeadline` (`lease-engine.ts:1078`).
- **Registration + availability.** `landAuctionsToolEntries` (`registry.ts:206`) and leases registry entries; phase/domain gates are ordinary registry/dispatcher checks (`registry.ts:1054`, `dispatcher.ts:1178,1242,1264,1297`).
- **Handler.** `land-auctions.ts:675-727` builds the renegotiation offer and calls `renegotiateLeaseRent`; `leases.ts:1689` calls `leaseStructureSettlement`.
- **Engine mutation.** Lease records gain payments/notices/offer statuses; Night `finance/lending-night.ts:130-131` posts settlement and renewal; `finance/obligations-night.ts:401` expires requests past deadline.
- **Scheduler/Night caller.** `advanceNight` → `finance/lifecycle` → `lending-night.ts` and `obligations-night.ts` (source map in `lat.md/finance-night.md`, `lat.md/land-water.md#Leases`).
- **Persisted state + invariants.** `FarmState.leases`/`landAuctions.lots`/renegotiation requests; `leaseIdentityConflict` (`:186`) rejects duplicate ids and double-active leases; `nextLeaseSequenceId` (`:219`) derives ids from persisted suffix; `expireRentRenegotiationsForState` transitions `pending → expired`.
- **Observation/alert.** `get_lease_status` publishes pending settlements via `pendingLeaseSettlements` (`:1445`); missed-notice notice names `request_rent_renegotiation` (`:1697`).
- **Ledger/NAV.** Rent installments post through Night finance; `contractedLeaseRentCents` is included in NAV collection (`scoring.ts#collectRawSums:825`).
- **Exact source symbol set.** `lease-engine.ts:41,236-304,306,361,421,512,557,624,638,665,909,999,1075,1078,1160,1445,1583,1697,1861`; `lease-shared.ts:12,21,26,41`; `leases.ts:7-45,1689`; `land-auctions.ts:429,675-727`; `lending-night.ts:130-131`; `obligations-night.ts:401`.

The prompt's source-current note is confirmed: the renegotiation and notice helpers are **live** (not dead, not advisory-only). `LEASE_NOTICE_DAY` is defined in `lease-shared.ts` and re-exported as `lease-engine.ts#LEASE_NOTICE_DAY`; `leaseNoticeRequiredDay`/`missedNoticeRecurrenceDay` are re-exported as `leases.ts#...`. No finding at this stage.
