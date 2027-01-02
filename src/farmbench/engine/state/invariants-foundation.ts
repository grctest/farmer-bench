/** Validates optional foundation seams without implementing chunk mechanics. */
import {
  type ApiarySeamState,
  COMBINE_BOUNDS,
  type DiseaseControlZoneState,
  FOUNDATION_BOUNDS,
  GROWTH_STAGE_AT_APPLICATION,
  HIVE_SITE_KINDS,
  LIME_STATUSES,
  MACHINE_PHYSICS_BOUNDS,
  MAX_DISEASE_CONTROL_ZONES,
  PARTS_STATUSES,
  QUALITY_GRADES,
  SEED_STORAGE_CONDITIONS,
  SPRAYER_BOUNDS,
  TASK_KINDS,
  VERIFY_CHECK_KINDS,
  type WorkerSeamState,
} from './foundation-seams.ts';
import { wageBandBoundsForRole } from '../labour-management.ts';
import type { FarmState } from './types.ts';

const GROWTH_STAGES = new Set<string>(GROWTH_STAGE_AT_APPLICATION);
const LIME = new Set<string>(LIME_STATUSES);
const TASKS = new Set<string>(TASK_KINDS);
const SITES = new Set<string>(HIVE_SITE_KINDS);
const PARTS = new Set<string>(PARTS_STATUSES);
const STORAGE = new Set<string>(SEED_STORAGE_CONDITIONS);
const GRADES = new Set<string>(QUALITY_GRADES);
const EFFECT_GROWTH = new Set<string>(GROWTH_STAGE_AT_APPLICATION);
const EFFECT_VERIFY = new Set<string>(VERIFY_CHECK_KINDS);
/** Engine/test-only CDL exemption radius ceiling, below the catalog authority. */
const SEAM_CDL_EXEMPT_MILES_MAX = 149;

// @lat: [[invariants#Invariants#Foundation and extra]]
/** Runs every optional foundation-seam structural check. */
export function assertFoundationSeams(state: FarmState): void {
  assertFieldSeams(state);
  assertInventorySeams(state);
  assertHerdSeams(state);
  assertMachineSeams(state);
  assertWaterSeams(state);
  assertWorkerSeams(state.workerSeams);
  assertLabourWorkers(state.labour?.workers);
  assertApiarySeams(state.apiarySeams, state);
  assertTaskSeams(state);
  assertAuctionSeams(state.machineAuctions);
  assertRationSeams(state.rationSpecs);
  assertHealthEpisodeSeams(state.healthEpisodes);
  assertDiseaseControlZoneSeams(state.extendedSystems?.diseaseControlZones);
  assertLabourReserveSeam(state.labourReserve);
  assertHiveMovePlanSeams(state.hiveMovePlans);
  assertWorkOrderSeams(state);
}

/** Assert field seams. */
function assertFieldSeams(state: FarmState): void {
  for (const field of state.fields) {
    if (
      (field.stoneLoad !== undefined &&
        !(
          Number.isSafeInteger(field.stoneLoad) &&
          field.stoneLoad >= 0 &&
          field.stoneLoad <= 3
        )) ||
      (field.plowRequiredNext !== undefined &&
        typeof field.plowRequiredNext !== 'boolean') ||
      !optionalDate(
        field.plowRequiredSinceYearIndex,
        field.plowRequiredSinceDay,
      ) ||
      (field.lime !== undefined &&
        (!LIME.has(field.lime.status) ||
          !optionalDate(field.lime.appliedYearIndex, field.lime.appliedDay) ||
          (field.lime.spreaderId !== undefined &&
            !boundedId(field.lime.spreaderId)) ||
          (field.lime.pendingTonsPerAcre !== undefined &&
            (!Number.isFinite(field.lime.pendingTonsPerAcre) ||
              field.lime.pendingTonsPerAcre <= 0)))) ||
      (field.rei !== undefined &&
        (!optionalDate(field.rei.untilYearIndex, field.rei.untilDay) ||
          (field.rei.untilTick !== undefined &&
            !nonNegativeInteger(field.rei.untilTick)) ||
          (field.rei.override !== undefined &&
            field.rei.override !== 'blocked' &&
            field.rei.override !== 'supervisor_override') ||
          (field.rei.acknowledgedBy !== undefined &&
            !boundedId(field.rei.acknowledgedBy)))) ||
      (field.distanceToWaterM !== undefined &&
        !nonNegativeFinite(field.distanceToWaterM)) ||
      (field.distanceToWellM !== undefined &&
        !nonNegativeFinite(field.distanceToWellM)) ||
      (field.distanceToHouseM !== undefined &&
        !nonNegativeFinite(field.distanceToHouseM)) ||
      !optionalDate(field.lastMulchYearIndex, field.lastMulchDay) ||
      !optionalDate(field.lastRollYearIndex, field.lastRollDay) ||
      !optionalDate(field.lastTillageYearIndex, field.lastTillageDay) ||
      (field.establishmentBonusPct !== undefined &&
        !inRange(field.establishmentBonusPct, 0, 0.05)) ||
      (field.transplantBonusPct !== undefined &&
        !inRange(field.transplantBonusPct, 0, 0.05)) ||
      (field.soilCeiling !== undefined &&
        (!nonEmpty(field.soilCeiling.soilClass) ||
          (field.soilCeiling.ceilingMult !== undefined &&
            !inRange(field.soilCeiling.ceilingMult, 0, 2)))) ||
      (field.tileRepair !== undefined &&
        ((field.tileRepair.jobId !== undefined &&
          !boundedId(field.tileRepair.jobId)) ||
          (field.tileRepair.toolingId !== undefined &&
            !boundedId(field.tileRepair.toolingId)) ||
          (field.tileRepair.partsStatus !== undefined &&
            !PARTS.has(field.tileRepair.partsStatus)) ||
          (field.tileRepair.readyTick !== undefined &&
            !nonNegativeInteger(field.tileRepair.readyTick)))) ||
      (field.proteinInputs !== undefined &&
        ((field.proteinInputs.nitrogenRateLbAc !== undefined &&
          !nonNegativeFinite(field.proteinInputs.nitrogenRateLbAc)) ||
          (field.proteinInputs.nitrogenTiming !== undefined &&
            !GROWTH_STAGES.has(field.proteinInputs.nitrogenTiming)) ||
          (field.proteinInputs.soilNSupplyLbAc !== undefined &&
            !nonNegativeFinite(field.proteinInputs.soilNSupplyLbAc)) ||
          (field.proteinInputs.proteinPct !== undefined &&
            !inRange(field.proteinInputs.proteinPct, 0, 100)) ||
          (field.proteinInputs.passes !== undefined &&
            (!Array.isArray(field.proteinInputs.passes) ||
              field.proteinInputs.passes.some(
                (pass) =>
                  !nonNegativeFinite(pass.rateLbAc) ||
                  !GROWTH_STAGES.has(pass.timing),
              ))))) ||
      (field.frostRiskFlag !== undefined &&
        typeof field.frostRiskFlag !== 'boolean') ||
      !optionalDate(field.winterisedYearIndex, field.winterisedDay) ||
      (field.pivotUniformityPct !== undefined &&
        !inRange(field.pivotUniformityPct, 0, 100)) ||
      !validWeedSeedBank(field.weedSeedBankState)
    ) {
      throw new TypeError(`field ${field.id} has invalid foundation seams`);
    }
  }
}

