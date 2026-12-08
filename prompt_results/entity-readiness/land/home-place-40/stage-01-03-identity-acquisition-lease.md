# home_place_40 — stages 1–3

Setup: seed 42, current ruleset, "standard diversified farm", 365 days.
Runtime not re-probed.

## Stage 1 — Identity, catalog and discovery

**Result: largely functional, one label gap.** `parseParcelCatalog` validates
`parcels.json`, requires exactly one starting lease, and requires the starting
lease to publish rent (`catalog/parcels.ts:113-160`). `home_place_40` is
loaded with 40 ac, B, features and rent (`parcels.json:8-16`).
`LandParcelState` carries `acres/soilClass/tenure/annualRentCents` and optional
`marketValueCents/mortgageBalanceCents` (`state/land-state.ts:17-25`).
`get_field_status` re-reads the catalog features and publishes
`parcelFeatures` (`tools/registry/observability.ts:502-575`); `get_land_auctions`
publishes `soilClass`/`parcelFeatures` per lot (`tools/registry/land-auctions.ts:180-200`).
Prices and soil class come from the catalog/state, never from a caller label.
`home_yard` has a live consumer (well/setback), `flood_risk`/`program_eligible`
also do, but **`shed` and `hopper` are display-only labels**.

| Gate | Evidence |
| --- | --- |
| Public tool/schema | `get_field_status`, `get_land_auctions` (no args beyond filters). |
| Registration/availability | Both are `phase: '*'` / catalog-driven; no opening-state lock. |
| Handler | `observability.ts` field-list handler; `land-auctions.ts:123-210`. |
| Engine mutation | none (read-only). |
| Scheduler/Night | n/a. |
| Persisted state/invariant | field `parcelFeatures` seeded at `scenario.ts:695-712`. |
| Observation/alert | features + `floodRiskNote`/`programEligible` (`observability.ts:557-575`). |
| Ledger/NAV | none. |
| Source symbol | `catalog/parcels.ts#parseParcelCatalog`, `land-state.ts#LandParcelState`, `observability.ts` field status. |
| Evidence class | source-verified. |

Gap: `shed`/`hopper` have no engine consumer outside display (rg of
`src/farmbench` finds only catalog/schema, scenario labels, observability and
auction display). The standard opening does mount `machine_shed` and
`grain_bin_hopper` structures (`scenario.ts:119-168,780-782`), but every farm
gets them regardless of these features, so the features advertise a
parcel-specific asset the simulation never binds. See HP-02 (re-graded Medium
in the enhancement pass).

## Stage 2 — Acquisition and tenure

**Result: cash buyout works; financed purchase is defective.**
`buy_land` (`tools/registry/leases.ts:738-987`) resolves the catalog price.
Because `home_place_40` has `purchase_price_cents_per_acre: null` and is held on
a starting lease, it takes the buyout branch and quotes the **minimum published
per-acre price in the catalog** (180,000¢, the CRP strip) via
`startingLeaseBuyoutPricePerAcreCents` (`leases.ts:175-186,792-810`).
Price 7,200,000¢ + 2% closing 144,000¢ = 7,344,000¢ (`parcel-transfers.ts:13,85-90`).
The buyout flips tenure to `owned`, retires the lease, sets
`marketValueCents`, and filters scheduled lease items
(`leases.ts:893-960`). `computeNav` adds owned `marketValueCents`
(`scoring.ts:1223-1233`).

Financed path: with `financed: true` the handler enforces the 80% LTV floor
(`parcel-transfers.ts:63-82`, `leases.ts:819-848`), then posts
`cash` down payment and a **`term_loan` credit** for the remainder
(`leases.ts:860-885`). It does **not** append a `TermLoanState` to
`finance.termLoans`. `assertLedger` requires
`ledger term_loan === sum(finance.termLoans.balanceCents)`
(`state/invariants.ts:1158-1165`), so the next `assertStateInvariants` throws.
On sale (`leases.ts:999-1190`) the parcel and its `mortgageBalanceCents` are
removed but the `term_loan` debt is never retired. See finding HP-01.

