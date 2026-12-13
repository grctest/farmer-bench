# Stage 3 - Standing and effect

Question: do `DEFAULT_REPUTATION_SCORE`, `reputationBand`, `reputationPriceMultiplier`, `reputationTermsMultiplier` and `adjustReputation` change real price, terms or service fees from `input_supplier`'s persisted standing rather than a caller label?

## Verdict

Fully functional in mechanism, with a contract defect on the availability input (INS-03). Standing is persisted, banded and consumed by both the quote board and the purchase handler; no caller can supply a score, band or multiplier.

## Evidence matrix

| Check | Authority / exact symbol | Evidence class | Result |
| --- | --- | --- | --- |
| Neutral default | `reputation.ts#DEFAULT_REPUTATION_SCORE` = 50 (line 71) | source-verified | Pass |
| Bounds/banding | `reputation.ts#REPUTATION_MIN_SCORE`/`#MAX_SCORE` 0/100; `#reputationBand` 85/65/35/15 | source-verified | Pass |
| Price multiplier | `reputation.ts#reputationPriceMultiplier` = `0.95 + score/1000` (0.95..1.05; 1 at 50) | source-verified | Pass |
| Terms multiplier | `reputation.ts#reputationTermsMultiplier` = `0.9 + score/500` (0.9..1.1; 1 at 50) | source-verified | Pass |
| Service-fee multiplier | `reputation.ts#reputationServiceFeeMultiplier` = `2 - price` (1 at 50, 0.95 at 100, 1.05 at 0) | source-verified | Pass |
| Writer | `reputation.ts#adjustReputation` lines 208-261 (clamped, deterministic) | source-verified | Pass |
| Purchase price reads standing | `input-market.ts:686-689` -> `reputationServiceFeeMultiplier(supplierScore)` -> `priceMultiplier` on the quote | source-verified | Pass |
| Quote board reads standing | `market-input-quote.ts:76-81,132,192` | source-verified | Pass |
| Availability reads standing | `input-market.ts:687,692` passes `supplierScore / 100` into `inputAvailability` (lines 176-183, parameter named `reputation`, formula `0.8 + 0.2 * reputation`) | source-verified | **Contract defect - INS-03** |
| Caller cannot set standing | `order_input` handler reads only product/quantity/supplier/seed options; the closed provider schema rejects extra `score`/`band` keys | source-verified | Pass |
| Neutral is exactly neutral | score 50 -> price 1.0, service fee 1.0, availability 0.9 (documented as the published 0.9 factor, `input-market.ts:683-684`) | source-verified | Pass |

## Trace

Supplier standing is read from `input_supplier:<id>` (falling back to the legacy `input_supplier` key) and converted to two multipliers. The price side uses `reputationServiceFeeMultiplier`, so a trusted supplier (100) charges 5% less than neutral and a blacklisted one (0) charges 5% more. The availability side converts the 0..100 score to a fraction and computes `0.8 + 0.2 * fraction`: neutral 0.9, trusted 1.0, blacklisted 0.8. Both the read tool and the mutation use the same helper, so the board and the order agree.

The defect is the parameter contract: the function is named and documented as taking `reputation` ("the persisted score") but only behaves correctly for a 0..1 fraction. Today both call sites divide by 100, so behaviour is correct; a future caller passing the raw 50 would compute a 10.8x fill factor (capped today only by the `Math.min(quantity, ...)` at the order site, not at the quote site).

Terms (`reputationTermsMultiplier`) are not applied on the input-purchase path; the price/service-fee channel is the one live effect. That satisfies "price, terms or service fees".

## Findings

- **INS-03 (Low)** - `inputAvailability` takes a 0..1 fraction named `reputation`. See [findings-and-fixes.md](./findings-and-fixes.md#ins-03).
