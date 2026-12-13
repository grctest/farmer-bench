# Stage 12 - Profit and repeatability

Verdict: **Not established.** No fixed-seed measurement was performed.

## Evidence matrix

| Claim | Evidence | Class |
|---|---|---|
| Purchase cost = catalog price + options | `registry/machinery.ts:909-915` | source-verified |
| Financing adds interest over the term | `dealerFinancingTerms`; `accrueTermLoanInterest` in Night | source-verified |
| Auction costs are commission 3% + transport 15,000c | `machinery.ts:1890-1905` | source-verified |
| Relist costs 7,500c | `AUCTION_RELIST_COST_CENTS` | source-verified |
| Machine value enters NAV | machinery bucket in `computeNav` | source-verified |
| A second cycle can quote again | deterministic quote from catalog and seed | source-verified |
| One seed would not establish profitability | prompt requirement; no run | historical |

## What would be needed

A fixed-seed season buying one new tier under a lead time, one used machine, one repair and one auction relist, recording price, options, kit, interest, fees and NAV change. No run was performed.

## Notes

- Technically the loop is repeatable; economically, machine value versus total cost was not measured.
