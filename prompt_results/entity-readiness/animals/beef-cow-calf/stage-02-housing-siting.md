# Stage 2 - Housing and siting: best and worst

| Gate | Evidence | Class | Verdict |
|---|---|---|---|
| Exposed | `assign_housing`, `move_herd`, `rotate_pasture` via the housing tool group | source-verified | pass |
| Reachable | `checkHousingCapacity`; pasture assignment refuses a field carrying a crop | source-verified | pass |
| Executed | `grazePaddock`/`advancePaddocksNight` rotate with 21-day rest and 8 cm residual (`PADDOCK_REST_DAYS_REQUIRED`, `RESIDUAL_MIN_CM`) | source-verified | pass |
| Effective | Overstocking prices condition penalties and a mortality uplift (`overstockingConditionPenalty`, `overstockingMortalityUplift`) | source-verified | pass |
| Observable | `grazingReserveView`, `herdHousingSeams` | source-verified | pass |
| Settled | Grazing consumes standing biomass; stocking density uses the same grazeable acres | source-verified | pass |

**Verdict.** Partial: rotation and overstocking are real; THI-before-purchase disclosure is not proven (C-F3/C-F4 class).
