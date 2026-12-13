# Stage 12 - Profit and repeatability

Verdict: **Not established.** No fixed-seed measurement was performed.

## Evidence matrix

| Claim | Evidence | Class |
|---|---|---|
| Cost is 2,000c per paid read (0c if subscribed) | source row; `advisedVisitCostCents` | source-verified |
| Subscription is 18,000c per year | `info-subscriptions.ts:48-60` | source-verified |
| Accuracy edge over the free bulletin is 0.04 (0.82 vs 0.78) | source table | source-verified |
| Value comes from avoiding weather loss through frost/storm gates | `registry-work-orders.ts` | source-verified |
| A second read works with a new freshness clock | request key includes day | source-verified |
| One seed would not establish profitability | prompt requirement; no run | historical |

## What would be needed

A fixed-seed season comparing paid, bulletin and coffee sources on the same decisions, recording fees, avoided losses (frost/storm), and NAV. No run was performed.

## Notes

- Source arithmetic: at 2,000c per read, the service needs to avoid more than 2,000c of loss per read (or improve sale timing by more than that) to break even; a 4-point accuracy edge is small. This is a sketch, not a measured result.
