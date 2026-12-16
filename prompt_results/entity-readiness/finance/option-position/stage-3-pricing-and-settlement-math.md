# Stage 3 — Pricing and settlement math (option)

Verdict: **Fully functional**. Evidence class: **source-verified**.

| Gate | Evidence | Result |
|---|---|---|
| Premium from underlying | `#quoteOptionPremiumCents` = intrinsic at the engine close + sqrt-of-time value, floored by the catalog percentage | Pass |
| Integer cents | `Math.round` throughout; premium total = per-unit × quantity | Pass |
| Bounded inputs | Non-finite/negative underlying and days rejected; strike bounded; quantity positive safe integer | Pass |
| Exercise decision | `#shouldExerciseOption` is long-only and compares the engine close with the strike | Pass |
| Settlement | `#settleOptionPosition` signs cash and lifetime realized; `#optionSettlementCashFlowCents` returns zero incremental cash on expiry (premium already posted) and releases short margin | Pass |
| No caller mark | The mark always comes from `marketPrice(market, underlying_crop_id)`; caller marks are not read | Pass |

Trace: `optionPremiumCentsPerUnit`, `openOptionPosition`, `optionMarkValueCents`, `settleOptionPosition`, `optionSettlementCashFlowCents`. No finding.
