# Stage 6 — Planting calendar: right, too early, too late

**Stage question:** Is the Aug 10 – Sep 10 window, the 250 final-planting day, the 5 °C soil gate, and the void-coverage factor real and consumed for a `per_cut` crop, with no invented optimum?

## Gate verdicts

| Gate | Verdict | Evidence class |
|------|---------|----------------|
| Exposed | Pass | source-verified |
| Reachable | Pass | source-verified |
| Executed | Pass | source-verified |
| Effective | Pass | source-verified |
| Observable & recoverable | Pass | source-verified |
| Settled & durable | Pass | source-verified |
| Repeatable & economical | Partial | source-verified |

## Evidence matrix

| Claim | Exact file:line / symbol | Evidence class | Verdict |
|-------|-------------------------|----------------|---------|
| Window Aug 10 – Sep 10 | `src/farmbench/catalog/data/crops/alfalfa.json` `planting.window`; validated `catalog/crops.ts:113` (`validateDateWindow`) | source-verified | confirmed |
| No published optimum | `alfalfa.json` `optimal_window:null`; guard `crops.ts:121` | source-verified | confirmed |
| Planting slopes for `per_cut` alfalfa | `src/farmbench/engine/timing-curves.ts:134` | source-verified | confirmed |
| `plantingDateYieldFactor` consumed | `src/farmbench/engine/timing-curves.ts:173` | source-verified | confirmed |
| Calibrated variant | `src/farmbench/engine/timing-curves.ts:433` (`calibratedPlantingYieldFactor`) | source-verified | confirmed |
| Soil-temperature gate 5 °C | `timing-curves.ts:134`, `:212` | source-verified | confirmed |
| Final planting day 250 | `timing-curves.ts:965` | source-verified | confirmed |
| `finalPlantingCoverage` live | `timing-curves.ts:1018` | source-verified | confirmed |
| `FINAL_PLANTING_VOID_FACTOR = 0.7` | `timing-curves.ts:1032` | source-verified | confirmed |
| Establishment factor penalises late seeding | `crop-quality.ts:584-588` (`lateFactor` past day 250) | source-verified | confirmed |

## Full trace

`plant_crop` → `registry-work-order-planting.ts` → `plantingDateYieldFactor` + `calibratedPlantingYieldFactor` + `soilTemperatureGate` → `finalPlantingCoverage`/`FINAL_PLANTING_VOID_FACTOR` (fitness penalty) → `alfalfaEstablishmentFactor` (`crop-completion.ts:1051`) → stand `plantingFitness` → yield/quality.

## Source-verified specifics

- Too-early seeding into hot/dry soil is penalised by the water term in `alfalfaEstablishmentFactor` (`water < 0.3 => 0.55 + water`).
- Too-late seeding past day 250 both loses the final-planting coverage and takes the `lateFactor` establishment haircut, representing winterkill risk.
- Because `per_cut` is paired with `harvest.kind === 'months'`, the planting guard at `registry-work-order-planting.ts:664` accepts alfalfa and rejects a `per_cut` crop without a months harvest.

## Gaps

- Insurance prevented-planting wiring was not exhaustively traced for alfalfa.
- Replant work order rebinding seed/labour/machine was not traced end to end.
- No runtime probe.