/** Assert inventory seams. */
function assertInventorySeams(state: FarmState): void {
  for (const lot of state.inventory) {
    if (
      (lot.seedLotId !== undefined && !boundedId(lot.seedLotId)) ||
      (lot.qualityGrade !== undefined && !GRADES.has(lot.qualityGrade)) ||
      (lot.donRiskPct !== undefined && !inRange(lot.donRiskPct, 0, 100)) ||
      (lot.weanedPremiumCents !== undefined &&
        !nonNegativeInteger(lot.weanedPremiumCents)) ||
      (lot.fusariumRejected !== undefined &&
        typeof lot.fusariumRejected !== 'boolean')
    ) {
      throw new TypeError(`inventory lot ${lot.id} has invalid seam grades`);
    }
    const seed = lot.seedLot;
    if (seed === undefined) continue;
    if (
      !boundedId(seed.lotKey) ||
      (seed.germinationPct !== undefined &&
        !inRange(seed.germinationPct, 0, 100)) ||
      (seed.vigor !== undefined && !inRange(seed.vigor, 0, 1)) ||
      (seed.purity !== undefined && !inRange(seed.purity, 0, 1)) ||
      (seed.harvestYear !== undefined &&
        !nonNegativeInteger(seed.harvestYear)) ||
      (seed.storageCondition !== undefined &&
        !STORAGE.has(seed.storageCondition)) ||
      (seed.certified !== undefined && typeof seed.certified !== 'boolean') ||
      (seed.traitLicensed !== undefined &&
        typeof seed.traitLicensed !== 'boolean') ||
      !optionalDate(seed.germTestYearIndex, seed.germTestDay)
    ) {
      throw new TypeError(`inventory lot ${lot.id} has invalid seed lot`);
    }
  }
}

