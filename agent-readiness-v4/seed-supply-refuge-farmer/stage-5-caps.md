# Stage 5 — Caps (v4, seed 1)

**Works (partially).** `src/farmbench/engine/input-market.ts#INPUT_STOCK_CAPS:239` is applied at `:544` (`const cap = INPUT_STOCK_CAPS[product.category] ?? Number.MAX_SAFE_INTEGER`), and a caller-supplied `supplierStockUnits` produces an honest partial fill.

**Broken (open by calibration).** F-07 is unchanged: `INPUT_STOCK_CAPS.seed` sits far above routine order sizes, so the cap never binds in a normal season; the only way to observe a partial fill is to fabricate a supplier-stock argument. Seed SKU prices remain a 1-cent provisional floor with `provenance.source:'estimate'`, and seed-count/population bands in `src/farmbench/catalog/seed-populations.ts` remain estimates.

**Agent impact.** Holding buffer stock inside caps is bookkeeping-real but has no binding constraint and no sourced economics. The published profitability floor is now enforced (`lat.md/agent-readiness.md`, CHANGELOG.md) and the reference baseline was regenerated, but seed-1 remains unprofitable; fixed-cost/yield calibration is still external-data work. Source-verified, runtime not re-probed.
