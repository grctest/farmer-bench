# Stage 6 - Lifecycle timing: none by design

**Verdict: pass.** No growth, reproduction or product lifecycle exists for the guardian dog, and every lifecycle-creating action I traced rejects the species without writing state. One Low note: the refusal for `breed` is a generic `VALIDATION_ERROR` whose reason text talks about layers/broilers and a hatchery.

## What the brief expects

- No growth curve, no reproduction, no product lifecycle: bought as a working adult, works until death or removal.
- No breeding work order, gestation, litter, weaning or growth-stage action exposed or silently accepted; attempts return a specific rejection rather than creating state.
- The absence must be intentional and enforced, not an untested gap.

## What the source does

- `src/farmbench/engine/livestock-growth.ts#SPECIES_GROWTH_CURVES` has no dog entry; weight/gain/FCR helpers return 0/0/Infinity rather than throwing.
- `src/farmbench/engine/livestock-breeding.ts#BREEDING_WINDOWS` has no dog species. `registry-livestock-sales.ts#breedingSpeciesForHerd` returns `null`.
- `manage_livestock action=breed` -> `registry-livestock-husbandry.ts#breedLivestock` returns `VALIDATION_ERROR` with `reason: 'species does not breed via gestation (layers/broilers use hatchery)'` for the dog (not `FEEDLOT_NOT_BREEDABLE`, which is feedlot-only).
- `schedule_sync_protocol` and `transfer_embryo` -> `advanced-reproduction.ts#scheduleSyncProtocol` / `#transferEmbryo` check `#breedable` and return `WRONG_SPECIES`.
- `daysBred` on a dog purchase is echoed in `ignoredArgs` because `breedingSpecies` is null; no `breeding` state is stamped.
- `wean` is limited to beef/dairy/sheep/swine; `process_livestock` finds no cull product and refuses `UNKNOWN_PRODUCT`; `collect` refuses because `animal.products` is empty.
- `manage_livestock action=growth_curve` is read-only and returns an `OK` report with zero-valued curve fields for the dog; it creates no state.

## Trace

| Step | Public surface | Registration / availability | Handler | Engine mutation | Persisted state | Observation | Evidence |
|---|---|---|---|---|---|---|---|
| Breed | `manage_livestock action=breed` | order 81 | `#breedLivestock` | none | none | `VALIDATION_ERROR` + reason | source-verified |
| Sync AI | `schedule_sync_protocol` | advanced-reproduction group | `#scheduleSyncProtocol` | none | none | `WRONG_SPECIES` | source-verified |
| Embryo | `transfer_embryo` | advanced-reproduction group | `#transferEmbryo` | none | none | `WRONG_SPECIES` | source-verified |
| Wean | `manage_livestock action=wean` | order 81 | wean follow-up | none | none | `WEAN_NOT_READY` / not eligible | source-verified |
| Growth read | `manage_livestock action=growth_curve` | order 81 | `#manageLivestockDepth` | none | none | zero curve report | source-verified |

## Evidence matrix

| Claim | Class | Source |
|---|---|---|
| No growth curve for the dog | source-verified | `livestock-growth.ts#SPECIES_GROWTH_CURVES` |
| No breeding window for the dog | source-verified | `livestock-breeding.ts#BREEDING_WINDOWS` |
| Breeding actions reject without state | source-verified | `breedLivestock`, `advanced-reproduction.ts#breedable` |
| No litter/weaning path | source-verified | `weanEligibility`, `weanedSaleProductId` |

## Findings

- **GD-29 (Low):** the breeding refusal is a generic `VALIDATION_ERROR` with a poultry/hatchery reason rather than a working-animal-specific code.
- The absence is enforced in source, not merely untested.