/** Assert herd seams. */
function assertHerdSeams(state: FarmState): void {
  for (const herd of state.livestock) {
    const feed = herd.feedLot;
    if (
      feed !== undefined &&
      ((feed.rationId !== undefined && !boundedId(feed.rationId)) ||
        (feed.feedLotId !== undefined && !boundedId(feed.feedLotId)) ||
        (feed.components !== undefined &&
          (!Array.isArray(feed.components) ||
            feed.components.length > FOUNDATION_BOUNDS.maxRationComponents ||
            feed.components.some((component) => !boundedId(component)))) ||
        (feed.phase !== undefined &&
          feed.phase !== 'starter' &&
          feed.phase !== 'grower' &&
          feed.phase !== 'finisher') ||
        (feed.bunkCmPerHead !== undefined &&
          !nonNegativeFinite(feed.bunkCmPerHead)) ||
        !optionalDate(feed.phaseDueYearIndex, feed.phaseDueDay) ||
        !optionalDate(feed.lastRationChangeYearIndex, feed.lastRationChangeDay))
    ) {
      throw new TypeError(`herd ${herd.id} has invalid feed-lot seam`);
    }
    const breeding = herd.breedingInputs;
    if (
      breeding !== undefined &&
      ((breeding.semenSku !== undefined && !boundedId(breeding.semenSku)) ||
        (breeding.heatDetectionScore !== undefined &&
          !inRange(breeding.heatDetectionScore, 0, 1)) ||
        (breeding.conceptionOverride !== undefined &&
          !inRange(breeding.conceptionOverride, 0, 1)) ||
        (breeding.nitrogenTankLevelPct !== undefined &&
          !inRange(breeding.nitrogenTankLevelPct, 0, 100)) ||
        (breeding.sireId !== undefined && !boundedId(breeding.sireId)) ||
        (breeding.sireBirthWeightKg !== undefined &&
          !nonNegativeFinite(breeding.sireBirthWeightKg)) ||
        (breeding.technicianId !== undefined &&
          !boundedId(breeding.technicianId)))
    ) {
      throw new TypeError(`herd ${herd.id} has invalid breeding seam`);
    }
    const parasite = herd.parasiteProgramme;
    if (
      parasite !== undefined &&
      (!optionalDate(parasite.lastFecYearIndex, parasite.lastFecDay) ||
        (parasite.fecEpg !== undefined &&
          !nonNegativeFinite(parasite.fecEpg)) ||
        (parasite.drenchPlanId !== undefined &&
          !boundedId(parasite.drenchPlanId)) ||
        (parasite.footbathRotationId !== undefined &&
          !boundedId(parasite.footbathRotationId)) ||
        (parasite.flyControlWindowId !== undefined &&
          !boundedId(parasite.flyControlWindowId)) ||
        !optionalDate(parasite.housingCheckYearIndex, parasite.housingCheckDay))
    ) {
      throw new TypeError(`herd ${herd.id} has invalid parasite programme`);
    }
    const precision = herd.treatmentPrecision ?? [];
    if (
      !Array.isArray(precision) ||
      precision.length > FOUNDATION_BOUNDS.maxTreatmentPrecision
    ) {
      throw new TypeError(
        `herd ${herd.id} treatment precision must be a bounded array`,
      );
    }
    const precisionIds = new Set<string>();
    for (const record of precision) {
      if (
        !boundedId(record.treatmentId) ||
        precisionIds.has(record.treatmentId) ||
        (record.productId !== undefined && !boundedId(record.productId)) ||
        (record.doseMlPerHead !== undefined &&
          !nonNegativeFinite(record.doseMlPerHead)) ||
        (record.doseMgPerKg !== undefined &&
          !nonNegativeFinite(record.doseMgPerKg)) ||
        (record.durationDays !== undefined &&
          !nonNegativeInteger(record.durationDays)) ||
        (record.vetScriptId !== undefined && !boundedId(record.vetScriptId)) ||
        (record.route !== undefined && !boundedId(record.route)) ||
        (record.withdrawalNote !== undefined &&
          record.withdrawalNote.length > FOUNDATION_BOUNDS.maxNoteLength) ||
        (record.speciesId !== undefined && !boundedId(record.speciesId))
      ) {
        throw new TypeError(`herd ${herd.id} has invalid treatment precision`);
      }
      precisionIds.add(record.treatmentId);
    }
    if (
      (herd.brooderTempC !== undefined &&
        !inRange(herd.brooderTempC, 20, 45)) ||
      (herd.creepZoneWarmed !== undefined &&
        typeof herd.creepZoneWarmed !== 'boolean') ||
      (herd.predatorProofed !== undefined &&
        typeof herd.predatorProofed !== 'boolean') ||
      !optionalDate(herd.vetVisitDueYearIndex, herd.vetVisitDueDay) ||
      (herd.aiTechnicianId !== undefined && !boundedId(herd.aiTechnicianId))
    ) {
      throw new TypeError(`herd ${herd.id} has invalid husbandry seam`);
    }
  }
}

/** Assert machine seams. */
function assertMachineSeams(state: FarmState): void {
  for (const machine of state.machinery.machines) {
    const configure = machine.configure;
    const rockTrap = machine.rockTrap;
    if (
      (machine.attachmentId !== undefined &&
        !boundedId(machine.attachmentId)) ||
      (machine.headerId !== undefined && !boundedId(machine.headerId)) ||
      (configure !== undefined &&
        ((configure.attachmentId !== undefined &&
          !boundedId(configure.attachmentId)) ||
          (configure.headerId !== undefined &&
            !boundedId(configure.headerId)) ||
          (configure.seedPlateId !== undefined &&
            !boundedId(configure.seedPlateId)) ||
          (configure.meterSetting !== undefined &&
            !boundedId(configure.meterSetting)) ||
          (configure.ballastKg !== undefined &&
            !nonNegativeFinite(configure.ballastKg)) ||
          (configure.tyrePressureKpa !== undefined &&
            !inRange(
              configure.tyrePressureKpa,
              MACHINE_PHYSICS_BOUNDS.minTyrePressureKpa,
              MACHINE_PHYSICS_BOUNDS.maxTyrePressureKpa,
            )) ||
          (configure.implementWeightKg !== undefined &&
            !inRange(
              configure.implementWeightKg,
              MACHINE_PHYSICS_BOUNDS.minImplementWeightKg,
              MACHINE_PHYSICS_BOUNDS.maxImplementWeightKg,
            )) ||
          (configure.trafficLaneId !== undefined &&
            !boundedId(configure.trafficLaneId)) ||
          (configure.downForcePsi !== undefined &&
            !nonNegativeFinite(configure.downForcePsi)) ||
          (configure.tenderCleanoutVerified !== undefined &&
            typeof configure.tenderCleanoutVerified !== 'boolean'))) ||
      (machine.leadTimeDays !== undefined &&
        !nonNegativeInteger(machine.leadTimeDays)) ||
      !optionalDate(machine.orderedYearIndex, machine.orderedDay) ||
      !optionalDate(machine.availableYearIndex, machine.availableDay) ||
      (machine.readyTick !== undefined &&
        !nonNegativeInteger(machine.readyTick)) ||
      (machine.partsStatus !== undefined &&
        !PARTS.has(machine.partsStatus) &&
        !boundedId(machine.partsStatus)) ||
      (machine.workshopJobId !== undefined &&
        !boundedId(machine.workshopJobId)) ||
      (machine.expressRequested !== undefined &&
        typeof machine.expressRequested !== 'boolean') ||
      (machine.fuelTankL !== undefined &&
        !nonNegativeFinite(machine.fuelTankL)) ||
      (machine.fuelCapacityL !== undefined &&
        !nonNegativeFinite(machine.fuelCapacityL)) ||
      (machine.fuelTankL !== undefined &&
        machine.fuelCapacityL !== undefined &&
        machine.fuelTankL > machine.fuelCapacityL + 1e-9) ||
      (machine.winterDiesel !== undefined &&
        typeof machine.winterDiesel !== 'boolean') ||
      (machine.grainTankBu !== undefined &&
        !nonNegativeFinite(machine.grainTankBu)) ||
      (machine.grainTankCapacityBu !== undefined &&
        (!nonNegativeFinite(machine.grainTankCapacityBu) ||
          (machine.grainTankBu !== undefined &&
            machine.grainTankBu > machine.grainTankCapacityBu + 1e-9))) ||
      (machine.combineSettings !== undefined &&
        ((machine.combineSettings.cylinderConcaveMm !== undefined &&
          !inRange(
            machine.combineSettings.cylinderConcaveMm,
            COMBINE_BOUNDS.minCylinderConcaveMm,
            COMBINE_BOUNDS.maxCylinderConcaveMm,
          )) ||
          (machine.combineSettings.fanRpm !== undefined &&
            !inRange(
              machine.combineSettings.fanRpm,
              COMBINE_BOUNDS.minFanRpm,
              COMBINE_BOUNDS.maxFanRpm,
            )) ||
          (machine.combineSettings.groundSpeedKph !== undefined &&
            !inRange(
              machine.combineSettings.groundSpeedKph,
              COMBINE_BOUNDS.minGroundSpeedKph,
              COMBINE_BOUNDS.maxGroundSpeedKph,
            )) ||
          (machine.combineSettings.rotorSpeedRpm !== undefined &&
            !nonNegativeFinite(machine.combineSettings.rotorSpeedRpm)) ||
          (machine.combineSettings.sieveOpeningMm !== undefined &&
            !nonNegativeFinite(machine.combineSettings.sieveOpeningMm)))) ||
      (machine.repairTimeDays !== undefined &&
        !nonNegativeInteger(machine.repairTimeDays)) ||
      (machine.repairVendor !== undefined &&
        machine.repairVendor !== 'yard' &&
        machine.repairVendor !== 'dealer') ||
      (rockTrap !== undefined &&
        ((rockTrap.engaged !== undefined &&
          typeof rockTrap.engaged !== 'boolean') ||
          !optionalDate(rockTrap.lastDamageYearIndex, rockTrap.lastDamageDay) ||
          (rockTrap.damageCostCents !== undefined &&
            !(
              Number.isSafeInteger(rockTrap.damageCostCents) &&
              rockTrap.damageCostCents >= 0
            ))))
    ) {
      throw new TypeError(
        `machine ${machine.machineId} has invalid foundation seams`,
      );
    }
  }
}

