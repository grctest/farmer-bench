/** Additional state invariant checks split out to keep module sizes manageable. */

import { MAX_FISH_PONDS } from '../animal-enterprises.ts';
import {
  isAutomationAssetKind,
  MAX_AUTOMATION_ASSETS,
} from '../automation-assets.ts';
import {
  isBeneficialId,
  MAX_BENEFICIAL_RELEASES_PER_FIELD,
} from '../beneficials.ts';
import { MAX_CROP_PLANS } from '../crop-plan.ts';
import { assertOrgHierarchy } from '../delegation.ts';
import {
  MAX_AGRITOURISM_EVENTS,
  MAX_ENERGY_SITES,
} from '../diversified-enterprises.ts';
import {
  isLabourFilingId,
  MAX_LABOUR_FILINGS,
  MAX_PPE_LINES,
  PPE_PROFILES,
} from '../labour-compliance.ts';
import {
  MAX_OWNER_EXPOSURE_EVENTS_PER_DAY,
  OWNER_EXPOSURE_KINDS,
} from '../owner-exposure.ts';
import { MAX_POSTHARVEST_LINES } from '../postharvest.ts';
import { MAX_OUTAGE_DAYS } from '../power-system.ts';
import { MAX_PROTECTED_STRUCTURES } from '../protected-cultivation.ts';
import {
  isRoutineProcedure,
  MAX_PROCEDURES_PER_HERD,
} from '../routine-husbandry.ts';
import { MAX_TRANSPLANT_BATCHES } from '../transplants.ts';
import { MAX_VRI_ZONES } from '../variable-irrigation.ts';
import { OWNER_CAPABILITIES } from '../wellbeing-system.ts';
import {
  isWildlifeControlId,
  MAX_WILDLIFE_CONTROLS_PER_FIELD,
  MAX_WILDLIFE_OBSERVATIONS_PER_FIELD,
} from '../wildlife.ts';
import type { FarmState } from './types.ts';

/** Validates crop/animal expansion seams. */
export function assertExpansionState(state: FarmState): void {
  for (const field of state.fields) {
    const rates = field.variableIrrigation;
    if (
      rates !== undefined &&
      (rates.length === 0 ||
        rates.length > MAX_VRI_ZONES ||
        rates.some(
          (rate) =>
            rate.zoneId.length === 0 ||
            !Number.isFinite(rate.factor) ||
            rate.factor < 0.5 ||
            rate.factor > 1.5,
        ))
    ) {
      throw new TypeError(`variable irrigation on ${field.id} is invalid`);
    }
  }
  const extended = state.extendedSystems;
  const postharvest = extended?.postharvest;
  if (postharvest !== undefined) {
    if (postharvest.lines.length > MAX_POSTHARVEST_LINES) {
      throw new TypeError('postharvest lines exceed their cap');
    }
    const dayKeys = Object.keys(postharvest.processedKg ?? {});
    if (
      dayKeys.length > 3 ||
      Object.values(postharvest.processedKg ?? {}).some((byLine) =>
        Object.values(byLine).some((kg) => !Number.isFinite(kg) || kg < 0),
      )
    ) {
      throw new TypeError('postharvest daily totals are invalid');
    }
    if (
      postharvest.lines.some(
        (line) =>
          line.kind.length === 0 ||
          !Number.isFinite(line.conditionPct) ||
          line.conditionPct < 0 ||
          line.conditionPct > 100,
      )
    ) {
      throw new TypeError('postharvest line is invalid');
    }
  }
  const batches = extended?.transplants?.batches ?? [];
  if (
    batches.length > MAX_TRANSPLANT_BATCHES ||
    batches.some(
      (batch) =>
        batch.cells < 1 ||
        batch.cropId.length === 0 ||
        batch.readyDay < 1 ||
        batch.readyDay > 365 ||
        batch.readyYearIndex < 0,
    )
  ) {
    throw new TypeError('transplant batches are invalid');
  }
  const structures = extended?.protectedStructures ?? [];
  if (structures.length > MAX_PROTECTED_STRUCTURES) {
    throw new TypeError('protected structures exceed their cap');
  }
  const fieldIds = new Set(state.fields.map((field) => field.id));
  if (
    structures.some(
      (structure) =>
        structure.kind.length === 0 || !fieldIds.has(structure.fieldId),
    )
  ) {
    throw new TypeError('protected structure is invalid');
  }
  const ponds = extended?.aquaculture?.ponds ?? [];
  if (ponds.length > MAX_FISH_PONDS) {
    throw new TypeError('fish ponds exceed their cap');
  }
  if (
    ponds.some(
      (pond) =>
        !Number.isFinite(pond.acres) ||
        pond.acres <= 0 ||
        (pond.fingerlings !== undefined &&
          (!Number.isSafeInteger(pond.fingerlings) || pond.fingerlings < 0)),
    )
  ) {
    throw new TypeError('fish pond is invalid');
  }
}

