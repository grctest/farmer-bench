# Stage 6 — Caller price

**Works (source-verified).** `sell_product` / `sellFinishedGoodLot` take price from `finishedGoodPriceCentsPerKg(product)` (`markets.ts:125`). Caller-supplied price keys are collected into `ignoredArgs` at `markets.ts:691-699` together with `FINISHED_GOOD_PRICE_ARGS` and `IGNORED_SALE_PRICE_ARGS`; the sale posts the catalog price through `sellSpotLot` (`:181-189`). `EXPIRED_PRODUCT` is a registered tool code (`src/farmbench/tools/tool-codes.ts:236`) so the rejection is machine-readable.

**Broken / missing.** No caller-price defect. The spoilage posting is cash-neutral by design: a blocked sale returns the original state with a code, so no ledger entry mints money.

**Fix.** None.

Grounding: `lat.md/marketing-channels.md`, `lat.md/error-model.md`, `lat.md/invariants.md`.
