# Gate 8 - Valued and refused correctly

| Trace field | Evidence |
|---|---|
| Public tool/action | `sell_spot`, `settle_elevator`, `sell_direct`; `sell_machine`, auction |
| Engine | `market-sale-paths.ts#settledLotPriceCents` (payable = lower of booked value and engine quote), `drying.ts#effectiveGradeForLot`, `crop-quality.ts#cropQualityRefusal`, `machinery.ts#machineSaleQuoteCents`. |
| Persisted gate truth | lot grade/moisture/contamination, seed-lot provenance, machine condition. |
| Caller labels | ignored/echoed (`IGNORED_SALE_PRICE_ARGS`). |
| Buyer refusal | `CROP_QUALITY_REFUSED_CODE`, `UNSOUND_LOT`, bin/pest gates. |
| Ledger/NAV | one settlement. |
| Exact source symbol | `market-sale-paths.ts#settledLotPriceCents` |
| Evidence class | source-verified |

**Verdict: PASS.** A thin stand or contaminated lot cannot be relabelled to a premium; the same persisted truth prices every outlet.
