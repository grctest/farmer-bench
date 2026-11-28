# Stage 5: neonatal

**Verdict:** Partially functional.

## Evidence matrix

| Claim | Public tool / action | Exposed / reachable | Handler -> engine mutation | Scheduler / Night caller | Persisted state / invariant | Observation / alert | Ledger / NAV settlement | Source symbol | Evidence |
|---|---|---|---|---|---|---|---|---|---|
| Colostrum actions are registered | `give_colostrum`, `manage_livestock action=colostrum/feed_colostrum` | foundation/followups registries | `giveColostrum` consumes reserves | n/a | reserve/head seam | window notice | n/a | livestock-nutrition.ts#giveColostrum | source-verified |
| Two-day window and missed-calf accounting are live | engine | `COLOSTRUM_WINDOW_DAYS`, `colostrumStatus` | status + mortality inputs | Night | calf state | n/a | n/a | livestock-nutrition.ts | source-verified |
| Copper withdrawal and cold/wet exposure price mortality | engine | `assessCopperPoisoning`, `mineralBalancingDose`, exposure helpers | mortality inputs | Night | reserve seam | alerts | n/a | livestock-nutrition.ts, livestock-tick-helpers.ts | source-verified |
| Death path is not `mortalityCheck` | n/a (engine) | `dailyMortality`/`colostrumMortalityInputs` live | head decrement | Night | herd head | n/a | n/a | C-01 | source-verified |

## Complete source trace

Colostrum tools consume litres/reserves per head within a bounded window; `colostrumStatus` and `colostrumMortalityInputs` price missed calves, and copper/cold-wet exposure helpers feed Night neonatal mortality through `livestock-tick-helpers.ts`. The live death path is `dailyMortality`/`colostrumMortalityInputs`, not the `mortalityCheck` stub (C-01). Mineral/shelter/lambing-preparation actions are registered where their domains exist.

## Stage findings

- C-01: cite the live reserve/colostrum mortality path, not the stub.

## Evidence class note

All rows are **source-verified** against current `src/farmbench`. No dispatcher probe was run (**runtime behavior not re-probed**).

Return to [README.md](README.md) · [findings-and-fixes.md](findings-and-fixes.md)
