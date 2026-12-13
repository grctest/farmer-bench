# Stage 5 - No calving branch

Finishing stock is not a breeding herd: no breed, sync, embryo-transfer or parturition path may create a calf or a weaned-calf premium for `feedlot`, and a second batch must hold invariants and NAV.

## Trace

- **Exposed.** `breed` and `parturition` are `manage_livestock` actions; `schedule_sync_protocol` and `transfer_embryo` are their own tools (`registry/advanced-reproduction.ts`).
- **Reachable.** `breedingSpeciesForHerd('feedlot')` returns `null`, so `breedLivestock` refuses with `FEEDLOT_NOT_BREEDABLE` before charging or mutating. `breedable('feedlot')` returns `null`, so `scheduleSyncProtocol` and `transferEmbryo` refuse at the species check. `herdBreedingSpecies('feedlot')` returns `null`, so reproduction-status/rebreeding readouts have no tag.
- **Executed.** On Night, `advanceHerdGestation` short-circuits feedlot: a legacy `bred` status is normalized to `open` with zero days bred and no head change; no calving, no litter, no lactation reset.
- **Effective.** `weanEligibility` explicitly rejects `feedlot` even though `WEAN_MIN_AGE_DAYS` contains a feedlot entry, and `weanedSaleProductId('feedlot')` returns `null`. A second purchase adds head to the same herd without resetting weight, and `removeHeadAndValue` keeps book value apportioned.
- **Observable.** Refusals return `FEEDLOT_NOT_BREEDABLE`; no calf notice or reproduction record is written.
- **Settled.** No calving means no head mint and no weaned premium; NAV stays on book value plus any real weaned premium (none for feedlot).

## Evidence matrix

| Gate | Public tool/action | Handler | Engine mutation | Scheduler/Night | Persisted state | Symbol | Evidence class |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Breed | `manage_livestock action=breed` | `breedLivestock` | none on feedlot | - | - | [[src/farmbench/tools/livestock/registry-livestock-husbandry.ts]] | source-verified |
| Sync | `schedule_sync_protocol` | `scheduleSyncProtocol` | none | - | - | [[src/farmbench/engine/advanced-reproduction.ts#breedable]] | source-verified |
| Embryo | `transfer_embryo` | `transferEmbryo` | none | - | - | [[src/farmbench/engine/advanced-reproduction.ts]] | source-verified |
| Gestation | Night | `advanceHerdGestation` | clears legacy bred state | Night | `breeding` | [[src/farmbench/engine/livestock-breeding.ts#advanceHerdGestation]] | source-verified |
| Weaning | processing | `weanEligibility` | refuses feedlot | - | - | [[src/farmbench/engine/livestock-growth.ts#weanEligibility]] | source-verified |
| Map tag | status | `herdBreedingSpecies` | none | - | - | [[src/farmbench/engine/livestock-breeding.ts#herdBreedingSpecies]] | source-verified |

## Findings in this stage

- **FL-04 (Low, latent):** `WEAN_MIN_AGE_DAYS` still publishes a `feedlot: 180` entry and `weanedHeadPremiumCents('feedlot', head)` prices 5,000 cents/head, while `weanEligibility` and `weanedSaleProductId` reject feedlot. Current tool paths cannot set `weanedHead` for feedlot, so this is a defense-in-depth gap, not a live mint.

## Result

**Fully functional.** The previously open calving branch is closed in current source. Invariant and NAV behavior across a second batch was not runtime-probed.
