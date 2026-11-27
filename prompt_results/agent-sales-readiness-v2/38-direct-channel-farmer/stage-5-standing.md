# Stage 5: Standing

Does `directStandingDelta` change observable standing and feed the next premium?

## Design intent

lat.md/marketing-channels#Direct channels: +2 on-time, -2 late, -8 unfulfilled, clamped 0..100.

## Source-verified evidence

- `directStandingDelta` (`direct-channels.ts:147-153`) is called with state-derived `directDeliveryOutcome` (`:167-196`) at `market-channels.ts:831-835` and `:1001-1005`; a caller `deliveredOnTime` cannot manufacture an on-time delivery.
- `clampStanding` (`:208-210`) bounds the value and the result is persisted into `counterpartyStanding[channelId]` (`:850-854`, `:1020-1024`) and recorded with `recordBuyerSale`.
- The next sale reads that score via `getBuyerStanding` (`market-channels.ts:728`) and re-prices through `directSalePriceCents` (`:928-932`), closing the feedback loop.

## Verdict

WORKS — standing is persisted, observable and re-prices the next sale.

No stage-specific defect found; see `findings-and-fixes.md` for cross-cutting gaps.

---

Back to [README](README.md) · [Findings and fixes](findings-and-fixes.md)
