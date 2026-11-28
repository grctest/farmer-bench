# Stage 7 — Tool and catalog wiring

**Stage verdict: works; grade-multiply twin is advisory for flowers.** **Evidence: source-verified.**

Intent: `lat.md/tool-catalog.md#Crop and animal expansion`.

- Probe command: `bun src/farmbench/cli.ts run --seed 1`; fixed seed 1.
- Observed ledger delta: none obtained (Bun absent); committed proxy delta 8,947c seed 3 (**committed-artifact**) uses the proxy lot rather than a catalog florist product row.
- Source symbols inspected: `engine/grade-discounts.ts:21-83` (catalog-equivalent table in code); `engine/market-sale-paths.ts#GRADE_MULTIPLIERS` (`:305-313`) and `#gradeMultiplier` (`:316-320`, livestock/apiary callers only); `engine/market-sale-paths.ts#qualityAdjustedPriceCents` (`:158`) is the flower caller; `tools/registry/market-channels.ts:335` (`sell_direct`).

The florist table is loaded and the sale tools are routed. `gradeMultiplier` is a parallel math helper for other product families (F-03).
