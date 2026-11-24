# Stage 6 — Weaning (conception to weaning, v4)

Still absent — there is no weaning mechanic or weaned-head economy.

**Still broken (CW-02).** The seed-1 probe found no `wean_calves` tool in the public registry; a repo-wide search finds only EPD trait names and `weanWeightKg` growth constants (`src/farmbench/engine/livestock-growth.ts:43-115`). There is no weaned cohort state, no weaning-weight gate and no `weaned-calf` catalog product; sale paths (`cull_livestock`, `process_livestock`, `send_to_processing`, `sell_product`) still sell generic head at cull/meat value. `beef-calf` is now a published process product (`src/farmbench/tools/registry/animal-care.ts:816`; CW-12 PARTIAL), but it is not weaning-gated. `send_to_processing` still reads `headCount` rather than `head` (`src/farmbench/tools/registry/markets.ts:902`; CW-13).

**Fix.** Add `wean_calves`, a weaned-cohort seam, a weaned-head product with a premium over `cullValueCents`, and a `weightAtAgeKg` gate; add `head` → `headCount` to `TOOL_ARG_ALIASES`.
