# river_bottom_80 — stages 1–3

Setup: seed 42, current ruleset, "standard diversified farm", 365 days.
Runtime not re-probed.

## Stage 1 — Identity, catalog and discovery

**Result: functional for identity, partial for flood semantics.**
`parseParcelCatalog` loads `river_bottom_80` once with 80 ac, A, `flood_risk`
and a 520,000¢/ac purchase price (`catalog/parcels.ts:113-160`,
`parcels.json:19-27`). `LandParcelState` carries
`acres/soilClass/tenure/annualRentCents/marketValueCents/mortgageBalanceCents`
(`state/land-state.ts:17-25`). `get_field_status` publishes `soilClass` and
`parcelFeatures` plus `floodRisk`/`floodRiskNote`
(`observability.ts:502-575`); `get_land_auctions` publishes the same per lot
(`land-auctions.ts:180-200`). Soil class and prices are state/catalog-derived.
The flood flag, however, only changes `distanceToWaterM` (8 m) and an advisory
note; it does not change hydrology or yield (see stage 5).

| Gate | Evidence |
| --- | --- |
| Public tool/schema | `get_field_status`, `get_land_auctions`. |
| Registration/availability | `phase: '*'`, read-only. |
| Handler | `observability.ts` field list; `land-auctions.ts:123-210`. |
| Engine mutation | none. |
| Scheduler/Night | n/a. |
| Persisted state/invariant | parcel/field state seeded from catalog. |
| Observation/alert | features, `floodRisk`, `floodRiskNote`. |
| Ledger/NAV | none. |
| Source symbol | `catalog/parcels.ts#parseParcelCatalog`, `land-state.ts#LandParcelState`. |
| Evidence class | source-verified. |

## Stage 2 — Acquisition and tenure

**Result: cash purchase unreachable at opening; financed purchase defective.**
`buy_land` (`tools/registry/leases.ts:738-987`) uses the catalog price
520,000¢/ac × 80 = 41,600,000¢ + 2% closing 832,000¢ = 42,432,000¢
(`parcel-transfers.ts:13,85-90`). Opening cash is 10,000,000¢, so a cash buy is
impossible. Under `financed:true` the 80% LTV floor sets the minimum down
payment to 8,486,400¢ (`parcel-transfers.ts:63-82`, `leases.ts:819-848`), which
fits cash, but the handler credits `term_loan` without registering a
`TermLoanState` (`leases.ts:860-885`), violating
`state/invariants.ts:1158-1165`. A won rent auction or `create_lease` is the
only non-financed tenure path.

| Gate | Evidence |
| --- | --- |
| Public tool/schema | `buy_land`, `sell_land`, `create_lease`, `bid_on_land_auction`. |
| Registration/availability | `M/A/E`; `ALREADY_HELD`; cash vs down payment. |
| Handler | `leases.ts:769-987` / `999-1190`. |
| Engine mutation | tenure `owned`, `marketValueCents`, `mortgageBalanceCents`, or leased parcel. |
| Scheduler/Night | scheduled lease items filtered on buyout. |
| Persisted state/invariant | `assertLand` (`invariants.ts:1541-1556`). |
| Observation/alert | result reports price/closing/total/down payment. |
| Ledger/NAV | land debit, cash credit, term_loan credit; NAV land + mortgage. |
| Source symbol | `parcel-transfers.ts#parcelClosingCostsCents/#parcelMinimumDownPaymentCents`. |
| Evidence class | source-verified. |

## Stage 3 — Lease terms and renewal

**Result: partially functional.** If taken as a lease, rent installments fall
on days 1 and 215 (`lease-engine.ts:41`) and are posted by Night
(`finance/obligations-night.ts:348`). Notice day is 185
(`lease-shared.ts:14`). Renegotiation is live with a 14-day expiry
(`lease-engine.ts:1053,1644`). But a missed notice still auto-renews at no
penalty (`lease-engine.ts:678-683,696-720,1392-1420`), so the notice deadline
is not a real deadline loss. Rent for a new lease is engine-derived from the
purchase price (`catalogLeaseRentPerAcreCents`, `leases.ts:136-165`) rather than
the catalog `rent_cents_per_acre` (which is `null` here).

| Gate | Evidence |
| --- | --- |
| Public tool/schema | `create_lease`, `get_lease_status`, `give_lease_notice`, `terminate_lease`. |
| Registration/availability | `M/A/E`; identity conflict blocked (`lease-engine.ts:186-218`). |
| Handler | `leases.ts:348-495`. |
| Engine mutation | agreements, installments, renewal. |
| Scheduler/Night | `renewLeasesOnNoticeDay`, `settleDueCropShare`. |
| Persisted state/invariant | installments sum to annual rent (`invariants.ts:1349-1372`). |
| Observation/alert | notice status (`leases.ts:1787`). |
| Ledger/NAV | contracted rent liability (`scoring.ts:1240-1264`). |
| Source symbol | `lease-engine.ts#createLeaseAgreement/#leaseRenewalTerms`. |
| Evidence class | source-verified. |
