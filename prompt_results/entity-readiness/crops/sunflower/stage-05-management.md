# Stage 5 — Management practices: best and worst

## Verdict: Partially functional (source-verified)

The planting, calibration, seedbed, down-force, spray compliance, no-till
refusal, residue and header/combine interventions all mutate persisted state
or refuse safely. The single material gap is the hired-hive leg (F-03/F-07):
the guide invites a hive placement that a pure sunflower operation cannot buy.

## Evidence matrix

| Gate | Public surface | Handler / engine mutation | Night/tick caller | Persisted truth | Observation / alert | Settlement / scoring | Source symbol | Class |
|---|---|---|---|---|---|---|---|---|
| Seedbed preparation | `plant_field` | `plantingSeedbedFactor` (+8% same-year prepared) | completion | `field.seedbedPrepared`, `seedbedQuality` | status `seedbedPrepared` | `seedbedFactor` | `engine/crop-interventions.ts#plantingSeedbedFactor` | source-verified |
| Depth / down-force | `plant_field` | `planterDepthFactor`, `downForceEstablishmentFactor` | completion | `stand.planterDepthIn`, `downForcePsi` | — | yield factor | `engine/timing-curves.ts#planterDepthFactor`, `engine/crop-interventions.ts#downForceEstablishmentFactor` | source-verified |
| Population / 22,000 | `plant_field` | `seedPopulationForCrop` validation; `populationFactor` | completion | `stand.populationFactor` | `emergedPlantsPerAcre` | yield ceiling | `catalog/seed-populations.ts#seedPopulationForCrop` | source-verified |
| Planter calibration | `configure_machine` | `plateMeterEstablishmentFactor`; precision meter factor | completion | machine `configure` | `plate_mismatch` warnings | `setupFactor` | `engine/crop-interventions.ts#plateMeterEstablishmentFactor` | source-verified |
| 143 L/ha planting rate | catalog / guide | `fs25_reference_seed_rate` published provenance-only | — | — | guide note | not used as planted population | `catalog/data/crops/sunflower.json` | source-verified |
| Spray compliance | `spray_field` | scouting gate (`SCOUT_REQUIRED`), PHI/REI gates, `sprayCoverageEfficacy`, `sprayEfficacyForField` | completion | spray records, REI window | `SCOUT_REQUIRED`, `PHI` alerts | wind/drift/illness | `engine/crop-interventions.ts#sprayCoverageEfficacy`, `tools/registry/field-work-resistance.ts#sprayThresholdBlock` | source-verified |
| Bloom spray with hives | `spray_field`/`get_field_status` | `bloomSprayHiveRisk` + `beeHazardYieldFactor` | harvest completion | `harvestReport.beeHazardLoss` | `bloomSprayHiveRisk` | value factor | `engine/crop-completion-harvest.ts#harvestBeeHazardFactor` | source-verified |
| No-till refusal | `till` order | `tillageSystemForbids(field,'till')` | order creation | field tillage policy | refusal payload | refuses before cash | `engine/tillage-policy.ts#tillageSystemForbids`, `tools/registry-work-orders.ts` | source-verified |
| Mulch residue credit | `plant_field` | `MULCH_BONUS_CROPS` has `sunflower`; +2.5% leg | completion | `lastMulchDay`/`lastTillageDay` | `mulchCarry` advisory | `establishmentBonusPct` | `engine/timing-curves.ts#MULCH_BONUS_CROPS` | source-verified |
| Untrafficable force | `plant_field` | `FIELD_NOT_TRAFFICABLE` | order creation | — | enables `get_field_status` | refuses before cash | `engine/soil.ts#soilTrafficabilityReason` | source-verified |
| Combine setting | `configure_machine`/`harvest_field` | `checkMachineConfigure`, `combineLossFromSettings` | harvest completion | `combineSettings` | `COMBINE` warnings | rotor/cracked dockage | `engine/machinery.ts#checkMachineConfigure`, `engine/harvest.ts#combineLossFromSettings` | source-verified |
| Hive placement | `manage_bees` | can only assign own colonies to fields | `createAgronomySystem` | `apiarySeams` | `pollination` block | pollination factor | `engine/bees.ts#rentedHivesForField` | source-verified |

## End-to-end trace

- **Planting.** `plant_field` builds a `plant_crop` work order; the order
  validates population against `seedPopulationForCrop` (22,000 seeds/ac
  planted, 19,800 target final stand), density band, seedbed and trafficability.
  On completion `applyPlantCompletion` settles seedbed, depth/down-force,
  planter calibration, final-stand haircut, mulch and tillage factors, and
  writes a new `CropStand` with valuation terms.
- **Spray.** `spray_field` enforces the label/PHI/REI gates and the
  scout-before-spray gate (crops with a published pest profile). It records the
  spray; efficacy is graded by `sprayEfficacyForField` from over-application
  and overlap, and drift complaints are priced. A completed insecticide while
  sunflower is flowering and hives are present feeds
  `bloomSprayHiveRisk` and `harvestBeeHazardFactor`.
- **Calibration.** `configure_machine` writes the machine's calibration and
  `checkMachineConfigure` validates it; a mismatched plate or combine setting
  is priced at harvest through `plateMeterEstablishmentFactor` /
  `combineLossFromSettings` (rotor loss, cracked-grain dockage, header
  mismatch 18% + 5% dockage, rock ingestion 25,000c + 2 days downtime).
- **No-till.** `tillageSystemForbids` refuses a `till` order on a no-till
  field; `mulchBeforeTill` requires mulch to precede the last tillage. The
  `sunflower` row is in `MULCH_BONUS_CROPS`, so the +2.5% residue credit
  reaches `establishmentBonusPct`.
- **Blocked work recoverability.** Order creation returns a reason and an
  enabling tool before any cash posting; `FIELD_NOT_TRAFFICABLE`,
  `PLANT_BACK_BLOCKED`, `SCOUT_REQUIRED`, `IMPLEMENT_INCOMPATIBLE` and
  `FIELD_CROP_WORK_PENDING` do not debit cash.
- **Hive leg.** `get_crop_guide` says "place hives at bloom with manage_bees
  or book a pollination contract", but `manage_bees` only places the farm's own
  colonies (see F-03/F-07). A crop-only operation has no "hired hive"
  capacity input to pay for.

## Findings (this stage)

- F-03 (High): hired-hive / rent-in capacity input missing.
- F-07 (Medium): hive requirement published only at flowering.

## Stage conclusion

Every management intervention that changes the seedbed, stand, residue or
harvest quality does reach persisted crop/soil state and fails safely. The
paid hive intervention is the one advertised action without a working
acquisition path.

