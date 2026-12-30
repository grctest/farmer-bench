# Stage 3 — Lease terms and renewal

## Scope

`createLeaseAgreement`, the canonical notice/installment calendar, flex and crop-share settlement, notice-day renewal and the renegotiation recovery path for `crp_ready_strip_35`.

## Audit frame

Seed `"1"`, ruleset `realism_v1`, canonical standard opening, 365-day horizon. Source-only; no dispatcher probe.

## Trace

| Gate | Result | Exact source / evidence | Class |
|---|---|---|---|
| Exposed: lease creation | Pass | `create_lease` (`src/farmbench/tools/registry/leases.ts:543`, order 28, domain `leases`, phase `M/A/E`). Generated schema admits `parcelId`/`parcel_id`, `acres`, `structure`, `landlordId`; required parcel alias. One registration. | source-verified |
| Rent derivation | Pass | `catalogLeaseRentPerAcreCents` derives the catalog/list price or existing catalog rent; for this parcel it calls `leaseAuctionReserveCentsPerAcre(180000, 'C', cycle)` and clamps to the Story County band. At cycle 1 that is 180,000 × 0.032 × 0.82 = **4,723¢/acre** and 165,305¢ annual rent for 35 acres. Caller annual rent is ignored. | source-verified (arithmetic) |
| Agreement shape | Pass | `src/farmbench/engine/lease-engine.ts#createLeaseAgreement` sets `LEASE_NOTICE_DAY = 185` (`lease-shared.ts:12`), `LEASE_INSTALLMENT_DAYS = [1, 215]`, and splits rent with `splitLeaseRent`. `leaseRentDueToday` and `payableLeaseInstallmentCents` are the live installment authorities. | source-verified |
| Night rent | Pass | `leaseRentNight` (`src/farmbench/engine/finance/obligations-night.ts:393`) runs in `finance-system.ts`; on days 1 and 215 it posts `payableLeaseInstallmentCents` with a per-lease/year/day once-key. A shortfall does not silently zero the obligation: `postUncoveredObligation` and the late marker retain it. | source-verified |
| Flex and crop share | Pass | `flexLeaseRentCents` and `leaseStructureSettlement` are consumed by the scheduled share path. `cropShareSettlement`/`cropShareSettlementCents` are called by `settle_crop_share` (`leases.ts:2178`), while `settleDueCropShare` is called by `finance/lending-night.ts`. `leaseStructureSettlement` also handles the fixed/grazing and crop-share branches. | source-verified |
| Renewal day | Pass | `renewLeasesOnNoticeDay` (`lease-engine.ts:1615`) runs at day 185 through `lending-night.ts`. A missed timely notice auto-renews with `MISSED_NOTICE_RENT_UPLIFT_PCT = 5`; a timely notice below the deadline terminates the agreement at renewal. The engine consumes the prior `lease_notice:` record and writes a new `LEASE_RENEWAL` notice. | source-verified |
| Notice helpers live | Pass | `leaseNoticeRequiredDay` and `missedNoticeRecurrenceDay` are called by the lease engine and the lease status read. `expireRentRenegotiations`/`expireRentRenegotiationsForState` are live through `financial-lifecycle.ts` (Night) and the renegotiation decision path. These are not dead/advisory. | source-verified |
| Renegotiation path | Pass | `request_rent_renegotiation` stores a `pending` record with a 14-day `decisionDueYearIndex`/`decisionDueDay`; `renegotiateLeaseRent` derives the fair rent from cycle and landlord standing; `decide_rent_renegotiation` cannot accept an expired/decided request. | source-verified |
| Recoverability | Partial | The renewal notice names `request_rent_renegotiation`; the status read exposes notice fields. However a lease created after day 1/215 is not charged for the already-elapsed installment days (CRP-04). `get_lease_status` also reports `noticeMissed` from the absence of a filed notice before the deadline rather than only after the deadline. | source-verified |
| Persistence / invariants | Pass | `state.leases.agreements` persists the terms; `assertLeaseRentObligations` checks two positive installments and rent equality (`state/invariants.ts:1632`). | source-verified |
| Ledger / NAV | Pass for normal timing | Installments debit `rent` and credit cash/payable; `contractedLeaseRentCents` includes remaining current-term fixed rent in obligations. A missed installation is a real loss because the ledger/uncovered marker is retained. | source-verified |

## Outcome

**Partially functional.** The notice, installment, renewal, flex/crop-share and renegotiation machinery is live. The critical late-creation rent gap (CRP-04) makes the economic path exploitable and prevents full pass.

## Findings referenced

CRP-04. (The previously suspected dead helpers are live; L-02 advisory helper classification is unchanged.)
