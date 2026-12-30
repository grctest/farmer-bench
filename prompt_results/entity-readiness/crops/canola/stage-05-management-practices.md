# 5. Management practices: best and worst

## Scope

5.5 lb/ac seed, 0.65 final-stand fraction, 7 L/ha planting-operation reference, shallow depth/downforce, seedbed preparation, hive density, scouting before spray, label/PHI/REI compliance, residue plan, no-till refusal, calibrations, header scope and combine settings.

## Run identity

Seed `1`, ruleset `standard`, 40-acre `F-001`, 365 days. Source-verified only.

## Evidence matrix

| Gate | Public tool / action | Registration / availability | Handler → engine | Persisted state / observation | Settlement | Evidence |
|---|---|---|---|---|---|---|
| Seed rate and stand | `plant_field` `seed_units`, `seed_unit='lb/ac'` | `*` | `crop-completion.ts#effectivePlantingSeedRate`; `finalStandFraction = crop.planting.typical_final_stand_fraction ?? 1`; `yieldPopulationFactor` | `stand.targetPlantsPerAcre: 393,250`, `populationFactor` | realised ceiling ×0.65 | source-verified |
| 7 L/ha reference | `get_crop_guide` `fs25ReferenceSeedRate` | observation | provenance-only FS25 7 L/ha is not used for planted population | guide field `fs25ReferenceNote` | n/a | source-verified |
| Planter depth/downforce | `plant_field` depth/downforce args | `*` | `timing-curves.ts#planterDepthFactor` (canola 0.75 in); `crop-interventions.ts#downForceEstablishmentFactor` | `stand.seedQuality`, `yieldPotentialPerAcre` | yield | source-verified |
| Seedbed prep | `till` / seedbed flags | field work | `crop-interventions.ts#plantingSeedbedFactor` (+8% same-year prepared seedbed) | `field.seedbedPrepared`, `seedbedQuality` | yield | source-verified |
| Planter calibration | `configure_machine`, `plant_field` meter | machine tool | `plateMeterEstablishmentFactor`; `calibrationSource` | machine config persisted | emergence/setup factor | source-verified |
| No-till refusal | `start_work_order` till | field work | `tillage-policy.ts#tillageSystemForbids` in `registry-work-orders.ts:992` and contractor hire | `field.tillageSystem='no_till'` | refused, no charge | source-verified |
| Spray compliance | `spray_field` (+`scout_field`) | `M/A/E` | `crop-interventions.ts#sprayCoverageEfficacy`; label/PHI/REI gates; `application-constraints.ts` scouting requirement where a pest profile exists | `field.sprayApplications`, `field.rei`, `field.phiUntil`; `get_field_status.rei` | PHI violation → sample grade | source-verified |
| Hive density | `manage_bees` / pollination contract | bee tool | `bees.ts#pollinationHiveDeficit`; 0.5 hives/ac | `state.apiary`; `get_field_status.pollination` | ±7.5% yield | source-verified |
| Residue plan | `bale_straw`/`set_straw_fate`/till | `manage_harvest` | `harvest-logistics.ts#setStrawFate`; `applyFieldOperationCompletion` residue | field residue state | nutrient/residue effect | source-verified |
| Header/config | `harvest_field` `headerId`, combine settings | `*` | `machinery.ts#checkMachineConfigure`, `headerCoversCrop`; `harvest.ts#combineLossFromSettings`; `headerMismatchAtOrder` | order effect data; `combineLossApplied` | loss + dockage | source-verified |
| Hive boost economics | n/a | n/a | pollination factor ±7.5% on ≤39 bu/ac realised ceiling | yield | hive cost vs yield not runtime-verified | source-verified (mechanism) |

## Trace

Planting requires seed in inventory, validates the catalog rate, and applies `finalStandFraction` to the realised yield ceiling (whole-field and zoned). A no-till field refuses till at both the farm and contractor boundary. Sprays are gated on certification, scouting (where a pest profile exists), PHI/REI, and label/pollinator practice; a bloom insecticide with hives is priced through `beeHazardYieldFactor`. Combine settings outside the windows cause rotor loss/cracked-grain dockage, and an incompatible header is refused at order creation (with an explicit, priced mismatch override path). The 0.65 stand fraction is used, not a default 0.85/0.9.

## Findings

- CAN-A01 (High): `spray_field` scouting/economic-threshold machinery does not apply to canola because `profileForCropState('canola')` is undefined; the "scout before spraying" path is effectively absent for canola (though the scouting gate is skipped where no pest profile exists).
- CAN-A06 (Low): calibrated planting window family omits canola.
- CAN-A10 (Low): stand-count verification generates an unseeded replant follow-up order.

## Verdict

**Partially functional.** Seed rate/stand fraction, calibration, no-till refusal, header/combine and per-label gates are source-wired; canola-specific pest scouting is missing. No runtime probe.
