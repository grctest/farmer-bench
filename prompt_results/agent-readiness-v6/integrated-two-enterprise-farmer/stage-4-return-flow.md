# Stage 4 - Return flow

Setup: seed 1, `realism_v1`, detail `individual`, opening `standard`,
horizon 365 days. Runtime not re-probed.

Path traced: herd manure -> `apply_manure` -> `calculateManureNutrients` ->
`applyNutrients` -> field soil; manure storage Night; compost; honey
cross-check.

## Evidence matrix

| Gate | Result | Detail | Source symbol | Evidence |
| --- | --- | --- | --- | --- |
| Exposed | Pass | `apply_manure` registered once, domain `field_work`, phase `*` | `src/farmbench/tools/registry/manure.ts:844-863` | source-verified |
| Exposed | Pass | `manage_manure` (storage/compost actions) registered once | `tools/registry/manure-storage.ts:85-...` | source-verified |
| Reachable | Pass | field and herd must exist; `manureKg` must be positive and no more than the herd's accumulated manure (`INSUFFICIENT_INVENTORY`); acres within field | `tools/registry/manure.ts:222-277` | source-verified |
| Reachable | Pass | application method must be one of the three published methods | `manure.ts:279-294` | source-verified |
| Effective | Pass | nutrient calculation is species-profiled, method/incorporation-timed, area-scaled and unit-validated before any soil write | `engine/manure-application.ts#calculateManureNutrients` (456-530) | source-verified |
| Effective | Pass | soil N/P/K applied through `applyNutrients`, organic matter via `withOrganicMatter` | `manure.ts:705-716`; `engine/soil.ts#applyNutrients` | source-verified |
| Effective | Pass | herd manure pool and storage are drawn once; a failed draw returns `INSUFFICIENT_INVENTORY` | `manure.ts:717-730`; `#removeManureFromPool`, `#drawManureFromStorage` | source-verified |
| Effective | Pass | animal units and the winter-ban branch are state-derived from the herd and catalog, caller capacity is ignored and echoed | `manure.ts:325-345` | source-verified |
| Effective | Pass | compliance gates: water setbacks, winter/snow/frozen rules, MMP requirement read from the catalog-backed status | `manure.ts:730-780`; `engine/manure-management.ts#manureManagementStatus` | source-verified |
| Effective | Pass | storage advances each Night through the finance system (`advanceManureStorageNight`), including capacity and finished compost | `engine/finance-system.ts:198`; `engine/manure-storage.ts#advanceManureStorageNight`, `#applyFinishedCompost` | source-verified |
| Effective | Partial | the application posts no labour, machinery or cash cost - the description states this explicitly ("application labor, machinery, and cost are not modeled") - so returning manure is free fertilizer (IG-02, Low) | `manure.ts:851-856,700-716` | source-verified |
| No double credit | Pass | the herd pool is reduced by exactly the applied kg, the storage is drawn once, and no product lot is created | `manure.ts:717-730` | source-verified |
| Observable | Pass | the result reports applied nutrients, efficacy factor, plan requirement, setbacks and records | `manure.ts:690-800` | source-verified |
| Honey cross-check | Pass | `harvest` creates one saleable honey lot per apiary day; grading and withdrawal gate `sell_product` | `tools/livestock/registry-apiary-harvest.ts#harvestApiaryHoney`; `registry-livestock-sales.ts#sellLivestockProduct` | source-verified |

## Notes

- The nutrient ledger is singular: one calculation feeds the soil write, and the
  storage/pool draw is the same quantity.
- The missing application cost is disclosed, so it is a calibration gap rather
  than a hidden mint.
- Nothing was executed.
