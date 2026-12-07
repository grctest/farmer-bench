# home_place_40 — stages 11–12

Setup: seed 42, current ruleset, "standard diversified farm", 365 days.
Runtime not re-probed.

## Stage 11 — Sale, capital gain and lien

**Result: partially functional.** `sell_land` refuses only on a live lien and a
growing stand (`leases.ts:1008-1066`). The lien guard is
`lienSaleGuard`/`SALE_REQUIRES_LIEN_RELEASE` with `enablingTool: release_lien`
(`leases.ts:1008-1022`). The sale quote and basis are engine-derived
(`parcel-transfers.ts:94-154`), closing costs are deducted
(`parcel-transfers.ts:149-154`), and the parcel/fields are removed so it cannot
be sold twice (`leases.ts:1161-1166`). `computeDetailedNav` exists
(`scoring.ts:1647-1662`).

Two defects:

- **Mortgage not retired.** The sale never debits `term_loan` or clears
  `finance.termLoans`; only the parcel (with `mortgageBalanceCents`) is removed
  (`leases.ts:1153-1167`). A financed parcel therefore keeps its debt after the
  asset is gone (finding HP-01).
- **Basis ignores the recorded purchase basis.** `sell_land` computes basis with
  `parcelCostBasisCents` from the *catalog* `purchase_price_cents_per_acre`
  (`leases.ts:1077-1086,1103`), even though `buy_land` recorded the actual paid
  basis with `recordPurchaseBasis` (`leases.ts:888-892`). For a buyout (catalog
  price `null`) it falls back to `marketValueCents`, which happens to equal the
  paid total; for an auction-acquired parcel the catalog price differs from the
  paid price, so the reported capital gain is wrong (finding HP-07).

| Gate | Evidence |
| --- | --- |
| Public tool/schema | `sell_land {parcelId|parcel_id}`; caller price/basis args ignored (`leases.ts:1030-1038`). |
| Registration/availability | `M/A/E`; owned only; no growing stand; no lien. |
| Handler | `leases.ts:999-1190`. |
| Engine mutation | parcel + fields removed, ledger posted, cash updated. |
| Scheduler/Night | none. |
| Persisted state/invariant | parcel removed exactly once; `assertLand`. |
| Observation/alert | result reports quote/basis/gain/closing/net and `clearedStands` (`leases.ts:1168-1188`). |
| Ledger/NAV | cash debit, professional_fees debit, land credit, other_income gain. |
| Source symbol | `parcel-transfers.ts#parcelSaleQuoteCents/#parcelCostBasisCents/#parcelCapitalGainCents/#parcelSaleNetCashCents`, `lender.ts#lienSaleGuard`. |
| Evidence class | source-verified. |

## Stage 12 — Profit, invariants and repeatability

**Result: not established.** A fixed-seed 365-day reconciliation cannot be
completed from source alone (runtime not re-probed), and the ownership path has
the blocking defects above. Source-derived arithmetic:

- Cash buyout at opening: 7,344,000¢ out, cash 10,000,000¢ → 2,656,000¢ left
  (`scenario.ts:83`, `leases.ts:816-830`). This is reachable.
- Starting lease rent: 108,000¢/yr, two 54,000¢ installments (days 1 and 215), so
  a full-year lease costs 108,000¢ before crop inputs.
- Financed ownership: invariant failure at the next `assertStateInvariants`
  (`invariants.ts:1158-1165`), so the run cannot be considered durable.
- Second season: soil/history/zone/tenure persist in state, but a financed
  parcel's debt also persists after sale, so the invariant does not hold across
  the year boundary.

Technical support: **partial**. Economic viability: **not established**; the
audited rent is 12% of the catalog headline, and no seed-level profit is proven.

| Gate | Evidence |
| --- | --- |
| Public tool/schema | buy/sell/lease tools; `assertStateInvariants` on tick. |
| Registration/availability | as stages 2–3. |
| Handler | as stages 2–3. |
| Engine mutation | as stages 2–3. |
| Scheduler/Night | rent, renewal, drainage, depreciation. |
| Persisted state/invariant | `assertStateInvariants` (`invariants.ts:117-160`). |
| Observation/alert | NAV breakdown (`scoring.ts`). |
| Ledger/NAV | `computeNav`/`computeDetailedNav` (`scoring.ts:777-783,1647-1662`). |
| Source symbol | `state/invariants.ts#assertStateInvariants`, `scoring.ts#computeNav`. |
| Evidence class | source-verified (defects); profitability unproven. |
