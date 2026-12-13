# Stage 09 - Harvest execution and quality grading

**Verdict: Partially functional.** Hand harvest binds a crew, hours and cash, produce grading persists grade and dockage, and no combine header is required. One Medium finding: the zoned harvest settlement omits the pollination value factor and bee hazard (PUM-02).

## Claim under test

A real pumpkin harvest is hand-pick/high-labour: the work order must bind a crew, consume hours and cash, and not complete without the required labour capacity. Cutting/bruising damage must be graded, 25,000 lb/ac persisted as integer pounds, grade and dockage stored on the lot, rejected work rolled back rather than minting a lot. No combine header, `headerCoversCrop` or `applyCombineLoss` path may be incorrectly required. Nutrient export must reconcile against the soil pool.

## Evidence matrix

| Gate | Result | Evidence | Class |
|---|---|---|---|
| Hand harvest binds crew/hours/cash | Live | `HAND_HARVEST_LABOUR.pumpkin` {3 crew, 8 h/ac, 12,000 c/ac}; `handHarvestCrewCovers` gate; completion debits labour | source-verified |
| Cannot complete without labour capacity | Live | Booking returns `QUEUED` + `HAND_HARVEST_CREW_REQUIRED` with `manage_harvest` enabling a custom crew | source-verified |
| Bruise / cutting damage graded | Live | `harvestQualityOverlay` produce branch: rough hand-picking stamps an 18% handling bruise floor; `overlayBruisePct` maps to grade C/B; `harvestToInventory` clamps `bruisePct` and persists it | source-verified |
| Integer pounds persisted | Live | `harvestToInventory` rounds and rejects unsafe integers; lot unit `lb`; `assertNonNegativeInteger` at sale | source-verified |
| 25,000 lb/ac expected yield | Live | Catalog ceiling used by `yieldPotential`; `biologicalYieldPerAcre` capped at potential | source-verified |
| Grade and dockage on the lot | Live | Lot `grade`, `valueCents`, `bruisePct`; `harvestReport` carries yield and quality history | source-verified |
| Rejected work rolls back | Live | Dispatcher transaction; settlement fault recorded as `settlementFailedReason` + notice, no lot | source-verified |
| No combine header required | Live | Pumpkin is not in any header `crop_scope`; the hand-harvest gate is the binding requirement and `headerCoversCrop` is only consulted when a header is bound | source-verified |
| Nutrient export | Live | `settleCropNutrientsAtHarvest` with the pumpkin lb removal row, capped by the pool | source-verified |
| Pollination value factor (whole field) | Live | `crop-completion-harvest.ts:1254` folds `harvestPollination` (strongest sensitivity) into `settledValueFactor` | source-verified |
| Pollination value factor (zoned) | **Missing** | `settleZonedHarvest` `valueFactor` has no pollination term and no `beeHazardYieldFactor` (PUM-02) | source-verified |

## Finding

**PUM-02 (Medium) - zoned harvest settlement omits the pollination value factor and bee hazard.** The default opening is zoned, so pumpkin's defining strong pollination response is absent from the harvest value on the default path, even though the whole-field path applies it.

## Trace

- Booking: `harvest_field` -> `createHarvestWorkOrder` -> hand-labour gate -> scheduler binds crew/machine.
- Whole-field settlement: `applyCropWorkOrderCompletion` -> `applyHarvestCompletion` -> `harvestQualityOverlay`, `harvestToInventory`, `settleCropNutrientsAtHarvest`.
- Zoned: `applyZoneDECommit` -> `settleZonedHarvest` -> `harvestZone`.
- Persisted: inventory lot (lb, grade, value, bruise, storage quality), soil, harvest summary.
- Invariants: inventory id uniqueness, non-negative quantities, cash = ledger.
