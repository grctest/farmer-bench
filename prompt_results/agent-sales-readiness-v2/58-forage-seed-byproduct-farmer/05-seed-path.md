# Stage 5 — Seed path

Question: is seed buy-only, and is there any tool that sells seed?

## What works

- Seed is bought through `order_input`; the seed deposit is priced by
  `seedOrderDepositCents` (`src/farmbench/engine/input-market.ts:314-321`): 10% of the
  order total for `category === 'seed'`, zero otherwise, with the deposit charged inside
  the prepaid total and forfeited on cancellation. Its only caller is the order path at
  `:1011`.
- Seed is explicitly not a marketable lot: `byproductSaleGate`
  (`src/farmbench/engine/diversified-enterprises.ts:303-317`) returns `NOT_SELLABLE` with
  `enablingTool: 'order_input'` for every seed product id, and that gate is enforced on
  the Night limit path (`src/farmbench/engine/market-system.ts:1550-1560`).
- `SAVED_SEED_PRICE_SHARE = 0.3` (`input-market.ts:302`) makes farm-saved seed cheaper to
  order; it is a cost discount, not a sale.

## Assessment

No tool in the registry sells seed, and none is documented to. The "no seed revenue path"
half of the lens is therefore **confirmed by design, not a defect**: seed is an input lot
with a non-refundable deposit. The only agent-facing gap is discoverability: an agent
holding seed inventory gets a `NOT_SELLABLE` refusal naming `order_input`, which is the
right enabling tool but does not explain that the seed can be *planted* instead of sold.

## Fix

- When the refused lot is seed, name both remedies: `order_input` for buying and the
  planting work order for using it.

Evidence: source-verified (`input-market.ts`, `diversified-enterprises.ts`,
`market-system.ts`).
