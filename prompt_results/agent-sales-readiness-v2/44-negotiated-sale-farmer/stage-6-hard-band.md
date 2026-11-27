# Stage 6: Hard band

Does `negotiatedSalePriceWithinBand` reject an out-of-band or caller-supplied price?

## Design intent

lat.md/marketing-channels: agreed price must sit inside a published engine-mark band.

## Source-verified evidence

- `negotiatedSalePriceWithinBand` (`negotiation.ts:110-127`) bounds price to [0.5×mark, 2×mark] with `NEGOTIATED_SALE_MAX_PRICE_MULTIPLE = 2` and `MIN = 0.5`.
- `settle_negotiated_sale` computes `markCents` from `marketPrice(market, marketCrop(lot.productId))` or lot book value (`advanced-systems.ts:595-598`) and rejects with `VALIDATION_ERROR` before any sale (`:599-610`).
- The guard runs before `sellSpotLot` (`:625`) and before `recordBuyerSale` (`:637`), so no cash moves on rejection.

## Verdict

WORKS — out-of-band agreed prices are blocked before posting.

No stage-specific defect found; see `findings-and-fixes.md` for cross-cutting gaps.

---

Back to [README](README.md) · [Findings and fixes](findings-and-fixes.md)
