# Stage 6 — Signal-to-sale — advice-rumour-price-signal farmer

**Status: PARTIAL — a fresh price signal moves cash; other topics and rumours do not.**

## What works
- `sellSpotToolEntries` resolves only a persisted `signalRef` through `adviceSaleDecision` (`engine/market-advice.ts:400-423`), rejecting `UNKNOWN_ID`/`STALE_ADVICE` before cash moves, then applies `adviceSalePriceMultiplier` to the engine quote (`tools/registry/markets-tool-sell-spot.ts:568-575`). (**source-verified**)
- The cap is `ADVICE_SALE_PRICE_CAP_BPS = 100` (1%); non-price topics return multiplier 1, so a yield or basis read cannot forge a sale price. The applied signal is echoed in the ledger memo via `adviceSaleMemo`. (**source-verified**)
- Design anchor: `lat.md/marketing-channels.md#Marketing channels#Advice-led spot decisions` (paid signals are bounded decision inputs, not memo labels). (**source-verified**)

## Broken / missing
- Only `topic === 'price'` reaches settlement; basis/HTA/options/supply-shock/buyer-reputation reads remain advisory even though they are paid. (**source-verified**)
- Rumours have no bridge at all (stage 4). (**source-verified**)

## Fix
- Add bounded per-topic bridges or relabel those paid reads advisory-only in the tool description and `lat.md`; do not widen the 1% cap without calibration.

## Evidence
- `engine/market-advice.ts#adviceSaleDecision`, `#adviceSalePriceMultiplier`, `#ADVICE_SALE_PRICE_CAP_BPS`; `tools/registry/markets-tool-sell-spot.ts#sellSpotToolEntries`.
