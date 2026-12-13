# Stage 6 - Payroll analogue: prices, terms and settlement

Stage verdict: **Fully functional** technically.

Standing-derived prices are computed once by the handler, cash settles through the ledger, and no caller can override the price.

## Trace

| Concern | Evidence (source-verified) |
|---|---|
| Standing price | `communityStandingMultiplier` / `communityTermsMultiplier` (community.ts:141-153); applied in `neighbourPriceCents` (registry/community.ts:171-181). |
| Grain sale price | `spotQuoteForLot` grade-adjusted quote times the standing multiplier (registry/community.ts:985-1000). |
| Settlement | `applyCashLedger` posts a balanced entry (registry/community.ts:183-200); buys debit cash and credit the expense account, sells credit cash; grain sales route through `sellSpotLot`.
| No caller override | No `priceCents` input is read for the neighbour trade; `feeCents` is ignored on equipment share and echoed (`ignoredArgs`, registry/community.ts:1215-1225). |
| Complaint worsens terms | Standing loss lowers the multiplier (stage 3, 7). |

## Findings

None.
