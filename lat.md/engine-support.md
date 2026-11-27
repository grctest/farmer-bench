# Engine support utilities

Effects, commands, physics, timing, calibration, and zone helpers are shared infrastructure behind domain systems.

These modules rarely own state transitions alone, but they define how operations plan, apply, and report. See [[simulation#Tick ordering]] for where they run.

## Effects and commands

Auditable effects and command plans keep mutations explicit and replayable.

[[src/farmbench/engine/effects.ts#PostEffect]] and sibling effect types describe state changes as data, with [[src/farmbench/engine/effects.ts#applyEffects]] committing them and [[src/farmbench/engine/effects.ts#hashEffects]] binding their order. [[src/farmbench/engine/commands.ts#CommandPlan]] plans, validates, and applies command-shaped actions with a log entry via [[src/farmbench/engine/commands.ts#executeCommand]].

## Advisories and evidence

Advisory reports grade standing, while evidence rows record exploit findings without NAV effect.

[[src/farmbench/engine/advisories.ts#advisorAdvice]] builds advice reports and [[src/farmbench/engine/advisories.ts#standingRating]] grades standing. [[src/farmbench/engine/evidence.ts#recordExploitEvidence]] stores evidence used by [[validity#Exploits, metamorphic, and counterfactual]].

## Memory and physics

Agent memory is bounded by section, and operation physics converts equipment into time and coverage.

[[src/farmbench/engine/memory.ts#MEMORY_SECTIONS]] and [[src/farmbench/engine/memory.ts#MEMORY_SECTION_ENTRY_LIMIT]] bound memory, while [[src/farmbench/engine/physics.ts#planOperation]] and [[src/farmbench/engine/physics.ts#planZoneOperation]] compute duration, fuel, and coverage.

## Timing and task assignment

Planting windows and chore instructions shape yield and labor.

[[src/farmbench/engine/timing-curves.ts#plantingDateYieldFactor]] penalizes late planting, and [[src/farmbench/engine/timing-curves.ts#soilTemperatureGate]] blocks cold soils. [[src/farmbench/engine/task-assignments.ts#TASK_KIND_SPECS]] defines chores and [[src/farmbench/engine/task-assignments.ts#MIN_INSTRUCTION_WORDS]] sets instruction quality. [[src/farmbench/engine/task-assignments.ts#scoreTaskInstruction]] and [[src/farmbench/engine/task-assignments.ts#gradeTaskWork]] grade the instruction actually given, with [[src/farmbench/engine/task-assignments.ts#instructionWordCount]] and [[src/farmbench/engine/task-assignments.ts#mentionsWorkId]] checking detail. [[src/farmbench/engine/task-assignments.ts#scoreWorkInstruction]] and the runner's delegation scorer both delegate to `scoreTaskInstruction`, so all instruction consumers share one implementation. Vague or onboarding hours surcharge effective effort, but the task ticket records only the required-hours portion in `progressHours` and the excess in `wastedHours`, keeping it inside the delegation invariant. Attendance is rolled by [[src/farmbench/engine/task-assignments.ts#rollTaskAttendance]] with [[src/farmbench/engine/task-assignments.ts#noShowProbFor]] and [[src/farmbench/engine/task-assignments.ts#reliabilityScoreFor]]; cover factors such as [[src/farmbench/engine/task-assignments.ts#sprayGuardCoverFactor]] and [[src/farmbench/engine/task-assignments.ts#unattendedLossCoverFactor]] decide loss liability, and [[src/farmbench/engine/task-assignments.ts#cdlGateForHaul]] enforces haul licensing.

## Scenario and seed commitment

Starting scenarios build state, and season seeds are committed and verified.

[[src/farmbench/engine/scenario.ts#buildStartingState]] builds the opening farm, with zone and grid helpers for realism. [[src/farmbench/engine/season-seed.ts#commitSeasonSeed]] and [[src/farmbench/engine/season-seed.ts#verifySeasonSeed]] hide the seed until disclosure.

## Rules and calibration

Operational rules and calibration adjustments tune machine and worker performance.

[[src/farmbench/engine/operational-rule-helpers.ts#workOrderResumePriority]] and [[src/farmbench/engine/operational-rule-helpers.ts#autoResumeAllowed]] encode resume policy. [[src/farmbench/engine/calibration-registry.ts#CalibrationBand]] registers claims, and [[src/farmbench/engine/calibration.ts#calibrationAdjustmentCents]] prices calibration errors. [[src/farmbench/engine/calibration.ts#CALIBRATION_KINDS]] lists calibrated machines and [[src/farmbench/engine/calibration.ts#calibrationDue]] plus [[src/farmbench/engine/calibration.ts#calibrationOverdue]] track the interval; uncalibrated equipment pays fuel and seed-error penalties such as [[src/farmbench/engine/calibration.ts#UNCALIBRATED_PLANTER_FUEL_UPLIFT_PCT]] and [[src/farmbench/engine/calibration.ts#planterSeedErrorPct]].

## Commerce and friction

Contractor rates, transaction friction, resale haircuts, and upkeep comparisons price real-world drag.

[[src/farmbench/engine/commercial-helpers.ts#contractorRate]] and [[src/farmbench/engine/contractor-capacity.ts#contractorBaseRateCents]] price custom work; [[src/farmbench/engine/contractor-capacity.ts#CONTRACTOR_SERVICE_LABELS]] publishes the display name of every [[src/farmbench/engine/contractor-capacity.ts#CONTRACTOR_SERVICE_IDS]] service for discovery readouts. [[src/farmbench/engine/transaction-friction.ts#bidAskSpreadCents]] and [[src/farmbench/engine/transaction-friction.ts#slippageCents]] model trading cost, while [[src/farmbench/engine/upkeep-compare.ts#compareUpkeepLedgers]] scores maintenance debt. [[src/farmbench/engine/transaction-friction.ts#transactionFeeCents]] and [[src/farmbench/engine/transaction-friction.ts#deliveryLagDays]] add fees and timing; [[src/farmbench/engine/transaction-friction.ts#machinePurchaseCents]], [[src/farmbench/engine/transaction-friction.ts#appraisalResaleCents]], and [[src/farmbench/engine/transaction-friction.ts#roundTripNetCents]] price machine flips, and [[src/farmbench/engine/transaction-friction.ts#forwardDefaultOutcome]] with [[src/farmbench/engine/transaction-friction.ts#forwardDefaultPenaltyCents]] handles forward default.

## Zones and spatial readers

Zone fan-out, pagination, zone NAV, and spatial health readers connect realism data to reports.

[[src/farmbench/engine/zone-fanout.ts#parseZoneScope]] normalizes zone scopes and [[src/farmbench/engine/zone-observability.ts#paginate]] pages large readers. [[src/farmbench/engine/realism/zone-nav.ts#zoneCropValues]] values zone crops, and [[src/farmbench/engine/realism/zone-observation.ts#zoneBriefingAlerts]] adds zone alerts. [[src/farmbench/engine/zone-fanout.ts#planPlantFanout]] and [[src/farmbench/engine/zone-fanout.ts#planHarvestFanout]] split a mixed field into per-zone outcomes with [[src/farmbench/engine/zone-fanout.ts#mixedFieldNotice]] for skipped zones; [[src/farmbench/engine/realism/zone-observation.ts#shouldWakeEarlyForAlerts]] and [[src/farmbench/engine/realism/zone-observation.ts#quietDayHint]] govern multi-day sleep around critical alerts.

## Zone commits and spatial health

Zone completion and spatial nutrient and spray health commit work into state.

[[src/farmbench/engine/scheduler/zone-commit.ts#applyZoneCompletion]] commits completed zones, and [[src/farmbench/engine/crop-zone-commit.ts#applyZoneDECommit]] applies directed-enterprise zone effects. [[src/farmbench/engine/spatial-nutrients-spray-health.ts#N_BURN_RATIO_TRIGGER]] and the spatial health readers bound nutrient burn, and [[src/farmbench/engine/spatial/grid-tick.ts#applyGridTickToState]] advances the live grid each tick. [[src/farmbench/engine/safety-system.ts#safetyIncidentRate]] and [[src/farmbench/engine/safety-system.ts#roadClosureDecision]] add road and incident constraints.
