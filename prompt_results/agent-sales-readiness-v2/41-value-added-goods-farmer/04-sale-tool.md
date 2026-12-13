# Stage 4 - Sale tool

Is `sellFinishedGoodLot` exposed, reachable and posted to cash through the
dispatcher?

## What works

- `sellFinishedGoodLot` is a private module function
  (`src/farmbench/tools/registry/markets.ts:156`) with one live caller: the
  public `sell_product` tool's finished-good branch (`markets.ts:915-950`).
  `sell_product` is a registered tool (`marketsToolEntries`, `markets.ts:52`).
- It settles through `sellSpotLot` with `settlementAccount: 'cash'`
  (`markets.ts:247-260`), then `recordBuyerSale(state, 'elevator', revenue)`
  (`markets.ts:261-266`) and re-derives cash from the ledger (`:262-270`).
- It applies the finished-good gate before settlement (`markets.ts:234-240`),
  the lien guard (`:218-221`) and batch/lot provenance checks (`:222-233`).
- The dispatcher routes `sell_product` through the same registry as every other
  tool (`src/farmbench/tools/registry.ts:172` spreads `marketChannelsToolEntries`;
  `marketsToolEntries` is part of the registry).

## What is broken or missing

- **No lot selector.** The helper takes the first inventory lot matching the
  product with quantity > 0 (`markets.ts:186-191`); the tool has no `lotId`
  argument for finished goods (`markets.ts:915-950`). If the first lot is
  expired, every sale of that product is refused until it is disposed (see
  `05-spoilage.md`).
- **No buyer standing in the price.** It blocks a blacklisted `elevator` buyer
  (`markets.ts:176-177`) but never applies `getBuyerStanding`'s price
  multiplier, while `sell_direct` (`market-channels.ts:1189-1193`) and other
  outlets do. The sale still *writes* reputation (`markets.ts:261`), so standing
  is one-way.
- **The refusal data drops the reason.** On failure `sell_product` returns only
  `{product, quantity}` (`markets.ts:935`), losing `enablingTool` and lot id.
- **`sellFinishedGoodLot` is not exported**, so no other module can reuse it
  (e.g. a future `sell_finished_good` tool or the direct path already duplicates
  the pricing logic at `market-channels.ts:873-891`).

## How to fix

1. Accept an optional `lotId` (or select the first non-expired lot) in the
   finished-good branch.
2. Pass `counterpartyScore: getBuyerStanding(state,'elevator').score` into the
   settlement path, or document that finished goods are standing-blind.
3. Return `lotId`, `code` and `enablingTool` on failure.
4. Export the helper and call it from `sell_direct` instead of duplicating the
   gate/price logic.
