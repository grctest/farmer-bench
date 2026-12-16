# Stage 6 — Value-added sales

**Verdict: fully functional.** Finished lots sell through guarded outlets at engine prices, with spoilage and traceability gates and caller prices ignored.

## Evidence matrix

| Gate | Result | Evidence | Class |
|---|---|---|---|
| Exposed | pass | `sell_direct`, `sell_product` (`marketsToolEntries`, `marketChannelsToolEntries`) | source-verified |
| Reachable | pass | finished lot, channel capacity, standing | source-verified |
| Executed | pass | `finishedGoodSaleGate` (`value-added-processing.ts:625`), `finishedGoodPriceCentsPerKg` (206), `settledLotPriceCents` (`market-sale-paths.ts`) | source-verified |
| Effective | pass | `finishedGoodSaleBlock` and `traceabilityComplete` (`food-safety.ts`) refuse spoiled/untraceable goods; caller price ignored | source-verified |
| Observable | pass | gate code and enabling tool |
| Settled/durable | pass | cash once, inventory once |

## Trace

- Engine: `finishedGoodSaleGate` (625), `finishedGoodPriceCentsPerKg` (206), `finishedGoodSaleBlock` (`food-safety.ts`), `traceabilityComplete` (`food-safety.ts`), `settledLotPriceCents` (`market-sale-paths.ts`), `buyerStandingBlock` (`buyer-standing.ts`).
- Tools: `marketsToolEntries`, `marketChannelsToolEntries`.

## Notes

Both direct and spot outlets read the same finished-good gate, so a spoiled or untraceable lot is refused everywhere. AUD-03 is resolved: standing is checked before pricing.
