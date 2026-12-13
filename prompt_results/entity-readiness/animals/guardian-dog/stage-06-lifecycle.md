# Stage 6 - Lifecycle timing: none by design

**Status: Fully functional at source level (absence enforced, source-verified).** A guardian dog is bought as a working adult and stays working until death or removal; every growth, breeding, gestation, litter, weaning or molt entry rejects the species before writing state.

## Evidence matrix

| Attempt | Public surface | Source symbol | Result | Persisted state | Evidence |
|---|---|---|---|---|---|
| Breed | `manage_livestock action:breed` | `registry-livestock-husbandry.ts#breedLivestock`: `breedingSpeciesForHerd('guardian_dog') = null` -> `VALIDATION_ERROR` with reason "species does not breed via gestation" | refused | none | source-verified |
| Timed AI / embryo transfer | `schedule_sync_protocol`, `transfer_embryo` | `advanced-reproduction.ts#breedable` returns null for dog -> `WRONG_SPECIES` | refused | none | source-verified |
| Wean | `manage_livestock action:wean` | `livestock-growth.ts#weanedSaleProductId('guardian_dog') = null` -> `WEAN_NOT_READY` | refused | none | source-verified |
| Growth stage | `manage_livestock action:growth_curve` | `livestock-growth.ts#speciesStageReport` returns mature/0 for a missing curve; read-only | reported | none | source-verified |
| Molt / poultry programs | `manage_poultry` | poultry handler requires layer/broiler | refused | none | source-verified |
| Breeding state forged at purchase | `buy_livestock` | `buyLivestock` sets `bred = false`, `breedingDays = 0`; `daysBred` is only used for dairy lactation seeding | none | none | source-verified |

## Trace

The species has no `SPECIES_GROWTH_CURVES`, `REPRODUCTION_CURVES` or `BREEDING_WINDOWS` entry. Each reproduction tool resolves the species first and returns a species-specific rejection, so the absence is an enforced contract rather than an untested gap. Growth reads are read-only and report a mature animal with zero remaining gain.

## Findings

No finding: the absence is deliberate, enforced at every entry point, and fails with specific codes.
