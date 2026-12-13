# Stage 2 - Housing and siting (best and worst)

**Status: Partially functional (source-verified).** The yard siting record is persisted and read by both the deterrence and welfare paths, and the species DOES have a housing-cap entry (4) - the brief's "no cap entry" premise is stale. Yard housing is scored as if confined.

## Evidence matrix

| Claim | Public surface | Source symbol | Persisted state | Observation | Settlement | Evidence |
|---|---|---|---|---|---|---|
| Housing-cap entry exists (4) | welfare/heat/ammonia | `livestock-constants.ts#HERD_HOUSING_CAPS.guardian_dog = WORKING_DOG_CAP` | derived | welfare band | premium | source-verified |
| Missing-entry safety (defensive default) | reads | `?? 100` fallbacks in `herdWelfare`, `heatFactorForHerd`, `ammoniaPpmForHerd`; `weightAtAgeKg` returns 0 for a missing growth curve | n/a | n/a | n/a | source-verified |
| Yard siting persisted and read | purchase, `perform_species_chore repair_yard/water_yard` | `yardSiting`; `species-husbandry.ts#guardianWalkReduction` (secured+sheltered required, water fresh), `livestock-welfare.ts#herdWelfare` (care erosion) | `yardSiting`, `waterReserveL`, care stamps | status | deterrence 0 or reduced | source-verified |
| Outdoor exposure reaches health | tick | `thermalReserveForHerd` (heat, wind chill, shelter relief), `herdDiscipline` heat; `shelterKind` | derived | heat/cold notices | health/mortality | source-verified |
| Yard housing welfare | observation | `herdWelfare`: `housingKind` undefined -> `(herd.housing ?? 'confined') === 'range' ? 20 : 12`, pushes `confined` | `herd.housing='yard'` | issues list | welfare score | source-verified |

## Trace

The dog is housed in a yard. Its persisted siting triple decides whether it deters at all: unsecured or unsheltered -> `guardianWalkReduction` 0, and water needs a fresh care stamp plus a positive reserve. Paid `repair_yard` (12,000 c) and `water_yard` (400 c) rewrite the same record. Thermal exposure is settled by the generic herd tick with shelter relief from `shelterKind`.

## Findings

- **GD-03 (Low, documentation):** the brief says the species has deliberately no housing-cap entry; current source has `HERD_HOUSING_CAPS.guardian_dog = 4`. The absence is handled safely in every `?? 100` / `?? default` read, so the mechanism is sound - the premise is what is stale. Fix: correct the brief/`lat.md` text; no code change.
- **GD-06 (Low):** a `yard` herd is scored as `confined` (12 housing points) in `herdWelfare`, with no range/freestall option for an outdoor working dog, even though its yard siting is the real siting authority. Fix: map `housing === 'yard'` to the `range`-equivalent points (20) and read `yardSiting` for the facilities component. Positive: a secured, sheltered yard scores as outdoor housing. Negative: indoor species unchanged.
