# 9. Interaction with crops, livestock and storage

## Evidence matrix

| Mechanic | Source symbol | Evidence | Result |
|---|---|---|---|
| Scouting produces observations | `scoutGreenhouse` (`greenhouse-climate.ts:641`) | writes `stickyCount` (0..40 bound) + `lastScout*`; read by `greenhouseAlerts`, `manage_greenhouse status` | partial — pressure-blind (**F-02**) |
| Scouting changes crop pest pressure | none (stickyCount is never read by `agronomy.ts`) | fail — informational only |
| Beneficial release changes crop pest pressure | `releaseBeneficials` (`beneficials.ts:130`) → `field.beneficials` → `fieldPestSuppression` (`agronomy.ts:870`) → arg 12 of `fieldPestQuality` | pass |
| Beneficial release lowers humidity disease | `greenhouseDiseaseFactor` subtracts `0.15 × activeReleases` (cap 0.5) | pass |
| Greenhouse disease reduces harvest quantity | `withDisease` divides daily quality (`agronomy.ts:1083`); `biologicalYield` folds cumulative quality (`crop-completion-harvest.ts:906`); whole-field only | pass / zone gap (**F-01**) |
| Protected structure raises harvest yield | `protectedYieldFactor` at `crop-completion-harvest.ts:907` | pass whole-field / zone gap (**F-01**) |
| Transplants become real field stands | `plant_transplants` (`crop-animal-expansion.ts:937`) → `createPlantingWorkOrder` → `useTransplantBatch` (`transplants.ts:441`) → `applyPlantCompletion` (`crop-completion.ts:943`); batch consumed once | pass |
| Transplant batch health | `advanceTransplantNight` (`transplants.ts:512`) reads `greenhouseDiseaseFactorForDay` and drifts `healthPct` (±0.25 / −1.5×pressure) | pass |
| Transplant market: seed cost skipped | `registry-work-order-planting.ts:1191` | pass |
| Storage gates reach greenhouse produce | `storageCapacityAvailable` (`storage-logistics.ts:925`) gates grain/root intake; `BIN_FULL` gate at `crop-completion-harvest.ts:772`; `binEntryAllowed` (`drying.ts:1946`) is the bin-entry safety gate | pass (fresh produce is weight-unit and never enters a bin) |
| Direct / spot channels price persisted grade | `settledLotPriceCents` / `spotQuoteForLot` (`market-sale-paths.ts`, `markets.ts`) | pass |

## Result

**Partially functional** (source-verified): the beneficials seam reaches crop
suppression and the disease curve reaches whole-field quality, but scouting is
advisory noise and the zoned path bypasses both disease and protected yield.