/** Validates diversified enterprise records. */
export function assertDiversifiedState(state: FarmState): void {
  const diversified = state.extendedSystems?.diversified;
  if (diversified === undefined) return;
  if (
    diversified.events.length > MAX_AGRITOURISM_EVENTS ||
    diversified.energySites.length > MAX_ENERGY_SITES
  ) {
    throw new TypeError('diversified enterprise collections exceed their caps');
  }
  if (
    diversified.events.some(
      (event) =>
        event.heads < 1 ||
        !Number.isSafeInteger(event.revenueCents) ||
        event.revenueCents < 0 ||
        event.day < 1 ||
        event.day > 365,
    )
  ) {
    throw new TypeError('agritourism event is invalid');
  }
  const fieldIds = new Set(state.fields.map((field) => field.id));
  if (
    diversified.energySites.some(
      (site) =>
        !fieldIds.has(site.fieldId) ||
        !Number.isSafeInteger(site.annualRevenueCents) ||
        site.annualRevenueCents < 0 ||
        site.decommissionLiabilityCents < 0,
    )
  ) {
    throw new TypeError('energy site is invalid');
  }
}

/** Validates automation assets, power state and employment compliance seams. */
export function assertLeverageState(state: FarmState): void {
  const assets = state.extendedSystems?.automationAssets?.assets ?? [];
  if (assets.length > MAX_AUTOMATION_ASSETS) {
    throw new TypeError('automationAssets exceeds its cap');
  }
  if (
    assets.some(
      (asset) =>
        !isAutomationAssetKind(asset.kind) ||
        !Number.isFinite(asset.conditionPct) ||
        asset.conditionPct < 0 ||
        asset.conditionPct > 100,
    )
  ) {
    throw new TypeError('automation asset is invalid');
  }
  const power = state.extendedSystems?.power;
  if (power !== undefined) {
    if (
      !Number.isSafeInteger(power.outageDaysRemaining) ||
      power.outageDaysRemaining < 0 ||
      power.outageDaysRemaining > MAX_OUTAGE_DAYS ||
      !Number.isFinite(power.generatorKw) ||
      power.generatorKw < 0 ||
      !Number.isFinite(power.generatorFuelL) ||
      power.generatorFuelL < 0
    ) {
      throw new TypeError('power seam is invalid');
    }
  }
  const compliance = state.extendedSystems?.labourCompliance;
  if (compliance === undefined) return;
  if (
    compliance.filings.length > MAX_LABOUR_FILINGS ||
    compliance.ppe.length > MAX_PPE_LINES
  ) {
    throw new TypeError('labour compliance collections exceed their caps');
  }
  if (
    compliance.filings.some(
      (filing) =>
        !isLabourFilingId(filing.filingId) ||
        filing.filedDay < 1 ||
        filing.filedDay > 365 ||
        !Number.isSafeInteger(filing.penaltyCents) ||
        filing.penaltyCents < 0,
    )
  ) {
    throw new TypeError('labour filing is invalid');
  }
  if (
    compliance.ppe.some(
      (line) =>
        !Object.hasOwn(PPE_PROFILES, line.ppeId) ||
        !Number.isSafeInteger(line.quantity) ||
        line.quantity < 0,
    )
  ) {
    throw new TypeError('PPE stock line is invalid');
  }
}

