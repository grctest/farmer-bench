# Stage 6 — Planting calendar: right, too early, too late

**Stage question:** Are the Sep 1 – Oct 5 window and the establishment gate real, is the final-planting logic coherent for a null-yield crop, and does a replant produce a new stand?

## Gate verdicts

| Gate | Verdict | Evidence class |
|------|---------|----------------|
| Exposed | Pass | source-verified |
| Reachable | Pass | source-verified |
| Executed | Pass | source-verified |
| Effective | Partial | source-verified |
| Observable & recoverable | Pass | source-verified |
| Settled & durable | Pass | source-verified |
| Repeatable & economical | Partial | source-verified |

## Evidence matrix

| Claim | Exact file:line / symbol | Evidence class | Verdict |
|-------|-------------------------|----------------|---------|
| Window Sep 1 – Oct 5 | `cover_mix.json` `planting.window`; `catalog/crops.ts:113` | source-verified | confirmed |
| No optimum | `cover_mix.json` `optimal_window:null` | source-verified | confirmed |
| Planting slopes | `timing-curves.ts:142-149` | source-verified | confirmed |
| Soil gate | `timing-curves.ts:142` (`minSoilTempC:4`) | source-verified | 4 °C vs 0 °C |
| Final planting day 278 | `timing-curves.ts:968-970` | source-verified | confirmed |
| `finalPlantingCoverage` / void factor | `timing-curves.ts:1018`, `:1032` | source-verified | confirmed |
| Null-yield crop still plants | `registry-work-order-planting.ts:662-665` | source-verified | confirmed |
| Replant work order | `registry-work-order-planting.ts` replant path | source-verified | not exhaustively traced |

## Full trace

`plant_crop`/`plant_intercrop` → planting slopes + soil gate → final-planting coverage (advisory for a non-RMA cover) → stand/intercrop created.

## Source-verified specifics

- For a null-yield cover, `plantingDateYieldFactor` has no yield to scale but still feeds the fitness/establishment path; the final-planting deadline is advisory (no prevented-planting insurance exists for a null-price ecological crop, per the source comment at `timing-curves.ts:968`).
- Too-early (warm soil, excess autumn biomass) and too-late (insufficient GDD before dormancy) are expressed through the GDD fraction and biomass, not a hard block.

## Gaps

- **CM-GATE-L1:** gate is 4 °C, not the 0 °C GDD base.
- Replant rebinding of seed/machine was not traced end to end.
- No runtime probe.
