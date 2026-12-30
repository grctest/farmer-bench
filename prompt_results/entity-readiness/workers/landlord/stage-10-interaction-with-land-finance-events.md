# Stage 10 — Interaction with land, finance and events

## Scope

A lease binds a real field; land state, conservation set-asides and field availability reflect the
lease; landlord events (renewal offers, rent calls, clawbacks) mutate persisted state; the lease
reaches `buildSettlementTicket`-style channels only where crop-share output is actually sold; no
lease path bypasses grade or price gates.

## Evidence matrix

| Gate | Detail | Evidence class | Result |
|---|---|---|---|
| Exposed | `create_lease` materialises a leased `LandParcelState` and a plantable field bound by `parcelId` (`leases.ts:643-680`) | source-verified | pass |
| Exposed | `lease_pasture` materialises or binds a field with `pastureAcres`/`forageKgHa` | source-verified | pass |
| Reachable | lease identity gate `leaseIdentityConflict` rejects duplicate lease id, second active lease on a parcel or pasture field | source-verified | pass |
| Executed — land state | `create_lease` adds `fields[]` entry, `land.parcels[]` tenure `leased`, `annualRentCents`; `leaseRentNight` re-reads lease installments from state | source-verified | pass |
| Executed — set-asides | `enroll_crp` blocks cash-crop planting through the agronomy conservation gate; `lease.conservationRestriction` persists | source-verified | pass |
| Executed — events | renewal (`renewLeasesOnNoticeDay`), rent (`leaseRentNight`), renegotiation (`decideRentRenegotiationForState`), clawback (`applyLeaseClawback`) all mutate persisted state and emit notices | source-verified | pass |
| Executed — notices | `LEASE_RENEWAL`, `LEASE_TERMINATED`, `LEASE_NOTICE_GIVEN`, `RENT_RENEGOTIATION_*`, `LEASE_CLARITY_BREACH`, `NEGOTIATION_EXPIRED`, `RENT_RENEGOTIATION_EXPIRED` | source-verified | pass |
| Effective — sale path | crop-share settlement consumes a graded lot through `cropShareLotPriceCents` (uses `settledLotPriceCents` with the mode/`hasOpenBuyerContract` `lotQualityPricingInputs`) and `sellSpotLot`; no caller price enters | source-verified | pass |
| Effective — reservation | `settle_crop_share` refuses a lot with a pending haul and respects `cropShareReservedQuantity`; other sale paths subtract reservations | source-verified | pass |
| Observable | `get_lease_status`, `get_land_auctions` renegotiations, `get_upcoming_obligations`, observation deadlines, pending settlements quote | source-verified | pass |
| Settled | `sellSpotLot` credits `crop_sales` and the landlord half posts to `rent`/`cash`; the farm keeps the remaining half | source-verified | pass |
| Repeatable | scheduled crop-share item closes (`CROP_SHARE_SETTLED` / `CROP_SHARE_SETTLEMENT_BLOCKED` / `CROP_SHARE_SHORTFALL`); no stale reservation | source-verified | pass (but new schedules not prevented, LL-C2) |

## Complete trace

- `create_lease` → parcel/field/lease; `enroll_crp` → restriction + program.
- `settle_crop_share` → scheduled item; Night `settleDueCropShare` → `cropShareLotPriceCents`
  → `marketPrice` → `settledLotPriceCents` with `lotQualityPricingInputs`/`hasOpenBuyerContract`
  → `sellSpotLot` → `cropShareSettlement` → `applyEffects` ledger → `closeCropShareSchedule`.
- `get_lease_status` → `pendingLeaseSettlements` with `quotedLandlordCents`.
- Note: `buildSettlementTicket`-style channels are not imported into the lease path; the lease
  consumes the same `settledLotPriceCents`/`sellSpotLot` authority, so the grade/price gates are
  shared.

## Findings

- LL-C2: crop-share/flex schedule can be duplicated.
- LL-M1: grazing lease omitted from named lessor.
- LL-L4: conservation terms only via CRP.

## Status

**Functional (with caveats)** — lease ↔ land ↔ finance ↔ events are wired through persisted state
and the crop-share path re-uses the graded lot settlement authority; title/reservation gates are
enforced. Evidence: source-verified.