/** Validates crop plans, beneficial releases and herd procedure records. */
export function assertCropAnimalCareState(state: FarmState): void {
  const plans = state.extendedSystems?.cropPlans?.plans ?? [];
  if (plans.length > MAX_CROP_PLANS) {
    throw new TypeError('cropPlans exceeds its cap');
  }
  const planIds = new Set<string>();
  const fieldIds = new Set(state.fields.map((field) => field.id));
  for (const plan of plans) {
    if (
      plan.id.length === 0 ||
      planIds.has(plan.id) ||
      !fieldIds.has(plan.fieldId) ||
      !Number.isFinite(plan.targetYieldBuPerAcre) ||
      plan.targetYieldBuPerAcre < 0
    ) {
      throw new TypeError(`crop plan ${plan.id} is invalid`);
    }
    planIds.add(plan.id);
  }
  for (const field of state.fields) {
    const releases = field.beneficials ?? [];
    if (releases.length > MAX_BENEFICIAL_RELEASES_PER_FIELD) {
      throw new TypeError(
        `beneficial releases on ${field.id} exceed their cap`,
      );
    }
    if (
      releases.some(
        (release) =>
          !isBeneficialId(release.beneficialId) ||
          release.untilDay < release.releasedDay ||
          release.untilDay > 365,
      )
    ) {
      throw new TypeError(`beneficial release on ${field.id} is invalid`);
    }
    const wildlife = field.wildlife;
    if (wildlife === undefined) continue;
    if (
      wildlife.controls.length > MAX_WILDLIFE_CONTROLS_PER_FIELD ||
      wildlife.observations.length > MAX_WILDLIFE_OBSERVATIONS_PER_FIELD
    ) {
      throw new TypeError(`wildlife records on ${field.id} exceed their caps`);
    }
    if (
      wildlife.controls.some(
        (control) =>
          !isWildlifeControlId(control.controlId) ||
          control.installedDay < 1 ||
          control.installedDay > 365,
      )
    ) {
      throw new TypeError(`wildlife control on ${field.id} is invalid`);
    }
    if (
      wildlife.observations.some(
        (observation) =>
          observation.day < 1 ||
          observation.day > 365 ||
          Object.values(observation.values).some(
            (value) => !Number.isFinite(value) || value < 0 || value > 1,
          ),
      )
    ) {
      throw new TypeError(`wildlife observation on ${field.id} is invalid`);
    }
  }
  for (const herd of state.livestock) {
    const procedures = herd.procedures ?? [];
    if (procedures.length > MAX_PROCEDURES_PER_HERD) {
      throw new TypeError(`procedures on ${herd.id} exceed their cap`);
    }
    if (
      procedures.some(
        (record) =>
          !isRoutineProcedure(record.procedureId) ||
          record.day < 1 ||
          record.day > 365,
      )
    ) {
      throw new TypeError(`procedure on ${herd.id} is invalid`);
    }
  }
}

/** Validates the supervisor hierarchy and delegated-task lifecycle. */
export function assertDelegationState(state: FarmState): void {
  assertOrgHierarchy(state);
  for (const task of state.taskAssignments ?? []) {
    if (
      task.status !== undefined &&
      ![
        'offered',
        'accepted',
        'in_progress',
        'done',
        'verified',
        'failed',
        'refused',
      ].includes(task.status)
    ) {
      throw new TypeError(`task ${task.id} has an invalid status`);
    }
    if (
      task.reviewState !== undefined &&
      !['unreviewed', 'reviewed_ok', 'reviewed_bad'].includes(task.reviewState)
    ) {
      throw new TypeError(`task ${task.id} has an invalid review state`);
    }
    if (
      task.progressHours !== undefined &&
      (!Number.isFinite(task.progressHours) || task.progressHours < 0)
    ) {
      throw new TypeError(`task ${task.id} has invalid progress hours`);
    }
    if (
      task.requiredHours !== undefined &&
      task.progressHours !== undefined &&
      task.progressHours > task.requiredHours
    ) {
      throw new TypeError(`task ${task.id} exceeds its required hours`);
    }
    if (task.status === 'verified' && task.reviewState === undefined) {
      throw new TypeError(`task ${task.id} was verified without a review`);
    }
    if (
      task.blockers !== undefined &&
      (task.blockers.length > 8 ||
        task.blockers.some((note) => note.length > 200))
    ) {
      throw new TypeError(`task ${task.id} has invalid blockers`);
    }
    if (
      (task.clarification !== undefined && task.clarification.length > 200) ||
      (task.refusalReason !== undefined && task.refusalReason.length > 200)
    ) {
      throw new TypeError(`task ${task.id} has an oversized message`);
    }
    if (
      task.status === 'refused' &&
      (task.refusalReason === undefined || task.refusalReason.length === 0)
    ) {
      throw new TypeError(`task ${task.id} was refused without a reason`);
    }
    if (
      task.workOrderId !== undefined &&
      !state.workOrders.some((order) => order.id === task.workOrderId)
    ) {
      throw new TypeError(`task ${task.id} references an unknown work order`);
    }
  }
}

