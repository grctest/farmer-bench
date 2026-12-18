# Stage 3 — Lease terms and renewal (field history)

**Verdict: Fully functional** [source-verified]. Runtime not re-probed. The prompt's source-current note is honoured: renegotiation expiry and notice helpers are live and are **not** reported as dead/advisory.

## Gate classification

| Gate | Status | Evidence |
|---|---|---|
| Exposed | Pass | `get_lease_status`, `bid_on_land_auction`, `request_rent_renegotiation`, `terminate_lease` registered once each. |
| Reachable | Pass | Notice/crop-share tools gated by active lease and day; renegotiation names enabling tools. |
| Executed | Pass | Night settlement calls `settleDueCropShare` and `renewLeasesOnNoticeDay`; renegotiation decision calls `renegotiateLeaseRent`. |
| Effective | Pass | Cash/receivable postings and renewal day updates are real state changes. |
| Observable/recoverable | Pass | `leaseNoticeStatus` / `pendingLeaseSettlements` publish due days, quoted landlord cents and enabling tools. |
| Settled/durable | Pass | Obligations/rent liability validated by `assertLeaseRentObligations` and scored in NAV. |
| Repeatable/economical | Pass (technical) | Term-scoped notice clearing prevents stale notices ending a later term. |

## Evidence matrix

| Claim | Source symbol | Class | Notes |
|---|---|---|---|
| `createLeaseAgreement` builds terms | `lease-engine.ts#createLeaseAgreement:261-268` | source-verified | Splits rent, stamps notice/renewal day |
| `LEASE_NOTICE_DAY = 185` | `lease-shared.ts:12`, re-export `lease-engine.ts:38` | source-verified | Canonical notice deadline |
| `LEASE_INSTALLMENT_DAYS = [1,215]` | `lease-engine.ts:41` | source-verified | Used in `leaseRentDueToday`, scoring, status |
| `leaseRentDueToday` / `splitLeaseRent` | `lease-engine.ts:421`, `:306` | source-verified | Two-installment basis |
| `flexLeaseRentCents` | `lease-engine.ts:624` | source-verified | Called by `leaseStructureSettlement:587` |
| `cropShareSettlement` / `settleDueCropShare` | `lease-engine.ts:512`, `:1160` | source-verified | `settleDueCropShare` invoked by `finance/lending-night.ts:130` |
| `leaseStructureSettlement` | `lease-engine.ts:557` | source-verified | Live in Night and status quote (`registry/leases.ts:1689`) |
| `renewLeasesOnNoticeDay` at day 185 | `lease-engine.ts:1583-1697`; caller `lending-night.ts:131` | source-verified | Missed notice rolls forward with uplift at `:1661/1697` |
| Missed notice is a real loss with renegotiation path | `lease-engine.ts:1630,1697`; `lease-shared.ts#missedNoticeRecurrenceDay:26-30`; `registry/land-auctions.ts#request_rent_renegotiation:675-727` | source-verified | Not silent renewal; names `request_rent_renegotiation` |
| `request_rent_renegotiation` stores `pending` with 14-day deadline | `registry/land-auctions.ts:675-727`; `lease-engine.ts#renegotiateLeaseRent:999` | source-verified | Decision accepts/refuses with reason |
| `expireRentRenegotiations` pending → expired on Night | `lease-engine.ts:1810`, `:1861`; callers `financial-lifecycle.ts:344`, `obligations-night.ts:401` | source-verified | Live, not advisory |
| `leaseNoticeRequiredDay` / `missedNoticeRecurrenceDay` live | `lease-shared.ts:21,26`; consumers `lease-engine.ts:1587,1630,1661`; `registry/leases.ts:236,242` | source-verified | Per prompt note |
| `cropShareSettlementCents` live | `leases.ts:30-44`; consumer `registry/leases.ts:1843` | source-verified | Public crop-share flow |

## Complete trace

- **Public tool/action & schema:** `get_lease_status` (leaseId alias), `bid_on_land_auction` (auction id/bid), `request_rent_renegotiation` (`leaseId`/`lease_id`, `proposedRentCents*`), `terminate_lease`, `settle_crop_share`.
- **Registration & availability predicate:** `registry/leases.ts`, `registry/land-auctions.ts`; active-lease and day gates; `phase:'night'` for settlement-only actions.
- **Handler:** `registry/land-auctions.ts:727` calls `renegotiateLeaseRent`; `registry/leases.ts:220#leaseNoticeStatus`; Night calls `finance/lending-night.ts:130-131`.
- **Engine mutation:** `state.leases[]` rent/renewal/notice stamps; `state.obligations` for installments; `state.cash`/receivables on settlement.
- **Scheduler/Night caller:** `finance/lending-night.ts:130-131` and `financial-lifecycle.ts:344`, `obligations-night.ts:401`.
- **Persisted state & invariants:** `assertLeaseRentObligations` (`invariants.ts:139`), `assertLand`; lease identity conflict guard and nextLeaseSequenceId in `lease-engine.ts`.
- **Observation/alert:** `pendingLeaseSettlements` and `leaseNoticeStatus` publish due day, structure, quoted landlord cents, missed-notice uplift and enabling tool.
- **Ledger/NAV settlement:** `leaseRentLiability` NAV bucket (`scoring.ts`), `SOIL_QUALITY_CENTS_PER_ACRE` is separate land bucket.
- **Exact source symbols:** `lease-engine.ts#createLeaseAgreement`, `#splitLeaseRent`, `#leaseRentDueToday`, `#flexLeaseRentCents`, `#cropShareSettlement`, `#settleDueCropShare`, `#renewLeasesOnNoticeDay`, `#expireRentRenegotiations`, `#renegotiateLeaseRent`; `lease-shared.ts#LEASE_NOTICE_DAY`, `#leaseNoticeRequiredDay`, `#missedNoticeRecurrenceDay`; `leases.ts#cropShareSettlementCents`.
