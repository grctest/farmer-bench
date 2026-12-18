# Stage 5 - Management practices: best and worst

Scenario: seed `corn-audit-01`, ruleset `realism_v1`, standard/full, opening
`buildStartingState`, 365 days. No runtime probe: **not re-probed**.

## Verdict: Partially functional

On the whole-field path, seedbed quality, down-force, depth, population error,
uneven emergence, mulch/roll bonuses, plow obligation, calibration, scouting,
label gates and bee hazard are all real, persisted effects. On the opening
zoned field, the zone commit applies almost none of the planter-quality legs:
it reads seed quality and population but not depth, down-force, seedbed,
plates/meter setup, mulch or roll (FB-CORN-02). A no-till field does refuse a
till order on both paths.

## Evidence matrix

| # | Claim | Evidence class | Basis |
|---|---|---|---|
| 1 | Corn catalog seed rate is 33,500 seeds/ac with a 0.955 typical final stand | committed-artifact | `catalog/data/crops/corn.json` `planting` |
| 2 | Final-stand fraction is applied to the realized yield ceiling at planting | source-verified | `engine/crop-completion.ts` (`yieldPopulationFactor`), `engine/crop-zones.ts#plantZone` |
| 3 | Same-year prepared seedbed earns up to +8% establishment | source-verified | `engine/crop-interventions.ts#plantingSeedbedFactor`, `#SEEDEBED_ESTABLISHMENT_BONUS_PCT` |
| 4 | Planter depth and down-force are priced by crop-specific curves | source-verified | `engine/timing-curves#planterDepthFactor`; `engine/crop-interventions.ts#downForceEstablishmentFactor` |
| 5 | An overdue planter thins population and cuts seed quality; uneven emergence is priced | source-verified | `engine/crop-completion.ts` (`planterSeedErrorPct`, `unevenEmergencePenaltyPct`, `emergencePenalty`) |
| 6 | Mulch-before-till and post-sow roll inside 5 days each earn +2.5% (capped +5%) | source-verified | `engine/crop-completion.ts` (`mulchBeforeTill`, `rollInWindow`, `establishmentBonusPct`); `engine/yield.ts#MULCH_BONUS_LEG`, `#ROLL_BONUS_LEG`, `#MAX_ESTABLISHMENT_BONUS`; `engine/timing-curves.ts#MULCH_BONUS_CROPS` |
| 7 | A no-till field refuses `till`/`plow`; `set_tillage_system` exposes the policy | source-verified | `engine/tillage-policy.ts#TILLAGE_FORBIDDEN_OPERATIONS`, `#tillageConflictReason`, `#assertTillageSystem`; `tools/registry-work-orders.ts` (`till` gate) |
| 8 | Skipping a required plow after a root crop costs 15% stand health | source-verified | `engine/crop-completion.ts` (`plowPenaltyFactor = 0.85`), planting tool `PLOW_REQUIRED` |
| 9 | Spraying without a scouting read is refused on crops with a pest profile | source-verified | `tools/registry/field-work-resistance.ts#sprayThresholdBlock` -> `SCOUT_REQUIRED`; `tools/registry/field-work.ts#spray_field` |
| 10 | Resistance accrues per same-mode pass and is shared across uncleaned machines | source-verified | `engine/application-constraints.ts#RESISTANCE_ACCRUAL_PER_SAME_MODE_PASS`, `#resistanceStampAfterPass`, `#crossFieldResistanceUplift` |
| 11 | Sprayer set-up/over-application/overlap reduce efficacy | source-verified | `engine/agronomy-spray-efficacy.ts#sprayEfficacyForField`; `engine/sprayer-hygiene.ts#sprayEfficacyMultiplier` |
| 12 | PHI/REI/plant-back/buffer are label gates; PHI violation at harvest samples the lot and records a violation | source-verified | `tools/work-order-label-checks.ts#applySprayLabelChecks`, `#BLOCKING_LABEL_REASONS`; `engine/crop-completion-harvest.ts` (PHI loop) |
| 13 | A bloom insecticide beside foraging colonies costs 0.88 at harvest | source-verified | `engine/bees.ts#beeHazardYieldFactor`; `engine/crop-completion-harvest.ts#harvestBeeHazardFactor` |
| 14 | A wrong header costs 18% field loss plus 5% dockage | source-verified | `engine/harvest.ts#HEADER_MISMATCH_LOSS_PCT`, `#HEADER_MISMATCH_DOCKAGE_RATE`, `#headerMismatchOutcome` |
| 15 | Combine speed/concave/fan settings price rotor loss and cracked dockage | source-verified | `engine/harvest.ts#combineLossFromSettings`; `engine/machinery.ts#COMBINE_SETTING_WINDOWS`, `#combineRotorLossPct`, `#crackedGrainDockPct` |
| 16 | Zoned plant skips depth, down-force, seedbed, plate/meter, mulch, roll and final-planting void | source-verified | `engine/crop-zones.ts#plantZone`, `#validateZonePlant`; `engine/crop-zone-commit.ts` plant case |
| 17 | Runtime practice outcomes | runtime-probed: **none** | not re-probed |

