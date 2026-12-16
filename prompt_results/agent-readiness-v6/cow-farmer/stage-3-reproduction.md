# Stage 3 - Reproduction

Goal: breed/calve/pregnancy-check/assist birth/colostrum, sync protocols and embryo transfer, cull advice - with no caller-forged gestation or skill.

## Evidence matrix

| Gate | Verdict | Evidence | Class |
|---|---|---|---|
| Exposed | pass | `manage_livestock` breeding actions, `give_colostrum`, `schedule_sync_protocol`, `transfer_embryo`; advanced-reproduction registry | committed-artifact |
| Reachable | pass | actions need a breedable herd; `breedable`/`breedingSpeciesForHerd` gate species; feedlot returns null with `FEEDLOT_NOT_BREEDABLE` | committed-artifact |
| Executed | pass | `advanceHerdGestation` runs on the Night tick and `advanceReproductionNight` for timed AI (`src/farmbench/engine/labor-system.ts` domain passes) | committed-artifact |
| Effective | pass | `gestationLossProbability` is the live sire/dam risk read (0.01 base + condition/health/disease, capped 0.25); fractional litter accumulator avoids rounding up | committed-artifact (lat.md livestock-systems) |
| Observable / recoverable | pass | calving due in herd detail; dystocia/colostrum windows exposed; `giveColostrum` bounded by `COLOSTRUM_WINDOW_DAYS` | committed-artifact |
| Settled / durable | pass | breeding records bounded; colostrum/assisted birth fees post from the fresh ledger so the cash invariant holds next tick | committed-artifact |

## Trace

- Tools/actions: `manage_livestock action=breed|parturition|calving|pregnancy_check|assist_birth|colostrum|cull_advice`, `give_colostrum`, `schedule_sync_protocol`, `transfer_embryo`.
- Handler: `manageLivestockHusbandry` + depth layer; `syncProtocolConception` via `livestock-genetics.ts`.
- Night caller: `advanceHerdGestation`, `advanceReproductionNight`.
- Invariants: herd breeding seams in `assertLivestock`.
- Ledger: vet and semen costs to veterinary/cash.

## Findings

None confirmed. `advanceReproductionNight` supplies no nitrogen-tank level by default, preserving the standard conception baseline (source-verified in lat.md livestock#Detail levels).