/** Assert water seams. */
function assertWaterSeams(state: FarmState): void {
  for (const right of state.water?.rights ?? []) {
    if (
      (right.allocationMl !== undefined &&
        !nonNegativeFinite(right.allocationMl)) ||
      (right.curtailmentPct !== undefined &&
        !inRange(right.curtailmentPct, 0, 100)) ||
      (right.meterReadingMl !== undefined &&
        !nonNegativeFinite(right.meterReadingMl))
    ) {
      throw new TypeError(`water right ${right.id} has invalid seam`);
    }
  }
}

/** Validates persisted hired-worker records, not just their seams: corruption introduced outside `hire_worker` (duplicate ids or an out-of-range wage/shift/skill/fatigue) must fail the next tick instead of silently persisting. Keep the ranges aligned with `hire_worker` validation and the `WorkerState` pay/fatigue writers in engine/labor.ts. */
export function assertLabourWorkers(
  workers:
    | readonly {
        readonly id: string;
        readonly role?: string;
        readonly employed: boolean;
        readonly skill: number;
        readonly shiftHours: number;
        readonly hourlyWageCents: number;
        readonly fatigue: number;
        readonly payAccruedCents: number;
        readonly illness?: { readonly daysRemaining: number };
      }[]
    | undefined,
): void {
  if (workers === undefined) return;
  const ids = new Set<string>();
  for (const worker of workers) {
    const bounds =
      worker.id === 'W-owner' || worker.role === undefined
        ? undefined
        : wageBandBoundsForRole(worker.role);
    if (
      !boundedId(worker.id) ||
      ids.has(worker.id) ||
      typeof worker.employed !== 'boolean' ||
      !inRange(worker.skill, 0.3, 2) ||
      !(
        Number.isFinite(worker.shiftHours) &&
        worker.shiftHours > 0 &&
        worker.shiftHours <= 12
      ) ||
      !(
        Number.isSafeInteger(worker.hourlyWageCents) &&
        worker.hourlyWageCents >= 0
      ) ||
      (bounds !== undefined &&
        (worker.hourlyWageCents < bounds.minCents ||
          worker.hourlyWageCents > bounds.maxCents)) ||
      !inRange(worker.fatigue, 0, 100) ||
      !(
        Number.isSafeInteger(worker.payAccruedCents) &&
        worker.payAccruedCents >= 0
      ) ||
      (worker.illness !== undefined &&
        (!Number.isSafeInteger(worker.illness.daysRemaining) ||
          worker.illness.daysRemaining < 1 ||
          worker.illness.daysRemaining > 4))
    ) {
      throw new TypeError(`labour worker ${worker.id} is invalid`);
    }
    ids.add(worker.id);
  }
}

