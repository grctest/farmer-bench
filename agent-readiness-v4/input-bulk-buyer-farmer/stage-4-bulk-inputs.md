# Stage 4 — Bulk inputs (v4, seed 1)

**Works.** `order_input` reaches `placeInputOrder` (`src/farmbench/engine/input-market.ts`): real macro-adjusted quotes, honest partial fills, forward delivery, ledger settlement, and `pendingInputs`. Co-op bulk tiers (4/7/10% at 10/25/50 units) apply and settle into inventory lots. Product, quantity, and timing arguments remain expressible through `src/farmbench/tools/registry/inputs.ts#inputsToolEntries`.

**Broken.** F-07: `src/farmbench/catalog/data/products/manifest.json` still grants `bulk_discounts` only to `coop_standard`; `chemical_dealer` and `fuel_terminal` have none. F-08: tier thresholds (10/25/50) are trivial against `INPUT_STOCK_CAPS` (`input-market.ts:239`, up to 20,000,000 at `:544`), so caps never bind and routine orders cannot expose a real cap.

**Agent impact.** The CRUD pipeline is complete; the arbitrage surface (which suppliers offer tiers, where the cap actually constrains) is missing. Both items unchanged from v3. Source-verified, runtime not re-probed.
