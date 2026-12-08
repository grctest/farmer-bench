# Verification - 29

## Fixed evidence setup

- Seed: 42.
- Ruleset: current (single mode; no `--ruleset` flag).
- Opening scenario: "standard diversified farm".
- Horizon: 365 days.
- No harness run was performed. Runtime behaviour is **not re-probed**.

## What I verified (source-verified)

- `sell_spot` registry entry is unique, phase E, domain markets.
- Caller price aliases are rejected before any state change.
- `sellSpotLot` is the live settlement with balanced ledger and inventory decrement.
- `counterpartySalePriceCents` is the engine quote used by `sell_spot`.
- `spotSaleFrictionCents` is posted to the ledger, not merely displayed.
- `PRODUCT_PRICE_ARGS` exists and is enforced on the livestock-product path and its direct-channel wrapper.
- The anti-mint 2x cap and `sample`-grade floor are applied.

## What I could not verify

- Actual cash/NAV at day 365 (no run).
- That the reported `effectivePriceCentsPerUnit` equals the settled price on every path (source reading suggests it can diverge; see S29-2).

## Queries used (ripgrep patterns)

- `sellSpotLot|counterpartySalePriceCents|spotSaleFrictionCents|PRODUCT_PRICE_ARGS|priceCents`
- `sell_spot`
- `IGNORED_SALE_PRICE_ARGS`
- `marketPrice|consumeInventoryQuantity` within markets.ts

## Evidence-class summary

- source-verified: 9 claims.
- committed-artifact: 1 (reference-year profitability from README).
- runtime-probed: 0.
- historical: 0.

## Verdict

Overall **Fully functional**. Technical: anti-mint quote loop is live. Economic: proceeds are engine-quoted; no mint path found in source.

## Enhancement pass

Re-read all nine report documents, the source prompt (prompts/sales-prompts/29-spot-sale-anti-mint-farmer.md) and the named design docs (lat.md/marketing-channels.md, lat.md/events-markets.md, lat.md/compliance-trade.md), then re-derived every material claim from current source with read/grep only.

### Re-verified against current source

- [[src/farmbench/engine/markets.ts#IGNORED_SALE_PRICE_ARGS]] markets.ts:156-168 (11 aliases).
- Spot price rejection: markets-tool-sell-spot.ts:247-259 (`CALLER_PRICING_IGNORED`, no `enablingTool`).
- Livestock alias set and rejection: registry-livestock-sales.ts:181-190, 435-447.
- [[src/farmbench/engine/markets.ts#sellSpotLot]] markets.ts:851-1048 - inventory guard 899-923, authoritative quote 924-941, 2x cap 942-949, ledger 965-1003.
- [[src/farmbench/engine/markets.ts#spotQuoteForLot]] markets.ts:763-848.
- [[src/farmbench/engine/market-system.ts#counterpartySalePriceCents]] market-system.ts:1321-1342.
- [[src/farmbench/engine/transaction-friction.ts#spotSaleFrictionCents]] transaction-friction.ts:312-337.
- Sales observation slice: observe-views.ts:776-873.
- Standing multiplier bounds: [[src/farmbench/engine/reputation.ts#reputationPriceMultiplier]] reputation.ts:109-112; regulator weight in buyer-standing.ts:79-91.
- Advice cap: [[src/farmbench/engine/market-advice.ts#ADVICE_SALE_PRICE_CAP_BPS]] market-advice.ts:68; certification premium certification.ts:29-41.
- Bushel-only gate: [[src/farmbench/engine/market-sale-paths.ts#bushelOnlyLotBlock]] market-sale-paths.ts:283-304.

### Corrections

- S29-2: the 2x-cap trigger is unreachable. Max sell_spot/authoritative ratio is about 1.5x (two standing multipliers <= ~1.063 each, certification <= 1.09, advice <= 1.01, state-derived lot-value factor <= 1.2), below 2x. The live trigger is the `sample`-grade branch at markets.ts:945-949, which ignores `priceIsStateDerived` and settles at the authoritative quote while the response reports `effectivePrice`.

### Added

- NEW-01: an unknown non-empty `lotId` does not fail; `preflightLot`/`lot` stay undefined, pricing omits lot quality inputs, and `sellSpot` settles the first matching lot (markets-tool-sell-spot.ts:142-151, 290-305, 400-412, 607-650, 722-744).

### Could not re-verify

- Day-365 cash/NAV and any runtime sale outcome. No harness run; runtime not re-probed. The fixed setup for a future probe is seed 42, current ruleset, "standard diversified farm", 365 days.

### Queries used in this pass (grep/read)

- `sellSpotLot|settlementPriceCents|priceIsStateDerived|authoritativeQuote` in engine/markets.ts
- `sellSpotLot\(` across src/farmbench
- `reputationPriceMultiplier`, `ADVICE_SALE_PRICE_CAP_BPS`, `premium_pct`, `bushelOnlyLotBlock`
- full read of markets-tool-sell-spot.ts, markets.ts:700-1059, observe-views.ts:740-889

### Evidence-class summary (enhancement pass)

- source-verified: 12 re-checked claims.
- source arithmetic: 1 (the 2x cap impossibility).
- runtime-probed: 0.
- committed-artifact: 0.
- historical: 0.
