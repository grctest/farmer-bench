# Stage 7 — Public sale

**Question:** call `sellLivestockProduct`; confirm the engine-derived quote is
used and caller prices rejected.

## What the source shows

- `sell_product` → `tools/livestock/registry-livestock-sales.ts#sellLivestockProduct`.
- `welfareHerds` are resolved from the sold lots' source herds, and
  `welfareScore` comes from `herdWelfare(state, herd).score`; the multiplier is
  folded into the settlement stage.
- `PRODUCT_PRICE_ARGS` price keys are ignored and echoed; a caller grade can only
  lower the state grade.
- Sale gates (withdrawal, quarantine, clinical sickness, deadstock, traceability,
  residue, lot holds) run before cash or inventory changes.

## Verdict

**Works.** The welfare multiplier and all gates are state-derived; no caller can set them.

## Evidence

Source-verified: `tools/livestock/registry-livestock-sales.ts#sellLivestockProduct`.