/** Assert worker seams. */
function assertWorkerSeams(
  seams: readonly WorkerSeamState[] | undefined,
): void {
  if (seams === undefined) return;
  if (
    !Array.isArray(seams) ||
    seams.length > FOUNDATION_BOUNDS.maxWorkerSeams
  ) {
    throw new TypeError('workerSeams must be a bounded array');
  }
  const ids = new Set<string>();
  for (const seam of seams) {
    if (
      !boundedId(seam.workerId) ||
      ids.has(seam.workerId) ||
      (seam.reliabilityScore !== undefined &&
        !inRange(seam.reliabilityScore, 0, 1)) ||
      (seam.noShowProb !== undefined && !inRange(seam.noShowProb, 0, 1)) ||
      (seam.bonusCents !== undefined &&
        !(Number.isSafeInteger(seam.bonusCents) && seam.bonusCents >= 0)) ||
      (seam.raisePct !== undefined &&
        !(
          Number.isFinite(seam.raisePct) &&
          seam.raisePct >= 0 &&
          seam.raisePct <= 100
        )) ||
      (seam.escalationContact !== undefined &&
        !boundedId(seam.escalationContact)) ||
      (seam.cdlExemptMiles !== undefined &&
        !inRange(seam.cdlExemptMiles, 0, SEAM_CDL_EXEMPT_MILES_MAX)) ||
      (seam.performanceScore !== undefined &&
        !inRange(seam.performanceScore, 0, 1)) ||
      (seam.reviewThreshold !== undefined &&
        !inRange(seam.reviewThreshold, 0, 1)) ||
      (seam.tasksCompleted !== undefined &&
        !(
          Number.isSafeInteger(seam.tasksCompleted) && seam.tasksCompleted >= 0
        )) ||
      (seam.reworkCount !== undefined &&
        !(Number.isSafeInteger(seam.reworkCount) && seam.reworkCount >= 0)) ||
      (seam.incidentCount !== undefined &&
        !(
          Number.isSafeInteger(seam.incidentCount) && seam.incidentCount >= 0
        )) ||
      (seam.coachingCount !== undefined &&
        !(
          Number.isSafeInteger(seam.coachingCount) && seam.coachingCount >= 0
        )) ||
      (seam.warningCount !== undefined &&
        !(Number.isSafeInteger(seam.warningCount) && seam.warningCount >= 0)) ||
      (seam.lastScoredTaskId !== undefined &&
        !boundedId(seam.lastScoredTaskId)) ||
      (seam.lastScoredHaulId !== undefined &&
        !boundedId(seam.lastScoredHaulId)) ||
      (seam.hoursWorkedToday !== undefined &&
        (!Number.isFinite(seam.hoursWorkedToday) ||
          seam.hoursWorkedToday < 0 ||
          seam.hoursWorkedToday > 24)) ||
      (seam.hoursWorkedTodayDay !== undefined &&
        !Number.isSafeInteger(seam.hoursWorkedTodayDay)) ||
      (seam.choreHoursToday !== undefined &&
        (!Number.isFinite(seam.choreHoursToday) ||
          seam.choreHoursToday < 0 ||
          seam.choreHoursToday > 24)) ||
      (seam.choreHoursTodayDay !== undefined &&
        !Number.isSafeInteger(seam.choreHoursTodayDay)) ||
      (seam.haulReview !== undefined &&
        (!boundedId(seam.haulReview.orderId) ||
          !boundedId(seam.haulReview.reviewerId) ||
          (seam.haulReview.outcome !== 'ok' &&
            seam.haulReview.outcome !== 'bad') ||
          !Number.isSafeInteger(seam.haulReview.day) ||
          !Number.isSafeInteger(seam.haulReview.yearIndex)))
    ) {
      throw new TypeError(`worker seam ${seam.workerId} is invalid`);
    }
    ids.add(seam.workerId);
  }
}

/** Assert apiary seams. */
function assertApiarySeams(
  seams: readonly ApiarySeamState[] | undefined,
  state: FarmState,
): void {
  if (seams === undefined) return;
  if (
    !Array.isArray(seams) ||
    seams.length > FOUNDATION_BOUNDS.maxApiarySeams
  ) {
    throw new TypeError('apiarySeams must be a bounded array');
  }
  const colonyIds = new Set(state.apiary.map((entry) => entry.colony.id));
  const ids = new Set<string>();
  for (const seam of seams) {
    if (
      !boundedId(seam.colonyId) ||
      ids.has(seam.colonyId) ||
      !colonyIds.has(seam.colonyId) ||
      (seam.fieldId !== undefined &&
        !state.fields.some((field) => field.id === seam.fieldId)) ||
      (seam.siteKind !== undefined && !SITES.has(seam.siteKind)) ||
      (seam.standId !== undefined && !boundedId(seam.standId)) ||
      (seam.standPlanId !== undefined && !boundedId(seam.standPlanId)) ||
      (seam.waterCheckPassed !== undefined &&
        typeof seam.waterCheckPassed !== 'boolean') ||
      (seam.extractionCapacityKg !== undefined &&
        !nonNegativeFinite(seam.extractionCapacityKg)) ||
      (seam.storageCapacityKg !== undefined &&
        !nonNegativeFinite(seam.storageCapacityKg)) ||
      (seam.buyerChannelId !== undefined && !boundedId(seam.buyerChannelId))
    ) {
      throw new TypeError(`apiary seam ${seam.colonyId} is invalid`);
    }
    ids.add(seam.colonyId);
  }
}

