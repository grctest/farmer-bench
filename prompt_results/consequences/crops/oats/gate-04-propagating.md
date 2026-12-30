# Gate 4 — Propagating

Verdict: **Partially functional.** Local consequences reach shared bins, the
rotation host group, the companion nurse crop, and neighbours through real
callers; the one missing propagation channel is in-season disease spread
because oats has no pest profile (F3).

Run identity: seed `1`, ruleset `standard`, canonical opening (`F-001`, 40 ac,
two zones), observability `full`, livestock detail `herd`, perturbation
`baseline`, difficulty `standard`, stance `pragmatist`, 365-day horizon.
Evidence `source-verified`.

## Trace tuple

| Field | Chain |
|---|---|
| Public tool/action and schema | `plant_field`, `plant_intercrop`, `terminate_intercrop`, `spray_field`, `scout_field`, `store_grain` (shared bin), `harvest_field`, `sell_spot`, `sell_direct`, `haul_load`, `settle_elevator`. |
| Registration and availability predicate | `TOOL_REGISTRY`; phase constraints; `plant_intercrop` `M/A/E` (per registry entry). |
| Handler | `createPlantingWorkOrder`, `plantIntercrop`, `terminateIntercrop`, `createHarvestWorkOrder`, `manageStorage`, `sell*` handlers. |
| Engine mutation | `intercropFactor` competition on the main stand; `terminateIntercrop` N credit + residue; `rotationPathogenPressure` (`ROTATION_PATHOGEN_HOST_GROUPS.oats = 'sorghum_small_grain'`); shared-bin `binMixingSpoilageShare` (moisture spread) and `siloHeatingRisk`; `advanceWeedSeedbank` and `compaction`; neighbour standing via `communityStandingMultiplier`; `infectionPressure` (absent for oats, F3). |
| Scheduler / Night caller | `runTick`; Night `market-system.ts` mixes co-located lots (spread pricing); `scheduler/index.ts` completes orders. |
| Persisted state | `field.intercrop`, `field.forageKgHa`, `field.residueKgHa`, `field.fieldHistory`, `inventory[].storageStructureId`, `field.weedSeedbank`, `field.compaction`, neighbour `standing`. |
| Observation / alert | `get_intercrop_status`; `crop:water_stress`; `field:unharvested` (not for oats, F1); `storageAerationAlerts`; `WET_HOLDING_LIMIT`; `communityStandingMultiplier` in spray pricing. |
| Recovery action | `plant_intercrop` (choose nurse), `terminate_intercrop` (terminate companion), `harvest_field`, `manage_storage`, `spray_field`. |
| Buyer / disposal gate | Shared bin lots settle individually on their own grade/moisture (`settledLotPriceCents`); mixing dockage priced through `binMixingSpoilageShare`. |
| Ledger / NAV settlement | Companion termination credit is a soil nutrient effect (no cash); shared-bin loss posts through Night shrink. |
| Exact source symbol | `intercropping.ts#INTERCROP_PROFILES`, `#terminateIntercrop`, `#intercropFactor`; `crop-quality.ts#rotationPathogenPressure`; `storage-logistics.ts#binMixingSpoilageShare`; `drying.ts#binSpoilageLossBu`; `community.ts#communityStandingMultiplier`. |
| Evidence class | `source-verified`. |

## Propagation paths

- **Companion nurse crop:** `oats_nurse` has `competitionFactor: 0.9`,
  `nitrogenCreditKgHa: 20`, `forageKgHa: 1_800`; `intercropFactor` multiplies
  the main stand's yield for the competition window; `terminate_intercrop`
  adds biomass-derived N and residue with no grain/straw lot.
- **Rotation host group:** `ROTATION_PATHOGEN_HOST_GROUPS.oats =
  'sorghum_small_grain'`, so `rotationPathogenPressure` penalizes an oats
  successor (or any other `sorghum_small_grain` crop) after a same-group
  resident; `plantingRotationQuality` reads it at planting.
- **Shared bins:** co-located lots with different moisture pay
  `binMixingSpoilageShare(spreadPct)` (higher spread → higher mix share);
  `siloHeatingRisk` applies to each wet lot.
- **Neighbours / community:** `communityStandingMultiplier` prices spray
  standing; `nearestSensitiveNeighbour` is used in spray-pricing and spray
  legality, not for disease movement.
- **Water/soil:** `advanceWeedSeedbank` and compaction persist; `dailyDenitrificationLossKgHa`
  moves N out of the pool.

## Gap

- **No in-season disease spread for oats (F3).** `PEST_PROFILES` has no row
  whose `cropIds` includes `oats`; `cropWeatherStress` sets `infectionPressure
  = 0`; scouting has no oats profile; `pestSettledValueFactor` and
  `pestObservationAlerts` cannot price or publish oats disease. Only
  rotation/host pressure applies.

## Coverage caveats

- Neighbour disease spread is not tested; only the mechanism callers exist for
  profiled crops.
