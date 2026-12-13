# Stage 1 - Orientation

Question: do `buildObservation` and the market reads surface lot IDs, grade and the live buyer bid before any sale?

## Evidence chain

- Inventory lots are projected with id, product, quantity, unit, grade, moisture, value and storage (`src/farmbench/engine/observe.ts` inventory view; per-lot `residueTest` at `observe.ts:3022-3024`).
- Market prices come from `state.market` through `marketPrice` (`src/farmbench/engine/markets.ts:780-784` for crop id normalization), and the pre-sale lot quote is `spotQuoteForLot` (`markets.ts:852`), the same chain settlement uses.
- Buyer terms and standing before the sale: `getBuyerStanding` in the spot handler (`markets-tool-sell-spot.ts:325-326`), with the block and enabling tool on refusal (`:326-340`).
- Sale opportunities are in the observation's bounded opportunity slice (`observe.ts:643-697`), and input-schema fallbacks publish accepted extra args (`src/farmbench/tools/input-schema-fallbacks.ts:769-780`).

## What works

The agent can list saleable lots with grade/unit and read the engine quote and buyer standing before committing; the quote it reads is the same function settlement uses, so there is no parallel number to reconcile.

## What is broken or missing

- The live bid is a single per-crop market price; there is no order book or depth in the observation, so "live buyer bid" is a model price, not a bid ladder.
- Grade is a persisted lot fact but the observation does not show the grade-to-price haircut per lot; the agent must call the quote or sell to see it.

## Agent impact

Enough to decide what to sell; not enough to predict the exact ticket before calling the tool.

## Fix

Publish per-lot `quoteCentsPerUnit` and `gradeDiscountRate` in the inventory slice, sourced from `spotQuoteForLot`.