/** Validates owner injury and daily exposure seams. */
export function assertOwnerWorkState(state: FarmState): void {
  const injury = state.extendedSystems?.ownerInjury;
  if (injury !== undefined) {
    if (typeof injury.unavailable !== 'boolean') {
      throw new TypeError('ownerInjury.unavailable must be a boolean');
    }
    if (
      !Number.isSafeInteger(injury.waitingDays) ||
      injury.waitingDays < 0 ||
      !Number.isSafeInteger(injury.sinceDay) ||
      !Number.isSafeInteger(injury.sinceYearIndex)
    ) {
      throw new TypeError('ownerInjury counters are invalid');
    }
    if (injury.severity !== undefined && ![1, 2, 3].includes(injury.severity)) {
      throw new TypeError('ownerInjury.severity must be 1, 2 or 3');
    }
    if (
      injury.recoveryDaysRemaining !== undefined &&
      (!Number.isSafeInteger(injury.recoveryDaysRemaining) ||
        injury.recoveryDaysRemaining < 0)
    ) {
      throw new TypeError(
        'ownerInjury.recoveryDaysRemaining must be non-negative',
      );
    }
    if ((injury.kind === undefined) !== (injury.severity === undefined)) {
      throw new TypeError('ownerInjury kind and severity must appear together');
    }
    if (
      injury.blockedCapabilities?.some(
        (capability) => !OWNER_CAPABILITIES.includes(capability),
      ) === true
    ) {
      throw new TypeError('ownerInjury has an unknown blocked capability');
    }
  }
  const events = state.extendedSystems?.ownerExposure?.events;
  if (events === undefined) return;
  if (events.length > MAX_OWNER_EXPOSURE_EVENTS_PER_DAY) {
    throw new TypeError('ownerExposure exceeds its daily cap');
  }
  for (const event of events) {
    if (
      !OWNER_EXPOSURE_KINDS.includes(event.kind) ||
      typeof event.guarded !== 'boolean' ||
      event.id.length === 0 ||
      event.sourceId.length === 0
    ) {
      throw new TypeError(`owner exposure ${event.id} is invalid`);
    }
  }
}

// @lat: [[invariants#Invariants#Foundation and extra]]
/** Validates scheduled input-delivery records. */
export function assertScheduledItems(state: FarmState): void {
  for (const item of state.scheduled) {
    if (item.kind !== 'input_delivery') {
      continue;
    }
    if (
      !Number.isSafeInteger(item.dueYearIndex) ||
      (item.dueYearIndex ?? -1) < 0 ||
      !Number.isSafeInteger(item.dueDay) ||
      item.dueDay < 1 ||
      item.dueDay > 365 ||
      item.amountCents === null ||
      !Number.isSafeInteger(item.amountCents) ||
      item.amountCents <= 0 ||
      item.productId === undefined ||
      item.productId.length === 0 ||
      item.inventoryLotId === undefined ||
      item.inventoryLotId.length === 0 ||
      item.supplierId === undefined ||
      item.supplierId.length === 0 ||
      item.unit === undefined ||
      item.unit.length === 0 ||
      !Number.isSafeInteger(item.quantity) ||
      (item.quantity ?? 0) <= 0
    ) {
      throw new TypeError(`scheduled input delivery ${item.id} is invalid`);
    }
  }
}

/** Checks persisted condition values for valid ranges. */
export function assertConditions(state: FarmState): void {
  for (const machine of state.machinery.machines) {
    if (
      (machine.outOfService !== undefined &&
        typeof machine.outOfService !== 'boolean') ||
      (machine.maintenanceScheduled !== undefined &&
        typeof machine.maintenanceScheduled !== 'boolean') ||
      (machine.lastServiceEngineHours !== undefined &&
        (!Number.isFinite(machine.lastServiceEngineHours) ||
          machine.lastServiceEngineHours < 0 ||
          (machine.engineHours !== null &&
            machine.lastServiceEngineHours > machine.engineHours)))
    ) {
      throw new TypeError(
        `machine ${machine.machineId} has invalid maintenance state`,
      );
    }
  }
  const conditions = [
    ...state.machinery.machines.map((machine) => machine.condition),
    ...state.structures.map((structure) => structure.condition),
  ];
  if (conditions.some((condition) => condition < 0 || condition > 100)) {
    throw new TypeError('state condition must be between 0 and 100');
  }
}

/** Validates certification applications, dates, fees and audit fields. */
export function assertCertifications(state: FarmState): void {
  const certifications = state.extendedSystems?.certifications;
  if (certifications === undefined) return;
  if (!Array.isArray(certifications.applications)) {
    throw new TypeError('certifications.applications must be an array');
  }
  const ids = new Set<string>();
  for (const application of certifications.applications) {
    if (
      typeof application.id !== 'string' ||
      application.id.length === 0 ||
      ids.has(application.id) ||
      typeof application.certificationId !== 'string' ||
      application.certificationId.length === 0 ||
      !['applying', 'certified', 'suspended', 'expired'].includes(
        application.status,
      ) ||
      !Number.isFinite(application.acres) ||
      application.acres <= 0 ||
      !Number.isSafeInteger(application.feeCents) ||
      application.feeCents < 0 ||
      !Number.isSafeInteger(application.recordCount) ||
      application.recordCount < 0 ||
      application.startedAt.day < 1 ||
      application.startedAt.day > 365 ||
      !Number.isSafeInteger(application.startedAt.ticks) ||
      application.startedAt.ticks < 0
    ) {
      throw new TypeError('certification application is invalid');
    }
    ids.add(application.id);
  }
}
