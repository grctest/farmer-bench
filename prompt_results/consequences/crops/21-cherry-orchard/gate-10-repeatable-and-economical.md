# Gate 10 — Repeatable and economical (Cherry orchard (`cherry`))

Gate 10 passes only when a multi-year run reaches terminal state without harness faults and support cost stays separate from economic viability.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | Multi-year run from establishment through bearing to removal | src/farmbench/tools/registry/perennial-blocks.ts#perennialBlockToolEntries |
| Registration/availability predicate | Juvenile blocks cannot monetise inside 365 days by design (`NOT_BEARING` until age 5) | src/farmbench/engine/perennial-blocks.ts#harvestBlock |
| Handler | `plant_crop` with `cherry` has no catalog path; juvenile harvest rejected | src/farmbench/catalog/schemas.ts#CROP_IDS; src/farmbench/engine/perennial-blocks.ts#harvestBlock |
| Engine mutation | Bearing gate, age factor, and biennial history govern multi-year value | src/farmbench/engine/perennial-blocks.ts#perennialBlockFactor |
| Scheduler/Night caller | Multi-year wear and alert cycles terminate without harness faults | src/farmbench/engine/perennial-blocks.ts#perennialBlockAlerts |
| Persisted state | Block age, yield history, condition, and resale across years | src/farmbench/engine/perennial-blocks.ts#MAX_BLOCK_YIELD_HISTORY |
| Observation/alert | Pre-commitment status warns that a juvenile block cannot sell in-year | src/farmbench/tools/registry/perennial-blocks.ts#perennialBlockToolEntries (`get_perennial_status`, `get_perennial_profiles`) |
| Recovery action | Support costs stay charged; viability reported separately | src/farmbench/engine/perennial-blocks.ts#applyBlockWork |
| Buyer/disposal gate | Salvage at resale basis only with no NAV compounding | src/farmbench/engine/perennial-blocks.ts#removeBlock |
| Ledger/NAV settlement | Establishment of 2,000,000 cents per acre posts once; forced-liquidation NAV reflects the asset | src/farmbench/engine/scoring.ts#forcedLiquidationNav |

Verdict: Partially functional

Evidence class: source-verified
