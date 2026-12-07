# hill_quarter_160 — stages 11–12

Setup: seed 42, current ruleset, "standard diversified farm", 365 days.
Runtime not re-probed.

## Stage 11 — Sale, capital gain and lien

**Result: partially functional.** `sell_land` enforces the lien guard
(`lienSaleGuard`/`SALE_REQUIRES_LIEN_RELEASE`, `enablingTool: release_lien`) and
a no-growing-stand precondition (`leases.ts:1008-1066`). Quote/basis/closing/net
cash are engine-derived (`parcel-transfers.ts:94-154`), and the parcel/fields are
removed so it cannot be sold twice (`leases.ts:1153-1167`);
`computeDetailedNav` exists (`scoring.ts:1647-1662`).

Defects:

- Sale does not retire `term_loan`/`finance.termLoans`; only the parcel with
  `mortgageBalanceCents` is removed (`leases.ts:1153-1167`). For any financed
  hill purchase the debt outlives the asset (finding HQ-01).
- Basis is re-derived from catalog price instead of the recorded basis
  (`leases.ts:1077-1103` vs `888-892`), misstating gain for auction-acquired
  parcels (finding HQ-07).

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

**Result: not established; purchase not reachable at opening.** Source-derived
arithmetic:

- Purchase total 55,488,000¢ vs opening cash 10,000,000¢; the LTV floor down
  payment 11,097,600¢ also exceeds cash (`scenario.ts:83`,
  `parcel-transfers.ts:63-90`, `leases.ts:816-848`). Year-1 purchase requires
  accumulating cash first.
- Once purchased with financing, the ledger/term-loan invariant fails
  (`invariants.ts:1158-1165`).
- Rent path reserve ≈ 8,922¢/ac → ≈1,427,520¢/yr for 160 ac, versus catalog
  28,000¢/ac (4,480,000¢/yr).
- C ground carries the highest slope (6%) and therefore the highest
  erosion/runoff losses, which erode the very soil quality the parcel's NAV
  depends on.
- A second season cannot be shown durable while financed debt persists after
  sale.

Technical support: **partial**. Economic viability: **not established**; the
parcel is the least affordable of the three and its soil imposes the highest
maintenance burden.

| Gate | Evidence |
| --- | --- |
| Public tool/schema | buy/sell/lease/auction; `assertStateInvariants`. |
| Registration/availability | as stages 2–3, 9. |
| Handler | as stages 2–3, 9. |
| Engine mutation | as stages 2–3, 9. |
| Scheduler/Night | rent, renewal, drainage, erosion. |
| Persisted state/invariant | `assertStateInvariants` (`invariants.ts:117-160`). |
| Observation/alert | NAV breakdown (`scoring.ts`). |
| Ledger/NAV | `computeNav`/`computeDetailedNav`. |
| Source symbol | `state/invariants.ts#assertStateInvariants`, `scoring.ts#computeNav`. |
| Evidence class | source-verified (defects); profitability unproven. |