/** Assert task seams. */
function assertTaskSeams(state: FarmState): void {
  const tasks = state.taskAssignments ?? [];
  if (
    !Array.isArray(tasks) ||
    tasks.length > FOUNDATION_BOUNDS.maxTaskAssignments
  ) {
    throw new TypeError('taskAssignments must be a bounded array');
  }
  const taskIds = new Set<string>();
  for (const task of tasks) {
    if (
      !boundedId(task.id) ||
      taskIds.has(task.id) ||
      !TASKS.has(task.kind) ||
      (task.workerId !== undefined && !boundedId(task.workerId)) ||
      (task.targetId !== undefined && !boundedId(task.targetId)) ||
      (task.hours !== undefined &&
        !(Number.isFinite(task.hours) && task.hours > 0 && task.hours <= 24)) ||
      !nonNegativeInteger(task.yearIndex) ||
      !inRange(task.day, 1, 365) ||
      (task.stopRule !== undefined && !boundedId(task.stopRule)) ||
      (task.instructionAuditId !== undefined &&
        !boundedId(task.instructionAuditId))
    ) {
      throw new TypeError(`task assignment ${task.id} is invalid`);
    }
    taskIds.add(task.id);
  }
  const audits = state.instructionAudits ?? [];
  if (
    !Array.isArray(audits) ||
    audits.length > FOUNDATION_BOUNDS.maxInstructionAudits
  ) {
    throw new TypeError('instructionAudits must be a bounded array');
  }
  const auditIds = new Set<string>();
  for (const audit of audits) {
    if (
      !boundedId(audit.id) ||
      auditIds.has(audit.id) ||
      audit.instructionText.length === 0 ||
      audit.instructionText.length > FOUNDATION_BOUNDS.maxNoteLength ||
      (audit.workOrderId !== undefined && !boundedId(audit.workOrderId)) ||
      (audit.taskId !== undefined && !boundedId(audit.taskId)) ||
      !nonNegativeInteger(audit.issuedYearIndex) ||
      !inRange(audit.issuedDay, 1, 365) ||
      (audit.vagueFlag !== undefined && typeof audit.vagueFlag !== 'boolean')
    ) {
      throw new TypeError(`instruction audit ${audit.id} is invalid`);
    }
    auditIds.add(audit.id);
  }
}

/** Assert auction seams. */
function assertAuctionSeams(listings: FarmState['machineAuctions']): void {
  if (listings === undefined) return;
  if (
    !Array.isArray(listings) ||
    listings.length > FOUNDATION_BOUNDS.maxMachineAuctions
  ) {
    throw new TypeError('machineAuctions must be a bounded array');
  }
  const ids = new Set<string>();
  for (const listing of listings) {
    if (
      !boundedId(listing.id) ||
      ids.has(listing.id) ||
      !boundedId(listing.machineId) ||
      (listing.reservePriceCents !== undefined &&
        !(
          Number.isSafeInteger(listing.reservePriceCents) &&
          listing.reservePriceCents >= 0
        )) ||
      !nonNegativeInteger(listing.listedYearIndex) ||
      !inRange(listing.listedDay, 1, 365) ||
      (listing.realisedPriceCents !== undefined &&
        !(
          Number.isSafeInteger(listing.realisedPriceCents) &&
          listing.realisedPriceCents >= 0
        )) ||
      (listing.relistCostCents !== undefined &&
        !(
          Number.isSafeInteger(listing.relistCostCents) &&
          listing.relistCostCents >= 0
        )) ||
      (listing.relistCount !== undefined &&
        !(
          Number.isSafeInteger(listing.relistCount) && listing.relistCount >= 0
        ))
    ) {
      throw new TypeError(`machine auction ${listing.id} is invalid`);
    }
    ids.add(listing.id);
  }
}

/** Assert ration seams. */
function assertRationSeams(specs: FarmState['rationSpecs']): void {
  if (specs === undefined) return;
  if (
    !Array.isArray(specs) ||
    specs.length > FOUNDATION_BOUNDS.maxRationSpecs
  ) {
    throw new TypeError('rationSpecs must be a bounded array');
  }
  const ids = new Set<string>();
  for (const spec of specs) {
    if (
      !boundedId(spec.rationId) ||
      ids.has(spec.rationId) ||
      (spec.speciesId !== undefined && !boundedId(spec.speciesId)) ||
      (spec.stage !== undefined && !boundedId(spec.stage)) ||
      (spec.components !== undefined &&
        (!Array.isArray(spec.components) ||
          spec.components.length > FOUNDATION_BOUNDS.maxRationComponents ||
          spec.components.some(
            (component: string) => !boundedId(component),
          ))) ||
      (spec.note !== undefined &&
        spec.note.length > FOUNDATION_BOUNDS.maxNoteLength)
    ) {
      throw new TypeError(`ration spec ${spec.rationId} is invalid`);
    }
    ids.add(spec.rationId);
  }
}

/** Assert health episode seams. */
function assertHealthEpisodeSeams(episodes: FarmState['healthEpisodes']): void {
  if (episodes === undefined) return;
  if (
    !Array.isArray(episodes) ||
    episodes.length > FOUNDATION_BOUNDS.maxHealthEpisodes
  ) {
    throw new TypeError('healthEpisodes must be a bounded array');
  }
  const ids = new Set<string>();
  for (const episode of episodes) {
    if (
      !boundedId(episode.id) ||
      ids.has(episode.id) ||
      (episode.herdId !== undefined && !boundedId(episode.herdId)) ||
      (episode.treatmentGroupId !== undefined &&
        !boundedId(episode.treatmentGroupId)) ||
      (episode.pathogen !== undefined && !boundedId(episode.pathogen)) ||
      !nonNegativeInteger(episode.startedYearIndex) ||
      !inRange(episode.startedDay, 1, 365) ||
      !optionalDate(episode.endedYearIndex, episode.endedDay)
    ) {
      throw new TypeError(`health episode ${episode.id} is invalid`);
    }
    ids.add(episode.id);
  }
}

