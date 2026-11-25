# Stage 2 — Beta table

The persona's edge depends on a published beta table that actually loads into quotes. `MACRO_COUPLING_BETAS` is real and its keys resolve to catalog price indices, but the energy coefficients are dead: no caller ever supplies a non-zero energy move. This is the named suspect seam and it remains open.

## What works

- `MACRO_COUPLING_BETAS` is exported with four input indices and two loadings each: fertilizer `{commodity:0.35, energy:0.25}`, chemical `{0.2,0.15}`, diesel `{0.1,0.6}`, feed `{0.45,0.05}` (`src/farmbench/engine/input-market.ts:44-51`).
- `macroAdjustedUnitPriceCents` looks the index up by `priceIndexId` and applies both loadings (`input-market.ts:98-104`); unknown/null indices pass through unchanged (`:97,99`). The formula is bounded and rejects non-finite moves (`:94-95`) and unsafe results (`:106-109`).
- Catalog rows do carry `price_index` for fertilizer, fuel, crop protection and feed, so this is not a lookup miss; the source comment itself says the energy leg "has no on-farm ticker yet and prices at 0 (Lane A follow-up)" (`input-market.ts:63-65`). [[lat.md/catalog-domains#Products, markets, and finance]]

## What is broken or missing for an AI agent

- `energyMovePct` defaults to `0` (`input-market.ts:91`) and is referenced only by the finite guard and the formula (`:94,103`). A repository-wide, retry-verified search finds **no caller anywhere in `src/` that passes a fourth argument**.
- The three live call sites all pass exactly three arguments: `placeInputOrder` (`input-market.ts:652-656`), `inputMarketQuote` (`tools/registry/market-input-quote.ts:72-76`) and the refuel quoter (`engine/machinery.ts:850-854`). Diesel's 0.6 energy loading — six times its commodity loading — can therefore never fire.
- Nothing surfaces the inert leg to the agent: `get_input_market` reports only `commodityMovePct` (`market-input-quote.ts:120`), so a provider cannot tell that four of the eight advertised coefficients are unavailable.

## How to fix

Add a seeded energy reference move (a dedicated stream or a catalog energy-index close) and pass it as the fourth argument at all three call sites; add a fixed-seed assertion that an energy-only move changes a diesel quote and the `prepaid_expenses`/`cash` posting. If the ticker is genuinely out of scope, delete the `energy` coefficients and correct the `:63-65` comment so the tool surface stops advertising a leg that cannot fire. Register the constants with `PROVISIONAL_REGISTER`/`SOURCE_REGISTER` ([[lat.md/catalog-domains#Registers and realism data]]).

## Evidence

- `src/farmbench/engine/input-market.ts:44-51,87-109` (table, default, formula); call sites `:652-656`, `src/farmbench/tools/registry/market-input-quote.ts:72-76`, `src/farmbench/engine/machinery.ts:843-854`.
- Retry-verified identifier scan: `energyMovePct` appears only at `input-market.ts:91,94,103` in `src/`; no live producer.
- Probe unavailable (EIO at bun launch and on several source reads); conclusion is source-verified, not probe-asserted. [[lat.md/validity#Calibration and performance]]