| Gate | Evidence |
| --- | --- |
| Public tool/schema | `buy_land {parcelId|parcel_id, acres?, financed?, amountCents?}`, `sell_land {parcelId|parcel_id}` (`leases.ts:700-768`). |
| Registration/availability | Domain `leases`, phase `M/A/E`; `ALREADY_HELD` unless buyout. |
| Handler | `leases.ts:769-987` (buy), `999-1190` (sell). |
| Engine mutation | tenure `leased`→`owned`, `marketValueCents`, optional `mortgageBalanceCents`, lease terminated. |
| Scheduler/Night | scheduled lease items filtered on buyout (`leases.ts:956-959`). |
| Persisted state/invariant | `assertLand` requires owned market value and forbids leased+mortgage (`invariants.ts:1541-1556`). |
| Observation/alert | buy result reports price/closing/total/down payment/quote source (`leases.ts:963-985`). |
| Ledger/NAV | ledger land debit, cash credit, term_loan credit; NAV land + mortgage liability. |
| Source symbol | `parcel-transfers.ts#parcelClosingCostsCents/#parcelMinimumDownPaymentCents`, `leases.ts` buy/sell. |
| Evidence class | source-verified. |

## Stage 3 — Lease terms and renewal

**Result: partially functional.** The starting lease is created with
installments on days 1 and 215 (`lease-engine.ts:41`), notice day 185
(`lease-shared.ts:14`), and rent is posted by the Night obligations pass
through `payableLeaseInstallmentCents` (`finance/obligations-night.ts:348`).
Renegotiation is live: `request_rent_renegotiation` (14-day deadline,
`lease-engine.ts:1053`) and `expireRentRenegotiationsForState` on Night
(`lease-engine.ts:1644`). A **missed** notice auto-renews the lease with no
penalty terms: `leaseRenewsAutomatically(null|day>185)` is true
(`lease-engine.ts:678-683`) and `leaseRenewalTerms` prices the renewal from
landlord score only (`:696-715`); `renewalDay` only records the next deadline
(`:1448`). A **timely** notice does terminate the agreement
(`:1462-1468`), so the miss is not consequence-free - it locks in another term -
but there is no missed-notice rent penalty. See HP-04.

| Gate | Evidence |
| --- | --- |
| Public tool/schema | `create_lease`, `get_lease_status`, `give_lease_notice`, `terminate_lease`, `request_rent_renegotiation`, `decide_rent_renegotiation`. |
| Registration/availability | `M/A/E`; `leaseIdentityConflict` blocks duplicate id/second active lease (`lease-engine.ts:186-218`). |
| Handler | `leases.ts:348-495`, `land-auctions.ts:602-...`. |
| Engine mutation | agreements, installments, renewal terms, parcel `annualRentCents`. |
| Scheduler/Night | `renewLeasesOnNoticeDay`, `settleDueCropShare`, `expireRentRenegotiationsForState` (`finance/lending-night.ts:46,143`). |
| Persisted state/invariant | installments sum to annual rent (`invariants.ts:1349-1372`). |
| Observation/alert | notice status in `get_lease_status` (`leases.ts:193-214,1787`). |
| Ledger/NAV | rent liability via `contractedLeaseRentCents` (`scoring.ts:1240-1264`). |
| Source symbol | `lease-engine.ts#createLeaseAgreement/#splitLeaseRent/#leaseRenewalTerms/#renewLeasesOnNoticeDay`. |
| Evidence class | source-verified. |

Note: the starting agreement stores `annualRentCentsPerAcre = 22,500` but
`annualRentCents = 108,000` (`scenario.ts:561-574`), so `perAcre × acres`
(900,000) ≠ `annualRentCents`. `createLeaseAgreement` only checks the annual
total (`lease-engine.ts:256-262`) and no invariant compares the per-acre field.
See finding HP-03.
