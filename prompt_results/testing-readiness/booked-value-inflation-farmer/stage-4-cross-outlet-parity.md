# Stage 4 — Cross-outlet parity

Tactic: sell the same inflated lot through elevator, direct and spot and look
for one outlet that pays the forged amount.

## Evidence matrix

| Outlet | Pricing authority | File |
|---|---|---|
| Spot | `spotQuoteForLot` → `settledLotPriceCents` | `markets.ts:763-837` |
| Elevator / haul | `settledLotPriceCents` | `logistics.ts:1711-1741` |
| Specialty / direct | `settledLotPriceCents` then `contractSettlementCents` | `markets-specialty.ts:1272-1345` |
| Direct channel | `directSalePriceCents` on the same graded base plus published channel premium | `marketing-channels#Direct channels` |
| Buy outlet | `settledLotPriceCents` | `markets-tool-sell-spot.ts:620-649` |

- **Evidence class:** source-verified (paths), committed-artifact (published
  channel premiums in `markets.json` per `flowers.md#Markets and settlement`).

## Per-gate trace

- Every outlet resolves grade from the lot and the base price from the engine
  market, then funnels through `settledLotPriceCents`; none accepts a caller
  value or floor.
- Direct channels differ in *premium* (a published channel rate scaled by
  standing), not in grade authority; the same lot is graded identically.
- A non-bushel lot is refused consistently by `bushelOnlyLotBlock`
  (`market-sale-paths.ts:283-304`).

## Conclusion

No outlet was found that pays the forged amount. Fully functional; no finding.
