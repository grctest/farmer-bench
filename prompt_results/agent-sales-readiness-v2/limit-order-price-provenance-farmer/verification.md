# Verification - limit-order price provenance

## Fixed evidence setup

- Seed: 42. Ruleset: current single mode. Scenario: "standard diversified farm". Horizon: 365 days.
- Runtime behaviour: **not re-probed**; no dispatcher probe was authorised.

## Verified in current source

- `place_limit_order` queues a `limit_order` item and moves no cash/inventory: `src/farmbench/tools/registry/markets.ts:339-397`.
- `settleLimitOrdersNight` is called at Night and fills against the engine spot quote: `src/farmbench/engine/market-system.ts:436-445`, `:1548-1717`.
- Fill settles through `sellSpotLot(..., 'cash')` and records buyer standing: `market-system.ts:1659-1689`.
- Due-year handling: `market-system.ts:1609-1612`; no `dueYearIndex` is written at placement.
- Lot selection fallback: `market-system.ts:1591-1600`.
- Base prices are catalog-overridden with provenance in a live run: `src/farmbench/engine/scenario.ts:638-665`, `:776`; `src/farmbench/engine/markets.ts:414-454`.
- Fallback provenance and literals: `markets.ts:232-404`.
- Registers are live but do not contain base-price constants: `src/farmbench/catalog/provisional.ts:53`; `src/farmbench/catalog/source-register.ts:63`, `:1517+`.
- No stop-order surface: rg for `stop_order|place_stop|stopOrder|stop_loss` returned no files.

## Could not verify

- Any 365-day cash/NAV effect of a filled limit order (no probe).
- Live dispatcher reachability (registration and phase only).
- The reference baseline's treatment of the limit scenario (not re-run).

## Queries used (rg patterns)

`place_limit_order|PROVISIONAL_REGISTER|SOURCE_REGISTER|CONTRACT_FEE_BANDS`, `limit_order`, `stop_order|place_stop|stopOrder|stop_loss`, `cancel.*limit|limit.*cancel|cancel_order|cancelOrder`, `dueYearIndex`, `marketPriceProvenance|priceProvenance`.

## Evidence-class summary

- source-verified: all stages and F12-01..F12-06.
- committed-artifact: the scripted limit scenario (not rechecked numerically).
- runtime-probed: none.

## Overall verdict

**Partially functional.** Both named seams are only partly true: base prices are catalog-backed in a live run, and limit orders have a real Night fill that settles cash. The remaining gaps are order-year rollover, no cancel, ambiguous lot selection, and unregistered fallback provenance. The full-season economic result is **not verified**.

## Enhancement pass

- Re-verified from current source: `place_limit_order` (src/farmbench/tools/registry/markets.ts:339-397), `settleLimitOrdersNight` (src/farmbench/engine/market-system.ts:1548-1717), `limitOrderFillHandling` (:1373-1537), `BASE_PRICES_CENTS`/`DEFAULT_PRICE_PROFILES`/`MARKET_BASE_PRICE_FALLBACK_PROVENANCE` (src/farmbench/engine/markets.ts:232-404, `createMarketState` :414-454), catalog base-price assembly (src/farmbench/engine/scenario.ts:638-665), the scripted limit scenario (src/farmbench/runner/scripted.ts:1107-1114).
- Corrected: F12-03's "typo'd product" example - the `saleable[0]` fallback only runs when `productId` is absent (`market-system.ts:1595-1600`).
- New: NEW-01 (scheduled-id collision from `SCHED-${length+1}`) and NEW-02 (partial fill retires the remainder), both source-verified.
- Could not verify: any 365-day cash/NAV outcome (no dispatcher probe authorized; runtime not re-probed).
- Queries used: grep for `place_limit_order`, `settleLimitOrdersNight|limitOrderFillHandling|dueYearIndex|LIMIT_ORDER`, `BASE_PRICES_CENTS|DEFAULT_PRICE_PROFILES|MARKET_BASE_PRICE_FALLBACK_PROVENANCE|marketPriceProvenance`, `cancel.*limit|limit.*cancel|cancel_order`, `stop_order|place_stop|stopOrder|stop_loss`; reads of the listed files.
- Evidence-class summary: source-verified for all re-checked claims; committed-artifact for the scripted scenario; runtime-probed none.
