# Stage 6 — Hard band

The suspected dead seam — `negotiatedSalePriceWithinBand` being advisory while `settle_negotiated_sale` accepts a caller-supplied price — does **not** hold in the shipped tree. The guard has a live production caller at the settlement choke point and blocks the whole sale before any ledger posting, and the caller's `priceCents` is recorded only as `ignoredPriceCents`. The band is real, observable in the rejection data, and regression-tested.

## What works

- `negotiatedSalePriceWithinBand(markCents, priceCents)` requires a finite positive mark and a positive safe-integer price, then bounds the price to `[max(1, floor(mark × 0.5)), ceil(mark × 2)]` via `NEGOTIATED_SALE_MIN_PRICE_MULTIPLE = 0.5` and `NEGOTIATED_SALE_MAX_PRICE_MULTIPLE = 2` (`src/farmbench/engine/negotiation.ts:52-69`). [[lat.md/validity#Publication gates]]
- It is imported and called by the settlement tool (`src/farmbench/tools/registry/advanced-systems.ts:34,516-527`); an out-of-band agreed price returns `VALIDATION_ERROR` with `agreedPriceCents`, `marketMarkCents` and a reason **before** `sellSpotLot` is reached, so no lot is consumed and no cash moves. [[lat.md/events-markets#Markets and prices]]
- The caller's price is inert: `callerPriceCents` is read at `:528` and only echoed as `ignoredPriceCents` at `:566-568`, while `sellSpotLot` receives `agreedPriceCents` at `:534`. The Wave C test confirms `priceCents: 1` is ignored (`tests/unit/tools/wave-c-coop.test.ts:91-103`); the CH-12 test injects a state accepted at `50_000` cents and confirms `VALIDATION_ERROR` with the lot untouched (`tests/unit/tools/wave-b-coop-hedging-fixes.test.ts:76-108`).
- The engine mark itself is caller-resistant at open: a caller `fairPriceCents` is only a bounded fallback (capped at `1_000_000`) and is reported in `ignoredArgs` (`advanced-systems.ts:64-65,287-317`). [[lat.md/enterprise-economics#Options and negotiation]]

## What is broken or missing for an AI agent

- The band is only revealed *after* a failed settlement; `open_negotiation` and `make_negotiation_offer` do not tell the agent the accepted price window, so a lowball accepted offer can still fail at the final step (`:516-527`). The agent must infer the mark and the ±2×/0.5× bounds from documentation or failure data.
- The band constants are module-private (`negotiation.ts:53-55`) and not published through any read tool or catalog, so no observation exposes the rule an agent is expected to respect.
- The band applies only to `settle_negotiated_sale`; offers inside a session are never pre-checked, so a player can spend the whole round budget on prices that will later be rejected (stage 4).

## How to fix

- Return `minSettlementPriceCents` and `maxSettlementPriceCents` from `open_negotiation` data (`advanced-systems.ts:337-356`), computed from the same mark/band used at `:512-527`, so the agent can plan an acceptable offer up front.
- Export the band multiples as a named published constant and surface them in `get_negotiation_status` data (`advanced-systems.ts:98-122`) rather than keeping them module-private (`negotiation.ts:53-55`).
- Reuse the guard at `make_negotiation_offer` (`advanced-systems.ts:406-415`) as an early domain rejection with `enablingTool: 'make_negotiation_offer'`, keeping the settlement check as the final choke.

## Evidence

Source-verified: `negotiation.ts:52-69`; `advanced-systems.ts:34,64-65,287-317,337-356,406-415,512-527,528,558-572`; `tests/unit/tools/wave-c-coop.test.ts:91-103`; `tests/unit/tools/wave-b-coop-hedging-fixes.test.ts:47-108`. [[lat.md/validity#Publication gates]] [[lat.md/events-markets#Markets and prices]]. Probe note: the band rejection is proven by committed unit regressions and source, not by the single `--seed 1` noop probe (folder README).
