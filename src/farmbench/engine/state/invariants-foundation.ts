/** Validates optional foundation seams without implementing chunk mechanics. */
import { FOUNDATION_EFFECT_WHITELISTS } from '../scheduler/work-orders.ts';
import {
  type ApiarySeamState,
  COMBINE_BOUNDS,
  FOUNDATION_BOUNDS,
  GROWTH_STAGE_AT_APPLICATION,
  HIVE_SITE_KINDS,
  LIME_STATUSES,
  MACHINE_PHYSICS_BOUNDS,
  PARTS_STATUSES,
  SEED_STORAGE_CONDITIONS,
  SPRAYER_BOUNDS,
  TASK_KINDS,
  type WorkerSeamState,
} from './foundation-seams.ts';
import type { FarmState } from './types.ts';

const GROWTH_STAGES = new Set<string>(GROWTH_STAGE_AT_APPLICATION);
const LIME = new Set<string>(LIME_STATUSES);
const TASKS = new Set<string>(TASK_KINDS);
const SITES = new Set<string>(HIVE_SITE_KINDS);
const PARTS = new Set<string>(PARTS_STATUSES);
const STORAGE = new Set<string>(SEED_STORAGE_CONDITIONS);
const EFFECT_GROWTH = new Set<string>(
  FOUNDATION_EFFECT_WHITELISTS.growthStages as readonly string[],
);
const EFFECT_VERIFY = new Set<string>(
  FOUNDATION_EFFECT_WHITELISTS.verifyChecks as readonly string[],
);

/** Runs every optional foundation-seam structural check. */
export function assertFoundationSeams(state: FarmState): void {
  assertFieldSeams(state);
  assertInventorySeams(state);
  assertHerdSeams(state);
  assertMachineSeams(state);
  assertWaterSeams(state);
  assertWorkerSeams(state.workerSeams);
  assertApiarySeams(state.apiarySeams, state);
  assertTaskSeams(state);
  assertWorkOrderSeams(state);
}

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
            !boundedId(field.lime.spreaderId)))) ||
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
            !inRange(field.proteinInputs.proteinPct, 0, 100)))) ||
      (field.frostRiskFlag !== undefined &&
        typeof field.frostRiskFlag !== 'boolean') ||
      !optionalDate(field.winterisedYearIndex, field.winterisedDay) ||
      (field.pivotUniformityPct !== undefined &&
        !inRange(field.pivotUniformityPct, 0, 100))
    ) {
      throw new TypeError(`field ${field.id} has invalid foundation seams`);
    }
  }
}

function assertInventorySeams(state: FarmState): void {
  for (const lot of state.inventory) {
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

function assertMachineSeams(state: FarmState): void {
  for (const machine of state.machinery.machines) {
    const configure = machine.configure;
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
            !nonNegativeFinite(machine.combineSettings.sieveOpeningMm))))
    ) {
      throw new TypeError(
        `machine ${machine.machineId} has invalid foundation seams`,
      );
    }
  }
}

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
        !nonNegativeFinite(seam.cdlExemptMiles))
    ) {
      throw new TypeError(`worker seam ${seam.workerId} is invalid`);
    }
    ids.add(seam.workerId);
  }
}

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
      audit.instructionText.length >
        FOUNDATION_EFFECT_WHITELISTS.maxInstructionTextLength ||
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

function assertWorkOrderSeams(state: FarmState): void {
  for (const order of state.workOrders) {
    const effect = order.effectData;
    if (
      (order.instructionText !== undefined &&
        (order.instructionText.length === 0 ||
          order.instructionText.length >
            FOUNDATION_EFFECT_WHITELISTS.maxInstructionTextLength)) ||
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
          (effect.finalPlantingOverride !== undefined &&
            typeof effect.finalPlantingOverride !== 'boolean') ||
          !optionalMachinePhysics(effect))) ||
      (effect.kind === 'fertilize_soil' &&
        ((effect.growthStageAtApplication !== undefined &&
          !EFFECT_GROWTH.has(effect.growthStageAtApplication)) ||
          (effect.spreaderId !== undefined && !boundedId(effect.spreaderId)) ||
          (effect.incorporationPlanned !== undefined &&
            typeof effect.incorporationPlanned !== 'boolean'))) ||
      (effect.kind === 'lime_soil' &&
        ((effect.spreaderId !== undefined && !boundedId(effect.spreaderId)) ||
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
              effect.tankMixIds.length >
                FOUNDATION_EFFECT_WHITELISTS.maxTankMixIds ||
              effect.tankMixIds.some((id) => !boundedId(id)))) ||
          (effect.waterVolumeLPerAc !== undefined &&
            !inRange(
              effect.waterVolumeLPerAc,
              SPRAYER_BOUNDS.minWaterVolumeLPerAc,
              SPRAYER_BOUNDS.maxWaterVolumeLPerAc,
            )) ||
          (effect.expiredStockOverride !== undefined &&
            typeof effect.expiredStockOverride !== 'boolean'))) ||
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
          (effect.maturityAtCut !== undefined &&
            !inRange(effect.maturityAtCut, 0, 1)))) ||
      (effect.kind === 'haul_grain' &&
        ((effect.cdlExemptMiles !== undefined &&
          !nonNegativeFinite(effect.cdlExemptMiles)) ||
          (effect.roadRestrictedOverride !== undefined &&
            typeof effect.roadRestrictedOverride !== 'boolean'))) ||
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

function nonEmpty(value: string): boolean {
  return typeof value === 'string' && value.trim().length > 0;
}

function boundedId(value: string): boolean {
  return nonEmpty(value) && value.length <= FOUNDATION_BOUNDS.maxIdLength;
}

function nonNegativeInteger(value: number): boolean {
  return Number.isSafeInteger(value) && value >= 0;
}

function nonNegativeFinite(value: number): boolean {
  return Number.isFinite(value) && value >= 0;
}

function inRange(value: number, min: number, max: number): boolean {
  return Number.isFinite(value) && value >= min && value <= max;
}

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
