# Stage: accepted-price band enforcement

`negotiatedSalePriceWithinBand` must accept only 0.5×–2× the engine mark.
Docs: `lat.md/enterprise-economics.md#Options and negotiation`,
`lat.md/error-model.md#Tool result codes`.

## Evidence matrix

| Gate | Outcome | Evidence |
| --- | --- | --- |
| Exposed | pass | `settle_negotiated_sale` (`advanced-systems.ts:558`) |
| Reachable | pass | negotiation domain entries |
| Executed | pass | band check at `advanced-systems.ts:625` |
| Effective | pass | `price >= 0.5*mark` and `price <= 2*mark` (`src/farmbench/engine/negotiation.ts:116-127`) |
| Observable/recoverable | pass | rejection returns agreed, mark and reason (`advanced-systems.ts:626-636`) |
| Settled/durable | pass | rejection returns unchanged state; no sale posts |
| Repeatable/economical | pass | price is the accepted offer, caller `priceCents` ignored (`:637`) |

## Per-stage trace

- Mark: `marketPrice` or lot unit value (`advanced-systems.ts:621-624`).
- Agreed price: from the accepted session only (`negotiation.ts:472-491`).
- 0.1× / 10× offers: rejected here even if a session somehow accepted them.
- Code: generic `VALIDATION_ERROR` with `reason: 'agreed price is outside the
  published engine-mark band'`; a more specific `PRICE_OUT_OF_BAND`
  (`src/farmbench/tools/tool-codes.ts:373`) exists but is not used (Low).

## Evidence class

source-verified. Runtime "not re-probed".
