# Stage 2: conception

**Verdict:** Partially functional.

## Evidence matrix

| Claim | Public tool / action | Exposed / reachable | Handler -> engine mutation | Scheduler / Night caller | Persisted state / invariant | Observation / alert | Ledger / NAV settlement | Source symbol | Evidence |
|---|---|---|---|---|---|---|---|---|---|
| `breed` accepts method/semen/heat/tank/sire/technician | `manage_livestock action=breed` | registered in livestock husbandry registry | `breedLivestock` mutates herd | n/a | breeding seam | readiness notices | service fee | registry-livestock-husbandry.ts | source-verified |
| Seeded conception and failure are non-destructive | `breed` | conceptionProbability/dystociaRisk live | bred flag on success | n/a | herd state | n/a | fee once | livestock-ration.ts | source-verified |
| `schedule_sync_protocol` accepts the three protocols | `schedule_sync_protocol` | advanced-reproduction registry | parturition row with forecastOnly | Night timed AI | protocol seam | AI-date notice | protocol cost | advanced-reproduction.ts#scheduleSyncProtocol | source-verified |
| Caller gestationDays is clamped | `breed` | schema advertises it | species window wins | n/a | due date | n/a | n/a | registry-livestock-husbandry.ts:249-276 | source-verified |

## Complete source trace

`breedLivestock` resolves readiness, charges a service fee, applies seeded conception via `conceptionProbability` and sets `bred` only on success; dystocia risk is computed for later calving. `scheduleSyncProtocol` writes a forecast-only parturition row and `advanceReproductionNight` resolves timed AI at the protocol's published AI day, only breeding an open herd. Caller `gestationDays` is advertised but the species window wins whenever present (C-03).

## Stage findings

- C-03: caller gestationDays clamped; advertised input misleading.

## Evidence class note

All rows are **source-verified** against current `src/farmbench`. No dispatcher probe was run (**runtime behavior not re-probed**).

Return to [README.md](README.md) · [findings-and-fixes.md](findings-and-fixes.md)