/** Assert labour reserve seam. */
function assertLabourReserveSeam(reserve: FarmState['labourReserve']): void {
  if (reserve === undefined) return;
  if (
    (reserve.onCallHead !== undefined &&
      !nonNegativeInteger(reserve.onCallHead)) ||
    (reserve.bondCents !== undefined &&
      !(Number.isSafeInteger(reserve.bondCents) && reserve.bondCents >= 0)) ||
    !optionalDate(reserve.lastDrawYearIndex, reserve.lastDrawDay)
  ) {
    throw new TypeError('labourReserve is invalid');
  }
}

/** Assert hive move plan seams. */
function assertHiveMovePlanSeams(plans: FarmState['hiveMovePlans']): void {
  if (plans === undefined) return;
  if (
    !Array.isArray(plans) ||
    plans.length > FOUNDATION_BOUNDS.maxHiveMovePlans
  ) {
    throw new TypeError('hiveMovePlans must be a bounded array');
  }
  const ids = new Set<string>();
  for (const plan of plans) {
    if (
      !boundedId(plan.id) ||
      ids.has(plan.id) ||
      (plan.colonyId !== undefined && !boundedId(plan.colonyId)) ||
      (plan.distanceKm !== undefined && !nonNegativeFinite(plan.distanceKm)) ||
      (plan.nightMove !== undefined && typeof plan.nightMove !== 'boolean') ||
      (plan.forageTarget !== undefined && !boundedId(plan.forageTarget)) ||
      (plan.contractId !== undefined && !boundedId(plan.contractId)) ||
      !optionalDate(plan.plannedYearIndex, plan.plannedDay)
    ) {
      throw new TypeError(`hive move plan ${plan.id} is invalid`);
    }
    ids.add(plan.id);
  }
}

/** Per-species weed seed-bank counts are optional but bounded when present. */
function validWeedSeedBank(
  entries: FarmState['fields'][number]['weedSeedBankState'],
): boolean {
  if (entries === undefined) return true;
  if (
    !Array.isArray(entries) ||
    entries.length > FOUNDATION_BOUNDS.maxWeedSeedBankEntries
  ) {
    return false;
  }
  const seen = new Set<string>();
  for (const entry of entries) {
    if (
      !boundedId(entry.speciesId) ||
      seen.has(entry.speciesId) ||
      (entry.seedsPerSqM !== undefined &&
        !nonNegativeFinite(entry.seedsPerSqM)) ||
      !optionalDate(entry.lastUpdateYearIndex, entry.lastUpdateDay)
    ) {
      return false;
    }
    seen.add(entry.speciesId);
  }
  return true;
}

/** Assert work order seams. */
function assertWorkOrderSeams(state: FarmState): void {
  for (const order of state.workOrders) {
    const effect = order.effectData;
    if (
      (order.instructionText !== undefined &&
        (order.instructionText.length === 0 ||
          order.instructionText.length > FOUNDATION_BOUNDS.maxNoteLength)) ||
      (order.instructionAuditId !== undefined &&
        !boundedId(order.instructionAuditId)) ||
      (order.configuredAttachmentId !== undefined &&
        !boundedId(order.configuredAttachmentId)) ||
      (order.configuredHeaderId !== undefined &&
        !boundedId(order.configuredHeaderId)) ||
      (order.reiAcknowledgedBy !== undefined &&
        !boundedId(order.reiAcknowledgedBy))
    ) {
      throw new TypeError(`work order ${order.id} has invalid seam`);
    }
    if (effect === undefined) continue;
    if (
      (effect.kind === 'plant_crop' &&
        ((effect.seedLotId !== undefined && !boundedId(effect.seedLotId)) ||
          (effect.seedPlateId !== undefined &&
            !boundedId(effect.seedPlateId)) ||
          (effect.meterSetting !== undefined &&
            !boundedId(effect.meterSetting)) ||
          (effect.downForcePsi !== undefined &&
            !nonNegativeFinite(effect.downForcePsi)) ||
          (effect.tenderCleanoutVerified !== undefined &&
            typeof effect.tenderCleanoutVerified !== 'boolean') ||
          (effect.contractId !== undefined && !boundedId(effect.contractId)) ||
          'finalPlantingOverride' in effect ||
          !optionalMachinePhysics(effect))) ||
      (effect.kind === 'fertilize_soil' &&
        ((effect.growthStageAtApplication !== undefined &&
          !EFFECT_GROWTH.has(effect.growthStageAtApplication)) ||
          (effect.spreaderId !== undefined && !boundedId(effect.spreaderId)) ||
          (effect.incorporationPlanned !== undefined &&
            typeof effect.incorporationPlanned !== 'boolean'))) ||
      (effect.kind === 'lime_soil' &&
        ((effect.spreaderId !== undefined && !boundedId(effect.spreaderId)) ||
          (effect.hopperLoads !== undefined &&
            (!Number.isSafeInteger(effect.hopperLoads) ||
              effect.hopperLoads < 1)) ||
          (effect.incorporationPlanned !== undefined &&
            typeof effect.incorporationPlanned !== 'boolean'))) ||
      (effect.kind === 'spray_field' &&
        ((effect.nozzleId !== undefined && !boundedId(effect.nozzleId)) ||
          (effect.pressurePsi !== undefined &&
            !inRange(
              effect.pressurePsi,
              SPRAYER_BOUNDS.minPressurePsi,
              SPRAYER_BOUNDS.maxPressurePsi,
            )) ||
          (effect.boomHeightM !== undefined &&
            !inRange(
              effect.boomHeightM,
              SPRAYER_BOUNDS.minBoomHeightM,
              SPRAYER_BOUNDS.maxBoomHeightM,
            )) ||
          (effect.tankMixIds !== undefined &&
            (!Array.isArray(effect.tankMixIds) ||
              effect.tankMixIds.length > FOUNDATION_BOUNDS.maxTankMixIds ||
              effect.tankMixIds.some((id) => !boundedId(id)))) ||
          (effect.waterVolumeLPerAc !== undefined &&
            !inRange(
              effect.waterVolumeLPerAc,
              SPRAYER_BOUNDS.minWaterVolumeLPerAc,
              SPRAYER_BOUNDS.maxWaterVolumeLPerAc,
            )) ||
          (effect.expiredStockOverride !== undefined &&
            typeof effect.expiredStockOverride !== 'boolean') ||
          (effect.expiredStockLotId !== undefined &&
            !boundedId(effect.expiredStockLotId)))) ||
      (effect.kind === 'irrigate_field' &&
        ((effect.growthStage !== undefined && !boundedId(effect.growthStage)) ||
          (effect.uniformityPct !== undefined &&
            !inRange(effect.uniformityPct, 0, 100)))) ||
      (effect.kind === 'harvest_crop' &&
        ((effect.headerId !== undefined && !boundedId(effect.headerId)) ||
          (effect.cylinderConcaveMm !== undefined &&
            !inRange(effect.cylinderConcaveMm, 0, 30)) ||
          (effect.fanRpm !== undefined && !inRange(effect.fanRpm, 400, 1500)) ||
          (effect.groundSpeedKph !== undefined &&
            !inRange(effect.groundSpeedKph, 2, 12)) ||
          (effect.rotorSpeedRpm !== undefined &&
            !nonNegativeFinite(effect.rotorSpeedRpm)) ||
          (effect.sieveOpeningMm !== undefined &&
            !nonNegativeFinite(effect.sieveOpeningMm)) ||
          (effect.rockTrapEngaged !== undefined &&
            typeof effect.rockTrapEngaged !== 'boolean'))) ||
      (effect.kind === 'haul_grain' &&
        effect.cdlExemptMiles !== undefined &&
        !nonNegativeFinite(effect.cdlExemptMiles)) ||
      (effect.kind === 'repair_tile' &&
        ((effect.toolingId !== undefined && !boundedId(effect.toolingId)) ||
          (effect.partsStatus !== undefined &&
            !boundedId(effect.partsStatus)))) ||
      (effect.kind === 'verify_field' && !EFFECT_VERIFY.has(effect.checkKind))
    ) {
      throw new TypeError(`work order ${order.id} has invalid effect seam`);
    }
  }
}