## Complete trace

| Trace element | Record |
|---|---|
| Public tool / action and exact schema | `plant_field` (11, `*`), `spray_field` (15, M/A/E), `harvest_field` (17, `*`), `scout_field` (17.5, `*`), `set_tillage_system`, `configure_machine`, `start_work_order`/`activate_work_order`, `manage_work_windows`. |
| Registration / availability predicate | `TOOL_REGISTRY` + `availableToolsForState`; `hire_contractor` gated by external-labor policy; spray is phase M/A/E; closed work windows refuse spray/harvest. |
| Handler | `registry-work-order-planting.ts#createPlantingWorkOrder`/`#createZonedPlantingWorkOrder`; `field-work.ts#spray_field`; `registry-work-order-harvest.ts#createHarvestWorkOrder`; `crop-operations.ts#applyFieldOperationCompletion`; `crop-zone-commit.ts#applyZoneDECommit`. |
| Engine mutation | Stand population/seed quality/planting fitness, `field.seedbed*`, `lastMulch*`, `lastRoll*`, `tillageSystem`, `residueKgHa`, `compaction`, spray resistance records, `field.rei`, violation records, machinery condition/hours. |
| Scheduler / Night caller | `scheduler/index.ts#createSchedulerSystem` (dispatch, costs, completion); `machinery-system.ts#createMachinerySystem` (wear/calibration); `application-constraints.ts` resistance stamps at completion. |
| Persisted state / invariants | `CropStand` population/quality, `FieldState` seedbed/tillage/mulch/roll/rei, `WorkOrderState.effectData`, `machinery.machines`; `assertCropStands`, `assertTillageState`, `assertConditions`, `assertWorkOrders`. |
| Observation / alert | `get_field_status` (`seedbedPrepared`, `seedbedQuality`, `seedbedCurrentYear`, `tillageSystem`, `rei`, `sprayApplications`, `weedSeedbank`, `herbicideCarryover`); spray result `ignoredArgs`/`warnings`; `get_crop_protection_label`. |
| Ledger / NAV settlement | Seed, fuel, machinery wear and repairs post to the ledger; practices change lot quantity/value and machinery resale (NAV). |
| Exact source symbol | `engine/crop-interventions.ts#plantingSeedbedFactor`, `#downForceEstablishmentFactor`; `engine/crop-completion.ts#applyPlantCompletion`; `engine/crop-zones.ts#plantZone`; `engine/tillage-policy.ts#TILLAGE_FORBIDDEN_OPERATIONS`; `engine/harvest.ts#combineLossFromSettings`, `#headerMismatchOutcome`. |
| Evidence class | source-verified + committed-artifact; runtime **not re-probed**. |

## Findings

- **FB-CORN-02 (High)** - `plantZone` never consumes `planterDepthFactor`,
  `downForceEstablishmentFactor`, `plantingSeedbedFactor`, plate/meter setup,
  mulch/roll bonus or the final-planting void factor. On the opening zoned
  field a badly set planter and a post-deadline planting are both effectively
  free, while the whole-field path prices each.
- **FB-CORN-13 (Medium)** - a harvest order with no `headerId` passes
  `machineCapabilityVerdict` when *any* fleet machine covers corn
  (`catalogScopedImplement` fallback for non-root crops), so the owned but
  unbound `corn_header_8row` legalizes a headerless combine. The matched-header
  requirement and the 18% mismatch branch are avoidable by omission.
- **FB-CORN-14 (Medium)** - a stored grain lot can be grade-aged twice per
  Night: once by `market-system.ts` (`grainGradeAfterAging` from shrink), then
  again by `#ageStoredGrainGradesNight` (`grainGradeAfterStorageDays` from
  elapsed days). Corn is `storage_sensitive`, so its 1.5x aging amplifies this.

Also source-verified: a no-till `till` order is refused; spraying without
scouting is refused on corn (it has three pest profiles).
