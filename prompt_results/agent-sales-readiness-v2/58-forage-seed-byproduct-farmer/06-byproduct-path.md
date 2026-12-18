# Stage 6 — Byproduct path

Question: is there a live byproduct sale, or does it no-op?

## What works

- Straw bedding is minted as a real kg lot at grain harvest
  (`src/farmbench/engine/crop-completion-harvest.ts:574-585`) and by `bale_straw`
  (`src/farmbench/engine/crop-operations.ts:2316-2345`); manure lots are minted in
  `src/farmbench/engine/manure-storage.ts:841`.
- The sale outlet is `sell_bulk_lot` (`src/farmbench/tools/registry/manure.ts:925-935`,
  handler `:55-170`): it accepts any kg inventory lot whose catalog product exists and is
  either category `feed` or priced per kg (`:101-115`), removes the lot value pro rata and
  posts cash (`:128-160`). `straw-bedding` is 12c/kg (`catalog/data/products/bedding.json`)
  and `manure` is 2c/kg (`catalog/data/products/livestock.json:195-201`), so both are
  sellable and settle.
- `byproductSaleGate` keeps genuinely unmountable lots out of the market: digestate is
  `NOT_SELLABLE` and points at `apply_digestate` (`diversified-enterprises.ts:310-317`).

## What is broken for an AI agent

- **The straw-income once guard is never armed.** `strawIncomeOnceKey` and
  `strawIncomeAlreadyPosted` (`src/farmbench/engine/market-sale-paths.ts:249-257`) have no
  callers, and the inline guard at `:642` reads `incomePostedStamp === STRAW_INCOME_POST_KEY`
  while every minting site writes `incomePostedStamp: null`
  (`crop-completion-harvest.ts:582`, `crop-operations.ts:2342`, `crop-zone-commit.ts:1200`).
  No writer ever stamps the key, so the double-income guard is dead code by construction.
- `sell_bulk_lot` pays the flat catalog base price, ignoring lot quality, RFV or spoilage,
  so straw and manure realize the same cents/kg however they were produced.

## Fix

- Either stamp `incomePostedStamp: STRAW_INCOME_POST_KEY` when the straw income is posted
  and delete the unused helpers, or remove the guard and the constant if it is obsolete.
- Document (or price) the quality-blind bulk price in the tool description.

Evidence: source-verified (`manure.ts`, `market-sale-paths.ts`, harvest/storage minters,
catalog JSON).