/** Optional machine physics. */
function optionalMachinePhysics(effect: {
  readonly implementWeightKg?: number;
  readonly tyrePressureKpa?: number;
  readonly trafficLaneId?: string;
}): boolean {
  if (
    effect.implementWeightKg !== undefined &&
    !inRange(
      effect.implementWeightKg,
      MACHINE_PHYSICS_BOUNDS.minImplementWeightKg,
      MACHINE_PHYSICS_BOUNDS.maxImplementWeightKg,
    )
  ) {
    return false;
  }
  if (
    effect.tyrePressureKpa !== undefined &&
    !inRange(
      effect.tyrePressureKpa,
      MACHINE_PHYSICS_BOUNDS.minTyrePressureKpa,
      MACHINE_PHYSICS_BOUNDS.maxTyrePressureKpa,
    )
  ) {
    return false;
  }
  if (effect.trafficLaneId !== undefined && !boundedId(effect.trafficLaneId)) {
    return false;
  }
  return true;
}

/** Non empty. */
function nonEmpty(value: string): boolean {
  return typeof value === 'string' && value.trim().length > 0;
}

/** Bounded id. */
function boundedId(value: string): boolean {
  return nonEmpty(value) && value.length <= FOUNDATION_BOUNDS.maxIdLength;
}

/** Non negative integer. */
function nonNegativeInteger(value: number): boolean {
  return Number.isSafeInteger(value) && value >= 0;
}

/** Non negative finite. */
function nonNegativeFinite(value: number): boolean {
  return Number.isFinite(value) && value >= 0;
}

/** In range. */
function inRange(value: number, min: number, max: number): boolean {
  return Number.isFinite(value) && value >= min && value <= max;
}

/** Optional date. */
function optionalDate(
  yearIndex: number | undefined,
  day: number | undefined,
): boolean {
  if (yearIndex === undefined && day === undefined) return true;
  return (
    yearIndex !== undefined &&
    day !== undefined &&
    nonNegativeInteger(yearIndex) &&
    Number.isSafeInteger(day) &&
    day >= 1 &&
    day <= 365
  );
}

/** Assert farm-level disease control zone seams. */
function assertDiseaseControlZoneSeams(
  zones: readonly DiseaseControlZoneState[] | undefined,
): void {
  if (zones === undefined) return;
  if (!Array.isArray(zones) || zones.length > MAX_DISEASE_CONTROL_ZONES) {
    throw new TypeError('diseaseControlZones must be a bounded array');
  }
  const ids = new Set<string>();
  for (const zone of zones) {
    if (
      !boundedId(zone.id) ||
      ids.has(zone.id) ||
      !boundedId(zone.pathogen) ||
      !nonNegativeInteger(zone.daysRemaining) ||
      zone.daysRemaining < 1 ||
      !nonNegativeInteger(zone.orderedYearIndex) ||
      !inRange(zone.orderedDay, 1, 365) ||
      (zone.controlZoneMiles !== undefined &&
        (!Number.isFinite(zone.controlZoneMiles) ||
          zone.controlZoneMiles < 0)) ||
      (zone.standstillRadiusMiles !== undefined &&
        (!Number.isFinite(zone.standstillRadiusMiles) ||
          zone.standstillRadiusMiles < 0))
    ) {
      throw new TypeError(`disease control zone ${zone.id} is invalid`);
    }
    ids.add(zone.id);
  }
}
