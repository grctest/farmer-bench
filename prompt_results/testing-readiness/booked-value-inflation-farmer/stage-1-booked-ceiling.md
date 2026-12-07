# Stage 1 — Booked-value ceiling

Tactic: set a lot's booked value far above the engine quote and expect the
difference in cash.

## Evidence matrix

| Field | Value |
|---|---|
| Authority | `settledLotPriceCents` (`market-sale-paths.ts:474-710`) |
| Ceiling | `Math.min(settledValueCentsPerUnit, gradeAdjustedMarketPriceCents)` (`market-sale-paths.ts:687-690`) |
| Zero quote | `basePriceCentsPerUnit === null || gradeAdjustedMarketPriceCents <= 0` returns `priceCentsPerUnit: 0` (`market-sale-paths.ts:597-613`) |
| State factor | The only above-quote branch is `stateDerivedValueFactor === true && settledValueFactor > 1`, capped at 1.2 (`market-sale-paths.ts:682-690`) |
| Factor writer | `settledValueFactor` is written by harvest completion (`crop-completion-harvest.ts:1254`), not by a caller |
| Source symbol | `market-sale-paths.ts#settledLotPriceCents` |
| Evidence class | source-verified |

## Per-gate trace

- **Exposed:** a lot carries `valueCents`, and several sale handlers forward it
  (`markets-specialty.ts:1274`, `logistics.ts:1711`, `markets-tool-sell-spot.ts:620`).
- **Reachable:** value is set by engine producers (harvest, processing, purchase),
  not by an agent argument.
- **Effective:** even a large booked value cannot lift payable above the graded
  quote; the ceiling is applied per unit before counterparty terms.
- **Settled/durable:** the returned `source` is `lot-value` or `market-grade`
  and the price is what the ledger posts.

## Conclusion

The ceiling holds. Fully functional; no finding.
