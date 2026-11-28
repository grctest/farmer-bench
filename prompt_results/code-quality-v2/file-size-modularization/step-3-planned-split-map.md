# Step 3 — Planned split map (proposed, not applied)

| Source | New modules | Symbols that move | Barrel re-export |
|---|---|---|---|
| `engine/observe-views.ts` (3521) | `observe-views/sales.ts`, `/weather.ts`, `/tail.ts` | `buildSalesObservationSlices` (`:601`) and its helpers; weather slice builders; `buildObservationTail` (`:2727`) | parent `observe-views.ts` re-exports all public names so `engine/observe.ts#buildObservation` callers are unchanged |
| `tools/registry/machinery.ts` (3164) | `registry/machinery-contractor.ts`, `-auction.ts`, `-configure.ts`, `-repair.ts` | per-group tool definitions including the `hire_contractor` invoke (`:2024`) | original module re-exports; `registry.ts#TOOL_REGISTRY` order unchanged |
| `engine/crop-completion.ts` (2823) | `crop-completion-harvest.ts` | `applyHarvestCompletion` (`:1438`) plus its pure outcome helpers | parent re-exports; keep draw address and posting order |

Constraints [source-verified]: preserve conditional spreads and `compareCodeUnits` ordering in observation slices; keep tool schemas, registry ordering, the `stones.damage` draw address and the three ledger postings unchanged; place shared primitives in existing leaf modules, never in a new dependency-bearing module.

`lat.md/code-quality-improvements.md:50` records module splits as not applied. [committed-artifact]
