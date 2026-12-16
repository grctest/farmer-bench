# Stage 7 — Milk and block

**Question:** check `milkAndBlock`; are both products real saleable outputs with
settled value?

## What the source shows

- `src/farmbench/engine/dairy-operations.ts#milkAndBlock` is the unified milking gate:
  it returns milk kg and block reasons for withdrawal, warm tank, high SCC or
  disease. It is called by the milking path (`registry-livestock.ts`) and the
  sale path (`registry-livestock-sales.ts`) so collection and sale agree.
- Milk becomes a saleable lot with persisted fat/protein/SCC/grade/net
  multiplier, sold by `sell_product`.
- Blocked milk is not destroyed silently: `createDairyProductSpill`/cleanup and
  tank dump paths book disposal, and a positive antibiotic screen rejects the
  sale.
- Dairy cull/processing is a separate outlet (cull settlement in
  `livestock-processing.ts`), so "block" for milk does not block cull proceeds.

## Verdict

**Works.** Milk is a real settled output gated by one shared block; cull value is a separate, correctly priced outlet.

## Evidence

Source-verified: `engine/dairy-operations.ts#milkAndBlock`,
`tools/livestock/registry-livestock.ts`, `tools/livestock/registry-livestock-sales.ts`.
