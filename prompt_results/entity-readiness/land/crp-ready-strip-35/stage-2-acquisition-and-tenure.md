# Stage 2 — Acquisition and tenure

## Scope

`buy_land` / `sell_land` for `crp_ready_strip_35`, tenure flipping, closing costs, cost basis, financing, and the owned-versus-leased NAV rule.

## Audit frame

Seed `"1"`, ruleset `realism_v1`, canonical standard opening, 365-day horizon. Source-only; no dispatcher probe.

## Trace

| Gate | Result | Exact source / evidence | Class |
|---|---|---|---|
| Exposed | Pass | `buy_land` (`src/farmbench/tools/registry/leases.ts:933`, order 29, domain `leases`, phase `M/A/E`, explicit schema with `parcelId`/`parcel_id`, `financed`, `amountCents`, `dry_run`). Exactly one registry entry. | source-verified |
| Reachable | Pass (direct buy) | At the standard opening cash is 10,000,000¢ (`src/farmbench/engine/scenario.ts:80`). The direct quote is 35 × 180,000 = 6,300,000¢ plus 126,000¢ closing = **6,426,000¢**, leaving 3,574,000¢. No prerequisite tool or inventory is required. | source-verified (arithmetic) |
| Executed | Pass | Handler validates the catalog parcel and `ALREADY_HELD`, computes price and `parcelClosingCostsCents` (`PARCEL_CLOSING_COST_PCT = 2`), checks cash, posts the ledger and creates the `owned` parcel/field (`src/farmbench/tools/registry/leases.ts#buy_land`). | source-verified |
| Financing | Pass | `parcelMinimumDownPaymentCents` enforces the 80% maximum LTV (`PARCEL_MAX_LTV_PCT = 80`, `src/farmbench/engine/parcel-transfers.ts#parcelMinimumDownPaymentCents`). For this parcel the minimum down payment is 1,285,200¢; a supplied lower amount is overridden and reported in `ignoredArgs`. | source-verified (arithmetic) |
| Effective | Pass for direct buy | The state replaces/adds an owned `LandParcelState` with `annualRentCents: null` and `marketValueCents`; `buy_land` records the tax basis through `recordPurchaseBasis` (`leases.ts:1084-1088`). A leased parcel earns no land market value; it contributes its contracted rent liability through `scoring.ts#contractedLeaseRentCents`. Owned `marketValueCents` enters `computeNav` / `computeDetailedNav` via `scoring.ts#landMarketValueCents`. | source-verified |
| Observable | Pass | `get_field_status` resolves the new field by `parcelId` and publishes `soilClass` and `programEligible`; the catalog fallback is used because the acquired field does not persist `parcelFeatures` (CRP-09). | source-verified |
| Settled / durable | Pass | `buy_land` posts one balanced ledger entry to `land`, `cash`, and optional `term_loan`; the parcel, field and optional mortgage loan persist in state. Direct purchase has no duplicate cash path. | source-verified |
| Rejection paths | Pass | Unknown parcel, already held, missing price, invalid down payment and insufficient cash return specific codes before mutation. `buy_land` on an already-owned parcel returns `ALREADY_HELD`; a financed purchase cannot be replayed into a second loan because the parcel remains held. | source-verified |
| Field-seam gap | Fail (low) | The materialized field sets parcelId, acres, soil class and soil but omits `parcelFeatures` (`leases.ts` `buy_land` field literal). Downstream readers that consult `field.parcelFeatures` lose `program_eligible` unless they perform the catalog fallback. | source-verified |
| Auction basis gap | Fail (medium) | The sale-auction branch of `bid_on_land_auction` does not call `recordPurchaseBasis`; its later `sell_land` basis is catalog-derived. This is CRP-07. | source-verified |
| Lease alternative | Partial | `create_lease` creates a leased parcel and field, but a lease created after the installment days avoids rent (CRP-04). | source-verified |

## Outcome

**Partially functional.** Direct acquisition, tenure, financing and owned-land NAV are live and correctly state-derived. The acquisition seam fails to persist parcel features and the auction acquisition branch does not record its actual cost basis.

## Findings referenced

CRP-04, CRP-07, CRP-09.
