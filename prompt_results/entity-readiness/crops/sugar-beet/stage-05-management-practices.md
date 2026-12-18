# Stage 5 — Management practices: best and worst (`sugar_beet`)

**Result: fully functional.** Gates E R X F O S P pass. Evidence: source-verified (no runtime probe).

## Evidence matrix

| Claim | Source symbol | Evidence class |
|---|---|---|
| Stone-free prepared seedbed, 55,000 seeds/ac, 0.65 stand, correct depth | `crop-interventions.ts#plantingSeedbedFactor`, `#downForceEstablishmentFactor`; `seed-populations.ts#seedPopulationForCrop`; `sugar_beet.json#planting` | source-verified |
| Irrigation, weed control, defoliation scheduling change persisted state | `field-work.ts#irrigate_field`/`#spray_field`; `crop-operations.ts#applySprayWorkOrder`, `#applyFertilizerWorkOrder`; `soil.ts#advanceWeedSeedbank`; `scheduler` work orders | source-verified |
| Label / PHI / REI compliance | `crop-interventions.ts#reiEntryOutcome` (supervisor override requires logged id; block entered anyway → illness + violation), `#sprayCoverageEfficacy`, `application-constraints.ts#weedStageFromSeedbank`, `tools/registry/field-work-resistance.ts#sprayResistanceDecision` | source-verified |
| Next-season plow scheduled, not optional | `field-history.ts#PLOW_OBLIGATION_HISTORY_MARKERS`; `scheduler/carry-over.ts#plowObligationResumeDecision`; `crop-completion.ts#1021` 0.85 penalty | source-verified |
| Crop-scoped lifter enforced by machine scope | `scheduler/machine-capability.ts#harvestImplementCoversCrop` (#90), `#machineCapabilityVerdict` (#112), root-crop bound-implement gate (#961-979); `equipment.json#beet_defoliator_lifter` `crop_scope: ['sugar_beet']`; `tools/registry/machinery.ts#127` | source-verified |
| Blocked work is recoverable, not paid-and-forgotten | `work orders` bind or queue before seed consumption (prompt §101 remediation); refusal codes carry `enablingTool` and leave state unchanged (`invokeToolInternal` witnesses pre/post hash) | source-verified |
| Generic lifter that bruises roots | `harvestQualityOverlay#diggerTypeId` bruise branch is potato-specific (#908-918); root breakage/tare for sugar beet flows from `sugarBeetQuality` tare and `harvestQualityOverlay#stoneStatePct`, not a generic-harvester label | source-verified (qualification below) |

## Complete trace

| Element | Current reality |
|---|---|
| Public tool / action + schema | `plant_field`, `spray_field`, `irrigate_field`, `fertilise_field`, `harvest_field` (`tools/registry/field-work.ts#291/370/470/589/646`) with whole-field and `zoneId`/`zones[]` scope; `scout_field`, `set_tillage_system` (#1693), `manage_harvest`, `manage_storage`, `hire_contractor`/`buy_machine`/`configure_machine`. Closed schemas via `registry.ts#844-905`. |
| Registration / availability | Single registry entries; phase locks via `toolsForPhase` (#1037), state gates via `availableToolsForState` (#1054); spray without a scouting read on a crop with a pest profile is refused with `ENABLING_TOOL_REQUIRED`/`SCOUT_REQUIRED`. |
| Handler → mutation | `field-work.ts` creates work orders; `crop-operations.ts#applySprayWorkOrder`/`#applyFertilizerWorkOrder`/`#applyFieldOperationCompletion` settle field state; `crop-completion.ts#applyPlantCompletion` settles stand/population/fitness. |
| Scheduler / Night caller | `scheduler/index.ts` binds machine/operator capacity, `machineCapabilityVerdict` gates activation and auto-dispatch; `agronomy.ts` per-tick irrigation/uptake/weed effects; Night pest/carryover pass. |
| Persisted state / invariant | `FieldState` (seedbed, weedSeedbank, herbicideCarryover, rei, tillageSystem, `plowRequiredNext`), `CropStand`, machine stamps; `assertStateInvariants` validates field/order/machine state. |
| Observation / alert | `get_field_status` publishes trafficability, pH, stone, weed/resistance/carryover, REI, plow-required alert; `scout_field` publishes cost-ordered weed advice; harvest forecast shows grade/value before the lift. |
| Ledger / NAV | Each intervention posts fuel/wear/labour/input debits keyed by order id (single-shot replay); rejected orders do not debit; NAV includes machinery/inventory. |
| Evidence class | source-verified. |

## Assessment

The best-practice path (prepared stone-free seedbed, correct population and depth, split N,
scouted sprays with REI compliance, timely defoliation via the scoped lifter, plow scheduled)
is simulated through persisted work-order state. Worst practice (wet/frozen seedbed,
untrafficable field, out-of-calibration planter/sprayer, skipped defoliation) fails through
gates and graded consequences rather than being silently accepted. One qualification: the
"generic lifter bruises roots" effect is explicitly implemented for potato (`diggerTypeId`
branch) and for sugar beets only through tare/stone-derived quality; the machine-scope gate
still rejects a non-scoped implement at binding time, so the bruise mechanism is not the
primary enforcement for sugar beets.
