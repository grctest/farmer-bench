# Stage 5: neonatal

**Verdict:** Partially functional.

## Evidence matrix

| Claim | Public tool / action | Exposed / reachable | Handler -> engine mutation | Scheduler / Night caller | Persisted state / invariant | Observation / alert | Ledger / NAV settlement | Source symbol | Evidence |
|---|---|---|---|---|---|---|---|---|---|
| Colostrum tools | give_colostrum / manage_livestock followups | foundation.ts + registry-livestock-followups.ts | `giveColostrum` -> `colostrumStatus`, reserve/head write | n/a | newborn seam, `COLOSTRUM_WINDOW_DAYS` | window alerts | n/a | livestock-nutrition.ts:406,326 | source-verified |
| Night neonatal mortality | get_observation | `colostrumMortalityInputs` consumed by livestock-tick-helpers.ts | `dailyMortality` applies shortage/missed-colostrum rates | Night | herd head decrement | alerts | value write-down once | livestock-nutrition.ts:347, livestock-reserves.ts:194 | source-verified |
| Minerals and copper withdrawal | manage_livestock followups | Followup handler | `mineralBalancingDose`, `assessCopperPoisoning` | n/a | withdrawal ticks | risk readout | n/a | livestock-nutrition.ts:260,503 | source-verified |
| Shelter/cold exposure | get_observation | `herdSufficiency`, `waterFreezeFraction` | Night reserve pass | Night | feed/water cover | alerts | n/a | livestock-tick-helpers.ts:234 | source-verified |

## Complete source trace

The two-day colostrum window is enforced by `colostrumStatus`/`giveColostrum`, and missed calves feed `colostrumMortalityInputs` into the Night mortality roll through `dailyMortality`, so neonatal care changes persisted head count. Copper dosing carries a withdrawal tick checked by `assessCopperPoisoning` with live callers in the followup, tick and read tools. `mortalityCheck` is not part of this chain (C-01).

## Stage findings

- C-01: `mortalityCheck` is a superseded stub.

## Evidence class note

All rows are **source-verified** against current `src/farmbench` unless a cell says **committed-artifact** or **historical**. No dispatcher probe was run for this audit (**runtime behavior not re-probed**).

Return to [README.md](README.md) · [findings-and-fixes.md](findings-and-fixes.md)
