# hill_quarter_160 — stages 1–3

Setup: seed 42, current ruleset, "standard diversified farm", 365 days.
Runtime not re-probed.

## Stage 1 — Identity, catalog and discovery

**Result: functional.** `parseParcelCatalog` loads `hill_quarter_160` once with
160 ac, C, no features, and 340,000¢/ac (`catalog/parcels.ts:113-160`,
`parcels.json:30-38`). `LandParcelState` carries
`acres/soilClass/tenure/annualRentCents/marketValueCents/mortgageBalanceCents`
(`state/land-state.ts:17-25`). `get_field_status` publishes the C soil class
(`observability.ts:502-575`); `get_land_auctions` publishes it per lot
(`land-auctions.ts:180-200`). Erosion exposure is not a separate catalog flag
(features are empty) but follows from C soil in `slopePctForField`
(`soil.ts:1359-1366`). Prices and soil class are state-derived.

| Gate | Evidence |
| --- | --- |
| Public tool/schema | `get_field_status`, `get_land_auctions`. |
| Registration/availability | `phase: '*'`, read-only. |
| Handler | `observability.ts`; `land-auctions.ts:123-210`. |
| Engine mutation | none. |
| Scheduler/Night | n/a. |
| Persisted state/invariant | parcel/field seeded from catalog. |
| Observation/alert | `soilClass: 'C'`, features empty. |
| Ledger/NAV | none. |
| Source symbol | `catalog/parcels.ts#parseParcelCatalog`, `land-state.ts#LandParcelState`. |
| Evidence class | source-verified. |

## Stage 2 — Acquisition and tenure

**Result: not reachable at opening; financed path defective.**
`buy_land` (`leases.ts:738-987`) prices 340,000 × 160 = 54,400,000¢ plus 2%
closing 1,088,000¢ = 55,488,000¢ (`parcel-transfers.ts:13,85-90`). Opening cash
is 10,000,000¢ (`scenario.ts:83`), so a cash buy is impossible. With
`financed:true` the 80% LTV floor yields a minimum down payment of
11,097,600¢ (`parcel-transfers.ts:63-82`, `leases.ts:819-848`), which still
exceeds cash. The financed branch also credits `term_loan` without registering a
`TermLoanState` (`leases.ts:860-885`), violating
`state/invariants.ts:1158-1165`. A rent path (`create_lease` or the day-250
auction) is the only year-1 tenure route.

| Gate | Evidence |
| --- | --- |
| Public tool/schema | `buy_land`, `sell_land`, `create_lease`, `bid_on_land_auction`. |
| Registration/availability | `M/A/E`; cash ≥ down payment (fails at opening). |
| Handler | `leases.ts:769-987` / `999-1190`. |
| Engine mutation | tenure `owned`, `marketValueCents`, `mortgageBalanceCents`. |
| Scheduler/Night | scheduled lease items filtered on buyout. |
| Persisted state/invariant | `assertLand` (`invariants.ts:1541-1556`). |
| Observation/alert | result reports down payment / LTV override. |
| Ledger/NAV | land debit, cash credit, term_loan credit. |
| Source symbol | `parcel-transfers.ts#parcelMinimumDownPaymentCents`. |
| Evidence class | source-verified. |

## Stage 3 — Lease terms and renewal

**Result: partially functional.** Rent installments are days 1 and 215
(`lease-engine.ts:41`), posted by Night (`finance/obligations-night.ts:348`);
notice day 185 (`lease-shared.ts:14`); renegotiation has a 14-day expiry
(`lease-engine.ts:1053,1644`). But a missed notice silently auto-renews with no
penalty (`lease-engine.ts:678-683,696-720,1392-1420`). For a new hill lease the
rent is engine-derived (`catalogLeaseRentPerAcreCents`, `leases.ts:136-165`),
using the C multiplier 0.82.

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
