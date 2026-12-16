# Stage 6 - Premium settlement

Verdict: **Partially functional** - bedding penalty is species-inconsistent. Evidence class: **source-verified**; runtime not re-probed.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | pass | `sell_product`, `process_livestock`, `cull_livestock`, `manage_livestock sell`, auction, `send_to_processing`, processor delivery each registered once. |
| Reachable | pass | Requires a gate-passing herd/product. |
| Executed | pass | `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate` runs before mutation at every outlet; `settledLotPriceCents` prices the lot from persisted quality. |
| Effective | **partial** | `welfarePremiumMultiplier` is applied on sale paths (`registry-livestock-sales.ts:1058`, `registry-livestock.ts:2783`, `markets.ts:2003`, processing `:1016`, `:1140`) and `farmMeetsWelfareStandard` gates certification (`certifications.ts:460`) and readouts - but it does not gate every outlet. Bedding health debit is applied to every species through `beddingStalenessPenaltyPerDay` in `advanceHerdForTick` (`livestock-tick.ts:567`) **and again** to poultry in `adjustedHealthPct` (`poultryBedding ? 0.25 : 0`, `:375-388`), so layers/broilers are charged twice for the same stale bedding while mammals are charged once. |
| Observable / recoverable | pass | Refusal names the gate; welfare band is visible in the report. |
| Settled / durable | pass | Cash vs receivable timing is explicit; head/inventory removed once. |
| Repeatable / economical | pass (technical) | Multiple sales per season. |

## Trace

- Tools as above.
- Engine: `livestockSaleGate`, `welfarePremiumMultiplier`, `farmMeetsWelfareStandard`, `processorDeliveryAcceptance`, `auctionSale`, `procedureAdjustedSaleCents`.
- Night caller: processing/auction settlement.
- Persisted state: herd head, welfare score.
- Observation/alert: welfare report.
- Ledger/NAV: cash/receivables.
- Exact symbols as above.

## Notes

WP-09 in findings-and-fixes.md. The `farmMeetsWelfareStandard` flag is a certification/readout gate, not a universal sale gate - the multiplier is the universal price path.
