# river_bottom_80 — stages 11–12

Setup: seed 42, current ruleset, "standard diversified farm", 365 days.
Runtime not re-probed.

## Stage 11 — Sale, capital gain and lien

**Result: partially functional.** `sell_land` enforces the lien guard
(`lienSaleGuard`/`SALE_REQUIRES_LIEN_RELEASE`, `enablingTool: release_lien`) and
the no-growing-stand precondition (`leases.ts:1008-1066`). Quote, basis,
closing deduction and net cash are engine-derived
(`parcel-transfers.ts:94-154`), and the parcel/fields are removed so it cannot
be sold twice (`leases.ts:1153-1167`). `computeDetailedNav` exists
(`scoring.ts:1647-1662`).

Defects:

- The sale never retires `term_loan`/`finance.termLoans`; only the parcel with
  `mortgageBalanceCents` is removed (`leases.ts:1153-1167`). Since the only
  affordable acquisition here is financed, the debt outlives the asset
  (finding RB-01).
- Basis is re-derived from the **catalog** purchase price rather than the
  recorded purchase basis (`leases.ts:1077-1103` vs `888-892`), so an
  auction-acquired parcel reports the wrong gain (finding RB-07).

| Gate | Evidence |
| --- | --- |
| Public tool/schema | `sell_land {parcelId|parcel_id}`. |
| Registration/availability | `M/A/E`; owned; no stand; no lien. |
| Handler | `leases.ts:999-1190`. |
| Engine mutation | parcel + fields removed; ledger posted. |
| Scheduler/Night | none. |
| Persisted state/invariant | parcel removed once; `assertLand`. |
| Observation/alert | quote/basis/gain/closing/net (`leases.ts:1168-1188`). |
| Ledger/NAV | cash debit, fees debit, land credit, gain credit. |
| Source symbol | `parcel-transfers.ts#parcelSaleQuoteCents/#parcelCapitalGainCents`, `lender.ts#lienSaleGuard`. |
| Evidence class | source-verified. |

## Stage 12 — Profit, invariants and repeatability

**Result: not established.** Source-derived arithmetic:

- Purchase total = 42,432,000¢ vs opening cash 10,000,000¢ → cash purchase
  impossible (`scenario.ts:83`, `leases.ts:816-830`).
- Financed down payment floor = 8,486,400¢ (fits cash), but the ledger/term-loan
  invariant fails on the next tick (`invariants.ts:1158-1165`).
- Rent path reserve ≈ 17,805¢/ac → ≈ 1,424,400¢/yr for 80 ac, versus catalog
  28,000¢/ac (2,240,000¢/yr).
- Immediate NAV mark on a won sale lot can exceed the price paid (RB-04).
- A second season cannot be shown durable while the financed debt persists
  after sale.

Technical support: **partial**. Economic viability: **not established**; the
parcel is capital-intensive and only reachable through a defective financing
path in year 1.

| Gate | Evidence |
| --- | --- |
| Public tool/schema | buy/sell/lease/auction; `assertStateInvariants`. |
| Registration/availability | as stages 2–3, 9. |
| Handler | as stages 2–3, 9. |
| Engine mutation | as stages 2–3, 9. |
| Scheduler/Night | rent, renewal, drainage. |
| Persisted state/invariant | `assertStateInvariants` (`invariants.ts:117-160`). |
| Observation/alert | NAV breakdown (`scoring.ts`). |
| Ledger/NAV | `computeNav`/`computeDetailedNav`. |
| Source symbol | `state/invariants.ts#assertStateInvariants`, `scoring.ts#computeNav`. |
| Evidence class | source-verified (defects); profitability unproven. |
