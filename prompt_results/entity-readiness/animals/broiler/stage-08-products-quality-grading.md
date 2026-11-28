# Stage 8 — Products and quality grading

Verdict: partial. Evidence: source-verified.

Products are meat-chicken (catalog 130¢/lb, `live_sale_only` in the prompt) and manure. There is no daily NAV gain for a growing batch because `broiler.daily_product_units_per_head = 0` and sale cash is gated (B-F1 asks for a seeded assertion). Live weight converts to lb at sale through market outlets (`tools/registry/markets.ts:1294`, `tools/livestock/registry-livestock-depth.ts:563`), both calling `processorDeliveryAcceptance` (`livestock-processing.ts:738-781`) with state-derived grade (`:676-734`) and ignoring caller grade labels.

`meatChickenGrade` haircuts persist on the lot; a heat-stressed, diseased or withdrawn batch cannot ship as premium because `livestockSaleGate` blocks and grade ceilings drop on disease/health. Every outlet applies the same gate and grade table (`grade-discounts.ts`).
