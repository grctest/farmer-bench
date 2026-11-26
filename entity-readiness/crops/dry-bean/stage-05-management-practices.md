# Stage 5 — Management practices: best and worst

Seedbed, calibration, header, spray label/PHI/REI and traffic-override practices all mutate persisted state or price outcomes; the dry-bean fungicide window remains advisory because disease pressure is not settled for this crop.

## Evidence matrix

| Claim | Evidence class | Status | Source |
|---|---|---|---|
| Prepared seedbed, downforce, 105k seeds/ac, 80 L/ha reference, correct depth | source-verified + committed-artifact | PASS | `crop-interventions.ts#plantingSeedbedFactor#downForceEstablishmentFactor`; `dry_bean.json:33-43`; `registry-work-order-planting.ts` |
| Planter/sprayer/combine calibration overdue priced | source-verified | PASS | `calibration.ts:177-266`; `machinery-system.ts:471-477,643-703,778-789` |
| Label/PHI/REI/plant-back/buffer blocking; rates/wind drift advisory | source-verified | PASS | `work-order-label-checks.ts#applySprayLabelChecks#BLOCKING_LABEL_REASONS`; `crop-completion.ts:880-904` |
| Grain header 20 ft covers `dry_bean`; small-grain header mismatch priced | source-verified | PASS | `equipment.json:658-690`; `machinery.ts#headerCoversCrop:527-530`; `harvest.ts#headerMismatchOutcome#headerMismatchAtOrder` |
| Wet/frozen seedbed and forced traffic fail safely or price mud | source-verified | PASS | `field-work.ts:95,380`; `scheduler/work-orders.ts#trafficOverride`; `soil.ts#isTrafficable` |
| Dry-bean fungicide window changes persisted crop/quality state | source-verified | **FAIL (DB-04)** | `crop-completion.ts:1030-1089` (hasFungicide only read in wheat/barley/potato branches) |
| Rotation away from sunflower reduces pathogen pressure | source-verified | **FAIL (DB-03)** | `crop-quality.ts:567-589` same-crop only |

## Full trace

- **Public tool/action + exact schema.** `plant_field`/`spray_field`/`harvest_field`/`fertilise_field` and `manage_storage`, `configure_machine`, `scout_field`; required alternatives in `registry.ts:262-290`. `spray_field` schema admits product_id, rate_l_ac, nozzle/pressure/boom/water volume, ticket, buffer, read-back (`field-work.ts:120-136`).
- **Registration/availability predicate.** Single registrations, phase `*` or M/A/E; `spray_field` gated by `sprayThresholdBlock` handler check, not by hidden state (`field-work.ts:126-135`).
- **Handler.** `createPlantingWorkOrder` binds machine+operator or leaves a `QUEUED` order whose seed charge waits for activation (`registry-work-order-planting.ts:80-89,591-644`); `maybeActivateCropWorkOrder` annotates `enablingTool: activate_work_order`. `createHarvestWorkOrder` enforces maturity, trafficability, header scope and frost gate (`registry-work-order-harvest.ts:56-110,232-270`; `registry-work-order-activation.ts:837-852`).
- **Engine mutation.** On completion: `cropStand` establishment, soil residue/compaction, spray applications/PHI residues, machine calibration debits, combine loss, lot minting (`crop-completion.ts:743-1390`; `machinery-system.ts`). Rejected work does not mint a lot (`applyHarvestCompletion` throws before lot creation when maturity/price mismatch).
- **Scheduler/Night caller.** `createSchedulerSystem` executes and gates completion (`systems.ts:166`; `scheduler/index.ts#runScheduler`); Night automations resume held orders via `autoResumeDecision` (`carry-over.ts`).
- **Persisted state + invariants.** Work orders, machine stamps, spray residues and notices survive ticks; `assertStateInvariants` validates orders, applications and quantities (`invariants.ts:89,270-272`).
- **Observation/alert.** `buildObservation` publishes proposed orders with `activate_work_order`, breakdown/paused recovery alerts and deadlines (`tools.md`/`observe.ts`); `get_field_status` exposes calibration-related stand factors.
- **Ledger/NAV settlement.** Fuel/wear/seed/chemical costs post via `scheduler/index.ts` and completion handlers; graded lot value enters inventory NAV (`scoring.ts:452-454`).
- **Exact source symbols.** `engine/crop-interventions.ts#plantingSeedbedFactor#downForceEstablishmentFactor#sprayCoverageEfficacy#reiEntryOutcome`, `engine/calibration.ts#planterSeedErrorPct#sprayerOverapplyPct#combinedFuelBurnUpliftPct`, `engine/machinery.ts#checkMachineConfigure#headerCoversCrop#COMBINE_SETTING_WINDOWS`, `tools/work-order-label-checks.ts#applySprayLabelChecks#BLOCKING_LABEL_REASONS`, `tools/registry-work-order-planting.ts#isBoundWorkOrder#createPlantingWorkOrder`, `tools/registry-work-order-harvest.ts#createHarvestWorkOrder`.
- **Evidence class.** All wiring: source-verified. Equipment/seed reference: committed-artifact. Runtime not re-probed.

## Gate notes

Exposed/Reachable/Executed PASS; Effective **PARTIAL** (fungicide/rotation branches, DB-03/DB-04); Observable PASS; Settled PASS; Repeatable PASS.

## Stage verdict

**Partially functional.** Worst-practice guards are real and fail safely; the best-practice fungicide and rotation-away-from-sunflower benefits are not settled for dry beans.
