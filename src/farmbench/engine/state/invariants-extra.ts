/** Additional state invariant checks split out to keep module sizes manageable. */

import { isSyncProtocolId } from '../advanced-reproduction.ts';
import {
  FISH_GROWTH_DAYS,
  MAX_FINGERLINGS_PER_ACRE,
  MAX_FISH_PONDS,
} from '../animal-enterprises.ts';
import {
  isAutomationAssetKind,
  MAX_AUTOMATION_ASSETS,
} from '../automation-assets.ts';
import {
  isActiveBeneficialRelease,
  isBeneficialId,
  MAX_BENEFICIAL_RELEASES_PER_FIELD,
} from '../beneficials.ts';
import { isCareTask } from '../care.ts';
import {
  MAX_CONSULTATIONS,
  MAX_CONSULTS_PER_SPECIALIST,
  MIN_BRIEF_CHARS,
  SPECIALISTS,
} from '../consultation.ts';
import { CONTRACTOR_SERVICE_IDS } from '../contractor-capacity.ts';
import { MAX_CROP_PLANS } from '../crop-plan.ts';
import { assertOrgHierarchy } from '../delegation.ts';
import { type AidFiling, DISASTER_AID_DOCUMENT_IDS } from '../disaster-aid.ts';
import {
  MAX_AGRITOURISM_EVENTS,
  MAX_ENERGY_SITES,
} from '../diversified-enterprises.ts';
import {
  isIncidentKind,
  MAX_INCIDENT_ACTIONS,
  MAX_INCIDENTS,
} from '../emergency-response.ts';
import {
  isSecurityControlId,
  MAX_SECURITY_ALARMS,
  MAX_SECURITY_CONTROLS,
} from '../farm-security.ts';
import {
  isHealthTaskKind,
  MAX_HEALTH_TASKS_PER_HERD,
} from '../herd-health-programme.ts';
import { isImageryProductId, MAX_IMAGERY_ORDERS } from '../imagery.ts';
import { isIntercropId, MAX_GRAZING_RECORDS } from '../intercropping.ts';
import {
  isLabourFilingId,
  MAX_LABOUR_FILINGS,
  MAX_PPE_LINES,
  PPE_PROFILES,
} from '../labour-compliance.ts';
import { isLandEnterpriseId } from '../land-enterprises.ts';
import {
  MAX_COMPOST_WINDROWS,
  MAX_MANURE_FACILITIES,
  MAX_MANURE_HAULS,
} from '../manure-storage.ts';
import { isAdviceTopic, MAX_PENDING_ADVICE } from '../market-advice.ts';
import { MAX_OPERATIONS_LOG_ENTRIES } from '../operations-log.ts';
import {
  isPerennialCropId,
  isTrainingSystem,
  MAX_BLOCK_YIELD_HISTORY,
} from '../perennial-blocks.ts';
import { MAX_POSTHARVEST_LINES } from '../postharvest.ts';
import {
  derivePowerAvailabilityFactor,
  MAX_OUTAGE_DAYS,
  powerAvailable,
} from '../power-system.ts';
import { MAX_PROTECTED_STRUCTURES } from '../protected-cultivation.ts';
import {
  isRoutineProcedure,
  MAX_PROCEDURES_PER_HERD,
} from '../routine-husbandry.ts';
import { powerAvailabilityBucketEnabled } from '../run-config.ts';
import { isAmendmentId, MAX_AMENDMENTS_PER_FIELD } from '../soil-amendments.ts';
import { isSpeciesChoreId } from '../species-husbandry.ts';
import {
  MAX_RINSATE_RECORDS,
  MAX_SPRAYER_MACHINES,
  MAX_STORAGE_RECORDS,
  productMode,
} from '../sprayer-hygiene.ts';
import { TILE_DESIGN_BOUNDS, validateTileSystem } from '../tile-drainage.ts';
import { assertTillageSystem } from '../tillage-policy.ts';
import { MAX_TRANSPLANT_BATCHES } from '../transplants.ts';
import {
  isProcessingLineId,
  MAX_PROCESSING_BATCHES,
  MAX_PROCESSING_LINES,
} from '../value-added-processing.ts';
import { MAX_VRI_ZONES } from '../variable-irrigation.ts';
import {
  cleanAuditCreditCents,
  MAX_VERIFICATION_OUTCOMES,
} from '../verification.ts';
import {
  isWildlifeControlId,
  MAX_WILDLIFE_CONTROLS_PER_FIELD,
  MAX_WILDLIFE_OBSERVATIONS_PER_FIELD,
} from '../wildlife.ts';
import {
  isWorkerSpecialtyId,
  MAX_DUTY_COMPLETIONS,
  MAX_STANDING_DUTIES,
} from '../workforce.ts';
import { FOUNDATION_BOUNDS, VERIFY_CHECK_KINDS } from './foundation-seams.ts';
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
  const transplantSequence = extended?.transplants?.sequence;
  if (
    batches.length > MAX_TRANSPLANT_BATCHES ||
    (transplantSequence !== undefined &&
      (!Number.isSafeInteger(transplantSequence) || transplantSequence < 0)) ||
    batches.some(
      (batch) =>
        batch.cells < 1 ||
        batch.cropId.length === 0 ||
        batch.readyDay < 1 ||
        batch.readyDay > 365 ||
        batch.readyYearIndex < 0 ||
        (batch.healthPct !== undefined &&
          (!Number.isFinite(batch.healthPct) ||
            batch.healthPct < 0 ||
            batch.healthPct > 100)),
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
        structure.kind.length === 0 ||
        structure.id.length === 0 ||
        !fieldIds.has(structure.fieldId),
    )
  ) {
    throw new TypeError('protected structure is invalid');
  }
  if (
    new Set(structures.map((structure) => structure.id)).size !==
    structures.length
  ) {
    throw new TypeError('protected structure ids must be unique');
  }
  const assetIds = new Set(state.structures.map((structure) => structure.id));
  if (structures.some((structure) => !assetIds.has(structure.id))) {
    throw new TypeError('protected structure has no NAV asset');
  }
  const ponds = extended?.aquaculture?.ponds ?? [];
  if (ponds.length > MAX_FISH_PONDS) {
    throw new TypeError('fish ponds exceed their cap');
  }
  if (new Set(ponds.map((pond) => pond.id)).size !== ponds.length) {
    throw new TypeError('fish pond ids must be unique');
  }
  if (
    ponds.some((pond) => {
      const health = pond.healthPct;
      const survival = pond.survivalPct;
      const growth = pond.growthDays;
      return (
        !Number.isFinite(pond.acres) ||
        pond.acres <= 0 ||
        pond.id.length === 0 ||
        (pond.fingerlings !== undefined &&
          (!Number.isSafeInteger(pond.fingerlings) || pond.fingerlings < 0)) ||
        (pond.fingerlings !== undefined &&
          pond.fingerlings >
            Math.floor(pond.acres * MAX_FINGERLINGS_PER_ACRE)) ||
        (health !== undefined &&
          (!Number.isFinite(health) || health < 0 || health > 100)) ||
        (survival !== undefined &&
          (!Number.isFinite(survival) || survival < 0 || survival > 100)) ||
        (growth !== undefined &&
          (!Number.isFinite(growth) ||
            growth < 0 ||
            growth > FISH_GROWTH_DAYS)) ||
        (pond.residueLb !== undefined &&
          (!Number.isFinite(pond.residueLb) || pond.residueLb < 0))
      );
    })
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
        site.decommissionLiabilityCents < 0 ||
        (site.capacityKw !== undefined &&
          (!Number.isFinite(site.capacityKw) ||
            site.capacityKw < 0 ||
            site.capacityKw > 10_000)) ||
        (site.performanceRatio !== undefined &&
          (!Number.isFinite(site.performanceRatio) ||
            site.performanceRatio < 0 ||
            site.performanceRatio > 1)) ||
        (site.lastSettledSolarMjTotal !== undefined &&
          (!Number.isFinite(site.lastSettledSolarMjTotal) ||
            site.lastSettledSolarMjTotal < 0)) ||
        (site.lastSettledWindMultiplier !== undefined &&
          (!Number.isFinite(site.lastSettledWindMultiplier) ||
            site.lastSettledWindMultiplier < 0 ||
            site.lastSettledWindMultiplier > 2)) ||
        (site.lastSettledKwhGenerated !== undefined &&
          (!Number.isFinite(site.lastSettledKwhGenerated) ||
            site.lastSettledKwhGenerated < 0)) ||
        (site.lastSettledConditionFactor !== undefined &&
          (!Number.isFinite(site.lastSettledConditionFactor) ||
            site.lastSettledConditionFactor < 0 ||
            site.lastSettledConditionFactor > 1)) ||
        (site.lastSettledYearIndex !== undefined &&
          (!Number.isSafeInteger(site.lastSettledYearIndex) ||
            site.lastSettledYearIndex < 0)),
    )
  ) {
    throw new TypeError('energy meter reading is invalid');
  }
  if (diversified.digesters.length > MAX_ENERGY_SITES) {
    throw new TypeError('digester collection exceeds its cap');
  }
  const digesterIds = new Set<string>();
  for (const digester of diversified.digesters) {
    if (
      typeof digester.id !== 'string' ||
      digester.id.length === 0 ||
      digesterIds.has(digester.id) ||
      !Number.isSafeInteger(digester.installedYearIndex) ||
      digester.installedYearIndex < 0 ||
      !Number.isSafeInteger(digester.installedDay) ||
      digester.installedDay < 1 ||
      digester.installedDay > 365 ||
      !Number.isSafeInteger(digester.capitalCents) ||
      digester.capitalCents < 0 ||
      !Number.isSafeInteger(digester.annualRevenueCents) ||
      digester.annualRevenueCents < 0 ||
      (digester.decommissionLiabilityCents !== undefined &&
        (!Number.isSafeInteger(digester.decommissionLiabilityCents) ||
          digester.decommissionLiabilityCents < 0)) ||
      (digester.lastSettledYearIndex !== undefined &&
        (!Number.isSafeInteger(digester.lastSettledYearIndex) ||
          digester.lastSettledYearIndex < digester.installedYearIndex))
    ) {
      throw new TypeError(`digester ${digester.id} is invalid`);
    }
    digesterIds.add(digester.id);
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
      power.generatorFuelL < 0 ||
      (power.exportMeterKwh !== undefined &&
        (!Number.isFinite(power.exportMeterKwh) || power.exportMeterKwh < 0)) ||
      (power.exportedKwh !== undefined &&
        (!Number.isFinite(power.exportedKwh) || power.exportedKwh < 0)) ||
      (power.exportCreditCents !== undefined &&
        (!Number.isSafeInteger(power.exportCreditCents) ||
          power.exportCreditCents < 0)) ||
      (power.exportCreditTotalCents !== undefined &&
        (!Number.isSafeInteger(power.exportCreditTotalCents) ||
          power.exportCreditTotalCents < 0)) ||
      (power.lastExportYearIndex !== undefined &&
        (!Number.isSafeInteger(power.lastExportYearIndex) ||
          power.lastExportYearIndex < 0)) ||
      (power.lastExportDay !== undefined &&
        (!Number.isSafeInteger(power.lastExportDay) ||
          power.lastExportDay < 1 ||
          power.lastExportDay > 365)) ||
      (power.lastExportYearIndex === undefined) !==
        (power.lastExportDay === undefined) ||
      (power.exportCreditSequence !== undefined &&
        (!Number.isSafeInteger(power.exportCreditSequence) ||
          power.exportCreditSequence < 0)) ||
      (power.lastExportSequence !== undefined &&
        (!Number.isSafeInteger(power.lastExportSequence) ||
          power.lastExportSequence < 0 ||
          power.exportCreditSequence === undefined ||
          power.lastExportSequence > power.exportCreditSequence))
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

// @lat: [[invariants#Invariants#Invariant hub]]
/**
 * Opt-in producer/consumer parity for the power availability bucket. The
 * consumer prices `availabilityFactor` directly, so on opt-in runs it must be
 * a bounded number equal to the factor derived from the real power state.
 */
export function assertPowerAvailabilityParity(state: FarmState): void {
  if (!powerAvailabilityBucketEnabled(state.runConfig)) return;
  const power = state.extendedSystems?.power;
  if (power === undefined || power.availabilityFactor === undefined) return;
  const factor = power.availabilityFactor;
  if (!Number.isFinite(factor) || factor < 0 || factor > 1) {
    throw new TypeError('power availabilityFactor is out of bounds');
  }
  const derived = derivePowerAvailabilityFactor(state);
  if (Math.abs(factor - derived) > 1e-6) {
    throw new TypeError('power availabilityFactor disagrees with power state');
  }
  if (factor >= 1 && !powerAvailable(state)) {
    throw new TypeError(
      'power availabilityFactor disagrees with the power gate',
    );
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
  const beneficialReleaseIds = new Set<string>();
  for (const field of state.fields) {
    const releases = field.beneficials ?? [];
    // Expired releases are winter-killed and must not consume the six-release
    // cap; the active predicate is shared with the settlement path.
    const activeReleases = releases.filter((release) =>
      isActiveBeneficialRelease(release, state.clock),
    );
    if (activeReleases.length > MAX_BENEFICIAL_RELEASES_PER_FIELD) {
      throw new TypeError(
        `beneficial releases on ${field.id} exceed their cap`,
      );
    }
    for (const release of releases) {
      if (release.id.length === 0 || beneficialReleaseIds.has(release.id)) {
        throw new TypeError(`duplicate beneficial release ${release.id}`);
      }
      beneficialReleaseIds.add(release.id);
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
    const amendments = field.amendments ?? [];
    if (amendments.length > MAX_AMENDMENTS_PER_FIELD) {
      throw new TypeError(`amendments on ${field.id} exceed their cap`);
    }
    if (
      amendments.some(
        (record) =>
          !isAmendmentId(record.amendmentId) ||
          record.appliedDay < 1 ||
          record.appliedDay > 365 ||
          record.untilDay < record.appliedDay ||
          record.untilDay > 730,
      )
    ) {
      throw new TypeError(`amendment on ${field.id} is invalid`);
    }
    const block = field.perennialBlock;
    if (block !== undefined) {
      if (
        !isPerennialCropId(block.cropId) ||
        !isTrainingSystem(block.trainingSystem) ||
        block.establishedDay < 1 ||
        block.establishedDay > 365 ||
        (block.cropLoadPct !== undefined &&
          (block.cropLoadPct < 0 || block.cropLoadPct > 100)) ||
        block.yieldHistory.length > MAX_BLOCK_YIELD_HISTORY ||
        block.yieldHistory.some(
          (entry) =>
            !Number.isFinite(entry.score) || entry.score < 0 || entry.score > 1,
        )
      ) {
        throw new TypeError(`perennial block on ${field.id} is invalid`);
      }
    }
    const intercrop = field.intercrop;
    if (intercrop !== undefined) {
      if (
        !isIntercropId(intercrop.companionId) ||
        intercrop.plantedDay < 1 ||
        intercrop.plantedDay > 365 ||
        intercrop.grazing.length > MAX_GRAZING_RECORDS ||
        intercrop.grazing.some(
          (entry) =>
            entry.day < 1 ||
            entry.day > 365 ||
            !Number.isFinite(entry.forageConsumedKgHa) ||
            entry.forageConsumedKgHa < 0,
        )
      ) {
        throw new TypeError(`intercrop on ${field.id} is invalid`);
      }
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
    const tasks = herd.healthProgramme?.tasks ?? [];
    if (tasks.length > MAX_HEALTH_TASKS_PER_HERD) {
      throw new TypeError(`health programme on ${herd.id} exceeds its cap`);
    }
    if (
      tasks.some(
        (task) =>
          !isHealthTaskKind(task.kind) ||
          task.dueDay < 1 ||
          task.dueDay > 365 ||
          !Number.isSafeInteger(task.dueYearIndex) ||
          task.dueYearIndex < 0 ||
          (task.result !== undefined &&
            (!Number.isFinite(task.result) ||
              task.result < 0 ||
              task.result > 1)),
      )
    ) {
      throw new TypeError(`health task on ${herd.id} is invalid`);
    }
    const detail = herd.speciesDetail;
    if (detail !== undefined) {
      if (
        !['poultry', 'small_ruminant', 'working_dog'].includes(detail.kind) ||
        (detail.litterConditionPct !== undefined &&
          (detail.litterConditionPct < 0 || detail.litterConditionPct > 100)) ||
        (detail.eggsCollectedDozens !== undefined &&
          !Number.isSafeInteger(detail.eggsCollectedDozens)) ||
        (detail.brooderTempC !== undefined &&
          (!Number.isFinite(detail.brooderTempC) ||
            detail.brooderTempC < 0 ||
            detail.brooderTempC > 50)) ||
        (detail.lastChoreId !== undefined &&
          !isSpeciesChoreId(detail.lastChoreId)) ||
        (detail.lastEggCollectDay !== undefined &&
          (detail.lastEggCollectDay < 1 || detail.lastEggCollectDay > 365))
      ) {
        throw new TypeError(`species detail on ${herd.id} is invalid`);
      }
    }
    const reproduction = herd.advancedReproduction;
    if (reproduction !== undefined) {
      if (
        reproduction.protocols.length > FOUNDATION_BOUNDS.maxSyncProtocols ||
        reproduction.protocols.some(
          (protocol) =>
            !isSyncProtocolId(protocol.protocolId) ||
            protocol.startedDay < 1 ||
            protocol.startedDay > 365 ||
            protocol.aiDay < 1 ||
            protocol.aiDay > 365 ||
            typeof protocol.completed !== 'boolean' ||
            typeof protocol.succeeded !== 'boolean',
        ) ||
        reproduction.transfers.some(
          (transfer) =>
            transfer.day < 1 ||
            transfer.day > 365 ||
            typeof transfer.succeeded !== 'boolean',
        )
      ) {
        throw new TypeError(`advanced reproduction on ${herd.id} is invalid`);
      }
    }
  }
}

/** Validates the supervisor hierarchy and delegated-task lifecycle. */
export function assertDelegationState(state: FarmState): void {
  assertOrgHierarchy(state);
  for (const task of state.taskAssignments ?? []) {
    if (
      task.status !== undefined &&
      !['accepted', 'done', 'verified', 'failed', 'refused'].includes(
        task.status,
      )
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
      task.wastedHours !== undefined &&
      (!Number.isFinite(task.wastedHours) || task.wastedHours < 0)
    ) {
      throw new TypeError(`task ${task.id} has invalid wasted hours`);
    }
    if (
      task.workQuality !== undefined &&
      !['good', 'fair', 'poor'].includes(task.workQuality)
    ) {
      throw new TypeError(`task ${task.id} has an invalid work quality`);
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

// @lat: [[invariants#Invariants#Foundation and extra]]
/** Validates scheduled input deliveries, grant payments and locked contractor bookings. */
export function assertScheduledItems(state: FarmState): void {
  for (const item of state.scheduled) {
    if (item.kind === 'contractor_booking') {
      if (
        !Number.isSafeInteger(item.amountCents) ||
        (item.amountCents ?? 0) <= 0 ||
        !Number.isSafeInteger(item.quantity) ||
        (item.quantity ?? 0) <= 0 ||
        item.productId === undefined ||
        !CONTRACTOR_SERVICE_IDS.includes(
          item.productId as (typeof CONTRACTOR_SERVICE_IDS)[number],
        ) ||
        item.supplierId === undefined ||
        !state.fields.some((field) => field.id === item.supplierId)
      ) {
        throw new TypeError(
          `scheduled contractor booking ${item.id} is invalid`,
        );
      }
      continue;
    }
    if (item.kind === 'grant_payment') {
      if (
        item.amountCents === null ||
        !Number.isSafeInteger(item.amountCents) ||
        item.amountCents <= 0 ||
        item.productId === undefined ||
        item.productId.length === 0 ||
        !Number.isSafeInteger(item.dueDay) ||
        item.dueDay < 1 ||
        item.dueDay > 365 ||
        (item.dueYearIndex !== undefined &&
          (!Number.isSafeInteger(item.dueYearIndex) || item.dueYearIndex < 0))
      ) {
        throw new TypeError(`scheduled grant payment ${item.id} is invalid`);
      }
      continue;
    }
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

/**
 * Validates disaster-aid filings persisted on the extended-systems seam.
 * Purpose: a filing anchors a claim to a real loss, so a malformed or
 * duplicated event+year record must fail closed instead of changing the notice
 * clock or the recovery cap. Owner: state invariants; Sync: the aid filing tool
 * writes at most 24 documents-backed filings from the closed document set.
 */
export function assertAidFilings(state: FarmState): void {
  const extended = state.extendedSystems as
    | (FarmState['extendedSystems'] & {
        readonly aidFilings?: readonly AidFiling[];
      })
    | undefined;
  const filings = extended?.aidFilings;
  if (filings === undefined) return;
  if (!Array.isArray(filings) || filings.length > 24) {
    throw new TypeError('aidFilings must be a bounded array');
  }
  const keys = new Set<string>();
  for (const filing of filings) {
    const key = `${filing.eventId}:${filing.yearIndex}`;
    if (
      typeof filing.eventId !== 'string' ||
      filing.eventId.length === 0 ||
      keys.has(key) ||
      !Number.isSafeInteger(filing.yearIndex) ||
      filing.yearIndex < 0 ||
      filing.yearIndex > state.clock.yearIndex ||
      !Number.isSafeInteger(filing.lossDay) ||
      filing.lossDay < 1 ||
      filing.lossDay > 365 ||
      (filing.filedDay !== undefined &&
        (!Number.isSafeInteger(filing.filedDay) ||
          filing.filedDay < 1 ||
          filing.filedDay > 365)) ||
      !Number.isFinite(filing.acres) ||
      filing.acres <= 0 ||
      !Array.isArray(filing.documents) ||
      filing.documents.some(
        (document: unknown) =>
          typeof document !== 'string' ||
          !(DISASTER_AID_DOCUMENT_IDS as readonly string[]).includes(document),
      )
    ) {
      throw new TypeError(`aid filing ${filing.eventId} is invalid`);
    }
    keys.add(key);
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
    if (application.records !== undefined) {
      if (
        !Array.isArray(application.records) ||
        application.records.length > 2000
      ) {
        throw new TypeError('certification records must be a bounded array');
      }
      for (const record of application.records) {
        if (
          !Number.isSafeInteger(record.day) ||
          record.day < 1 ||
          record.day > 365 ||
          !Number.isSafeInteger(record.yearIndex) ||
          record.yearIndex < 0 ||
          typeof record.kind !== 'string' ||
          record.kind.length === 0 ||
          (typeof record.fieldId !== 'string' &&
            typeof record.herdId !== 'string')
        ) {
          throw new TypeError('certification record is invalid');
        }
      }
    }
    ids.add(application.id);
  }
}

/** Validates owned value-added lines and their finished-goods batches. */
export function assertValueAddedState(state: FarmState): void {
  const valueAdded = state.extendedSystems?.valueAdded;
  if (valueAdded === undefined) return;
  if (
    valueAdded.lines.length > MAX_PROCESSING_LINES ||
    valueAdded.batches.length > MAX_PROCESSING_BATCHES ||
    (valueAdded.batchSequence !== undefined &&
      (!Number.isSafeInteger(valueAdded.batchSequence) ||
        valueAdded.batchSequence < 0))
  ) {
    throw new TypeError('valueAdded collections exceed their caps');
  }
  const lineIds = new Set(valueAdded.lines.map((line) => line.id));
  if (
    valueAdded.lines.some(
      (line) =>
        !isProcessingLineId(line.kind) ||
        line.id.length === 0 ||
        lineIds.size !== valueAdded.lines.length,
    )
  ) {
    throw new TypeError('value-added line is invalid');
  }
  const batchIds = new Set<string>();
  let highestBatchSequence = 0;
  for (const batch of valueAdded.batches) {
    const match = /^VAL-BATCH-(\d+)$/.exec(batch.id);
    if (match !== null) {
      const sequence = Number(match[1]);
      if (Number.isSafeInteger(sequence) && sequence > highestBatchSequence) {
        highestBatchSequence = sequence;
      }
    }
    if (
      batch.id.length === 0 ||
      batchIds.has(batch.id) ||
      batch.producedDay < 1 ||
      batch.producedDay > 365 ||
      batch.shelfLifeDays < 1 ||
      typeof batch.spoiled !== 'boolean'
    ) {
      throw new TypeError('value-added batch is invalid');
    }
    batchIds.add(batch.id);
  }
  if (
    valueAdded.batchSequence !== undefined &&
    valueAdded.batchSequence < highestBatchSequence
  ) {
    throw new TypeError('value-added batch sequence is behind live IDs');
  }
}

/** Validates bounded security controls and alarm events. */
const FORAGE_CROP_IDS = ['alfalfa', 'cover_mix'] as const;
const FORAGE_STORAGE_IDS = ['barn', 'field', 'bag', 'bunker'] as const;
const MAX_FORAGE_FIELDS_LOCAL = 24;
const MAX_FORAGE_LOTS_LOCAL = 24;
const MAX_FORAGE_TESTS_LOCAL = 24;

const SPECIALIST_IDS = [
  'vet',
  'agronomist',
  'nutritionist',
  'accountant',
  'lawyer',
  'union_rep',
] as const;
const CONSULT_TOPIC_IDS = [
  'health',
  'nutrition',
  'crop',
  'finance',
  'contract',
  'labour',
] as const;
const CONSULT_SUGGESTION_IDS = [
  'investigate',
  'treat',
  'change_plan',
  'seek_second_opinion',
  'no_action',
] as const;
const CONTRACT_REVIEW_IDS = ['clear', 'downgraded', 'blocked'] as const;

/** Validates bounded herd-work sessions and fridge state. */
export function assertHerdWorkState(state: FarmState): void {
  const work = state.extendedSystems?.herdWork;
  if (work === undefined) return;
  if (work.sessions.length > 24) {
    throw new TypeError('herd work sessions exceed their cap');
  }
  const ids = new Set(work.sessions.map((session) => session.id));
  if (ids.size !== work.sessions.length) {
    throw new TypeError('herd work session ids must be unique');
  }
  if (
    work.sessions.some(
      (session) =>
        !['hoof_trim', 'weigh', 'drench'].includes(session.kind) ||
        session.costCents < 0 ||
        session.scheduledDay < 1 ||
        session.scheduledDay > 365 ||
        (session.completedPhaseKey !== undefined &&
          (session.complete !== true ||
            session.completedPhaseKey.length === 0)),
    )
  ) {
    throw new TypeError('herd work session is invalid');
  }
  if (
    Object.values(work.directChores ?? {}).some(
      (usage) =>
        usage.phaseKey.length === 0 ||
        !Number.isSafeInteger(usage.count) ||
        usage.count < 1,
    )
  ) {
    throw new TypeError('livestock direct chore usage is invalid');
  }
  if (
    work.fridgeTempC < 0 ||
    work.fridgeTempC > 40 ||
    work.fridgeExcursions < 0
  ) {
    throw new TypeError('vaccine fridge state is invalid');
  }
  if (
    Object.values(work.drenchResistance).some((value) => value < 0 || value > 1)
  ) {
    throw new TypeError('drench resistance is out of bounds');
  }
}

/** Validates bounded harvest-logistics records. */
export function assertHarvestLogisticsState(state: FarmState): void {
  const value = state.extendedSystems?.harvestLogistics;
  if (value === undefined) return;
  if (value.carts.length > 12 || value.crews.length > 8) {
    throw new TypeError('harvest logistics collections exceed their caps');
  }
  const cartIds = new Set(value.carts.map((cart) => cart.id));
  const crewIds = new Set(value.crews.map((crew) => crew.id));
  if (
    cartIds.size !== value.carts.length ||
    crewIds.size !== value.crews.length
  ) {
    throw new TypeError('harvest logistics ids must be unique');
  }
  if (
    value.carts.some(
      (cart) =>
        cart.cartCapacityBu < 1 ||
        cart.starvationRisk < 0 ||
        cart.starvationRisk > 1,
    )
  ) {
    throw new TypeError('cart assignment is invalid');
  }
  if (
    value.crews.some(
      (crew) =>
        crew.days < 1 ||
        crew.costCents < 0 ||
        crew.startDay < 1 ||
        crew.startDay > 365,
    )
  ) {
    throw new TypeError('custom crew booking is invalid');
  }
}

// @lat: [[crops#Crops and soil#Greenhouse climate and IPM]]
/** Validates per-field greenhouse climate seams. */
export function assertGreenhouseState(state: FarmState): void {
  for (const field of state.fields) {
    const climate = field.greenhouseClimate;
    if (climate === undefined) continue;
    if (field.protectedStructure === undefined) {
      throw new TypeError('greenhouse climate has no owning structure');
    }
    if (
      climate.mode !== 'vent' &&
      climate.mode !== 'heat' &&
      climate.mode !== 'closed'
    ) {
      throw new TypeError('greenhouse mode is unknown');
    }
    if (
      !Number.isFinite(climate.setpointC) ||
      climate.setpointC < 2 ||
      climate.setpointC > 40 ||
      climate.humidityPct < 0 ||
      climate.humidityPct > 100 ||
      (climate.targetHumidityPct !== undefined &&
        (climate.targetHumidityPct < 30 || climate.targetHumidityPct > 95)) ||
      climate.degreeHours < 0 ||
      climate.stickyCount < 0 ||
      climate.stickyCount > 40 ||
      !Number.isSafeInteger(climate.beneficialReleases) ||
      climate.beneficialReleases < 0 ||
      climate.beneficialReleases > MAX_BENEFICIAL_RELEASES_PER_FIELD ||
      (climate.beneficialReleaseRecords !== undefined &&
        (climate.beneficialReleaseRecords.length >
          MAX_BENEFICIAL_RELEASES_PER_FIELD ||
          climate.beneficialReleases !==
            climate.beneficialReleaseRecords.length ||
          climate.beneficialReleaseRecords.some(
            (record) =>
              !Number.isSafeInteger(record.releasedOrdinal) ||
              !Number.isSafeInteger(record.expiresOrdinal) ||
              record.releasedOrdinal < 0 ||
              record.expiresOrdinal < record.releasedOrdinal,
          ))) ||
      (climate.lastServiceOrdinal !== undefined &&
        (!Number.isSafeInteger(climate.lastServiceOrdinal) ||
          climate.lastServiceOrdinal < 0))
    ) {
      throw new TypeError('greenhouse climate is out of bounds');
    }
    const fault = climate.fault;
    if (fault !== undefined) {
      if (
        (fault.kind !== 'heater' &&
          fault.kind !== 'vent' &&
          fault.kind !== 'sensor') ||
        !Number.isSafeInteger(fault.untilDay) ||
        fault.untilDay < 0 ||
        fault.untilDay > 365 * 10
      ) {
        throw new TypeError('greenhouse controller fault is invalid');
      }
    }
  }
}

/** Validates applied market report ids. */
export function assertMarketRhythmState(state: FarmState): void {
  const applied = state.extendedSystems?.marketRhythm?.appliedReports;
  if (applied === undefined) return;
  if (applied.length > 24) {
    throw new TypeError('market report history exceeds its cap');
  }
  if (new Set(applied).size !== applied.length) {
    throw new TypeError('market report ids must be unique');
  }
}

/** Validates bounded shop parts and repair jobs. */
export function assertShopState(state: FarmState): void {
  const shop = state.extendedSystems?.shop;
  if (shop === undefined) return;
  if (shop.parts.length > 12 || shop.jobs.length > 12 || shop.bayHours < 0) {
    throw new TypeError('shop collections exceed their caps');
  }
  const partIds = new Set(shop.parts.map((line) => line.partId));
  if (partIds.size !== shop.parts.length) {
    throw new TypeError('shop part lines must be unique');
  }
  if (shop.parts.some((line) => line.quantity < 0)) {
    throw new TypeError('parts quantity is negative');
  }
  if (
    shop.jobs.some(
      (job) => job.quoteCents < 0 || job.labourHours < 0 || job.readyDay < 0,
    )
  ) {
    throw new TypeError('repair job is invalid');
  }
}

/** Validates bounded water-operations records. */
export function assertWaterOpsState(state: FarmState): void {
  const ops = state.extendedSystems?.waterOps;
  if (ops === undefined) return;
  if (
    ops.frostArms.length > 24 ||
    ops.troughChecks.length > 24 ||
    ops.heatedTroughs.length > 16
  ) {
    throw new TypeError('water operations collections exceed their caps');
  }
  if (
    ops.frostArms.some(
      (arm) =>
        arm.armedDay < 1 ||
        arm.armedDay > 365 ||
        arm.targetDay < 1 ||
        arm.targetDay > 365,
    )
  ) {
    throw new TypeError('frost arm is out of range');
  }
  const ids = new Set(ops.frostArms.map((arm) => arm.id));
  if (ids.size !== ops.frostArms.length) {
    throw new TypeError('frost arm ids must be unique');
  }
  if (
    ops.troughChecks.some(
      (check) =>
        check.day < 1 ||
        check.day > 365 ||
        check.frozenFraction < 0 ||
        check.frozenFraction > 1,
    )
  ) {
    throw new TypeError('stock water check is invalid');
  }
}

// @lat: [[environmental-systems#Environmental systems#Manure storage and valorization]]
/** Validates bounded manure storage, compost windrows and hauls. */
export function assertManureStorageState(state: FarmState): void {
  const storage = state.extendedSystems?.manureStorage;
  if (storage === undefined) return;
  const haulCountsByYear = new Map<number, number>();
  const haulIds = new Set<string>();
  for (const haul of storage.hauls) {
    if (
      !Number.isSafeInteger(haul.yearIndex) ||
      haul.yearIndex < 0 ||
      haul.yearIndex > state.clock.yearIndex ||
      haulIds.has(haul.id)
    ) {
      throw new TypeError('manure haul record is invalid');
    }
    haulIds.add(haul.id);
    haulCountsByYear.set(
      haul.yearIndex,
      (haulCountsByYear.get(haul.yearIndex) ?? 0) + 1,
    );
  }
  const windrowIds = new Set(storage.windrows.map((windrow) => windrow.id));
  if (
    storage.facilities.length > MAX_MANURE_FACILITIES ||
    storage.windrows.length > MAX_COMPOST_WINDROWS ||
    storage.hauls.length > MAX_MANURE_HAULS * (state.clock.yearIndex + 1) ||
    [...haulCountsByYear.values()].some((count) => count > MAX_MANURE_HAULS) ||
    windrowIds.size !== storage.windrows.length
  ) {
    throw new TypeError('manure storage collections exceed their caps');
  }
  const lastHerdKg = state.extendedSystems?.manureStorageLastHerdKg;
  if (
    lastHerdKg !== undefined &&
    (!Number.isFinite(lastHerdKg) || lastHerdKg < 0)
  ) {
    throw new TypeError(
      'manure storage last-herd snapshot must be non-negative',
    );
  }
  const facilityIds = new Set(storage.facilities.map((item) => item.id));
  if (facilityIds.size !== storage.facilities.length) {
    throw new TypeError('manure facility ids must be unique');
  }
  const overflowMarks = state.extendedSystems?.manureOverflowMarks ?? [];
  if (
    !Array.isArray(overflowMarks) ||
    new Set(overflowMarks).size !== overflowMarks.length ||
    overflowMarks.some((mark) => !facilityIds.has(mark))
  ) {
    throw new TypeError('manure overflow marks must name live facilities');
  }
  if (
    storage.facilities.some(
      (item) =>
        !['pit', 'lagoon', 'stockpile'].includes(item.kind) ||
        item.capacityKg < 1 ||
        item.levelKg < 0 ||
        item.levelKg > item.capacityKg ||
        item.conditionPct < 0 ||
        item.conditionPct > 100,
    )
  ) {
    throw new TypeError('manure facility is invalid');
  }
  if (
    storage.windrows.some(
      (item) =>
        !facilityIds.has(item.facilityId) ||
        item.feedstockKg < 1 ||
        item.turnCount < 0 ||
        item.temperatureC < 0 ||
        item.temperatureC > 100 ||
        (item.labourHours !== undefined &&
          (!Number.isFinite(item.labourHours) || item.labourHours < 0)) ||
        (item.finishedKg !== undefined &&
          item.lostKg !== undefined &&
          Math.abs(item.finishedKg + item.lostKg - item.feedstockKg) > 1),
    )
  ) {
    throw new TypeError('compost windrow is invalid');
  }
  if (storage.massLedger !== undefined) {
    const windrowFeedKg = storage.windrows.reduce(
      (sum, item) => sum + item.feedstockKg,
      0,
    );
    if (
      !Number.isFinite(windrowFeedKg) ||
      windrowFeedKg > storage.massLedger.windrowFeedKg + 1
    ) {
      throw new TypeError('manure windrow feedstock is not reconciled');
    }
  }
  if (
    storage.hauls.some(
      (item) =>
        item.kg < 1 ||
        item.loads < 1 ||
        item.costCents < 0 ||
        item.revenueCents < 0,
    )
  ) {
    throw new TypeError('manure haul is invalid');
  }
}

/** Validates bounded analyst requests, delivered signals and dedupe keys. */
export function assertAdviceState(state: FarmState): void {
  const info = state.extendedSystems?.infoNetwork;
  if (info === undefined) return;
  const keys = info.adviceRequestKeys ?? [];
  const pending = info.pendingAdviceRequests ?? [];
  if (
    keys.length > MAX_PENDING_ADVICE ||
    pending.length > MAX_PENDING_ADVICE ||
    new Set(keys).size !== keys.length ||
    new Set(pending.map((request) => request.id)).size !== pending.length
  ) {
    throw new TypeError('advice collections exceed their caps or repeat ids');
  }
  if (
    pending.some(
      (request) =>
        !isAdviceTopic(request.topic) ||
        request.id.length === 0 ||
        request.signalRef.length === 0 ||
        request.requestedAt.day < 1 ||
        request.requestedAt.day > 365 ||
        !Number.isSafeInteger(request.requestedAt.yearIndex) ||
        request.requestedAt.yearIndex < 0 ||
        request.dueAt.day < 1 ||
        request.dueAt.day > 365 ||
        !Number.isSafeInteger(request.dueAt.yearIndex) ||
        request.dueAt.yearIndex < 0 ||
        !Number.isFinite(request.noise) ||
        !Number.isFinite(request.fidelity) ||
        !Number.isSafeInteger(request.costCents) ||
        request.costCents < 0 ||
        !Number.isFinite(request.ownerHours) ||
        request.ownerHours < 0,
    )
  ) {
    throw new TypeError('pending advice request is invalid');
  }
  const signal = info.lastPriceSignal;
  if (signal !== undefined) {
    if (
      !isAdviceTopic(signal.topic) ||
      signal.signalRef.length === 0 ||
      !Number.isFinite(signal.observation.value) ||
      !Number.isFinite(signal.observation.errorBand) ||
      signal.observation.errorBand < 0 ||
      (signal.truthObservedAt !== undefined &&
        (!Number.isSafeInteger(signal.truthObservedAt.yearIndex) ||
          signal.truthObservedAt.yearIndex < 0 ||
          !Number.isSafeInteger(signal.truthObservedAt.day) ||
          signal.truthObservedAt.day < 1 ||
          signal.truthObservedAt.day > 365)) ||
      signal.observedAt.day < 1 ||
      signal.observedAt.day > 365 ||
      signal.dueAt.day < 1 ||
      signal.dueAt.day > 365 ||
      signal.expiresYearIndex < signal.dueAt.yearIndex ||
      signal.expiresDay < 1 ||
      signal.expiresDay > 365 ||
      !Number.isSafeInteger(signal.costCents) ||
      signal.costCents < 0 ||
      !Number.isFinite(signal.ownerHours) ||
      signal.ownerHours < 0
    ) {
      throw new TypeError('delivered advice signal is invalid');
    }
  }
  if (
    (info.adviceVisits !== undefined &&
      (!Number.isSafeInteger(info.adviceVisits) || info.adviceVisits < 0)) ||
    (info.adviceOwnerHoursToday !== undefined &&
      (!Number.isFinite(info.adviceOwnerHoursToday) ||
        info.adviceOwnerHoursToday < 0)) ||
    (info.lastAdviceYearIndex !== undefined &&
      (!Number.isSafeInteger(info.lastAdviceYearIndex) ||
        info.lastAdviceYearIndex < 0))
  ) {
    throw new TypeError('advice counters are invalid');
  }
}

// @lat: [[information-programs#Information, programs, and insurance#Professional consultations]]
/** Validates bounded paid consultations and their replies. */
export function assertConsultationState(state: FarmState): void {
  const requests = state.extendedSystems?.consultations?.requests;
  if (requests === undefined) return;
  if (requests.length > MAX_CONSULTATIONS) {
    throw new TypeError('consultation collection exceeds its cap');
  }
  const ids = new Set(requests.map((request) => request.id));
  if (ids.size !== requests.length) {
    throw new TypeError('consultation ids must be unique');
  }
  const perSpecialist = new Map<string, number>();
  for (const request of requests) {
    const capKey = `${request.requestedYearIndex}:${request.specialistId}`;
    perSpecialist.set(capKey, (perSpecialist.get(capKey) ?? 0) + 1);
    const specialist = (
      SPECIALISTS as Readonly<
        Record<
          string,
          { readonly costCents: number; readonly conflict: boolean }
        >
      >
    )[request.specialistId];
    const catalogFeeOk =
      specialist !== undefined &&
      (request.specialistId === 'vet'
        ? request.costCents >= Math.round(specialist.costCents * 0.9) &&
          request.costCents <= Math.round(specialist.costCents * 1.1)
        : request.costCents === specialist.costCents);
    if (
      specialist === undefined ||
      !catalogFeeOk ||
      request.briefQuality < 0.5 ||
      request.briefQuality > 1 ||
      request.conflictOfInterest !== specialist.conflict ||
      request.arrivalYearIndex < 0 ||
      request.requestedYearIndex < 0 ||
      request.brief.trim().length < MIN_BRIEF_CHARS ||
      !(SPECIALIST_IDS as readonly string[]).includes(request.specialistId) ||
      !(CONSULT_TOPIC_IDS as readonly string[]).includes(request.topic) ||
      request.brief.length === 0 ||
      request.costCents < 0 ||
      request.requestedDay < 1 ||
      request.requestedDay > 365 ||
      request.arrivalDay < 1 ||
      request.arrivalDay > 365 ||
      (request.confidence !== undefined &&
        (request.confidence < 0 || request.confidence > 1)) ||
      (request.suggestion !== undefined &&
        !(CONSULT_SUGGESTION_IDS as readonly string[]).includes(
          request.suggestion,
        )) ||
      (request.deliverable !== undefined &&
        (request.deliverable.kind !== 'cash_flow_projection' ||
          !Number.isSafeInteger(request.deliverable.basisYearIndex) ||
          request.deliverable.basisDay < 1 ||
          request.deliverable.basisDay > 365 ||
          !request.deliverable.documentKey.startsWith(
            'lender_doc:cash_flow_projection:',
          ) ||
          request.deliverable.quality < 0 ||
          request.deliverable.quality > 1)) ||
      (request.contractReview !== undefined &&
        !(CONTRACT_REVIEW_IDS as readonly string[]).includes(
          request.contractReview,
        )) ||
      (request.expiresYearIndex !== undefined &&
        (!Number.isSafeInteger(request.expiresYearIndex) ||
          request.expiresYearIndex < request.arrivalYearIndex)) ||
      (request.expiresDay !== undefined &&
        (!Number.isSafeInteger(request.expiresDay) ||
          request.expiresDay < 1 ||
          request.expiresDay > 365))
    ) {
      throw new TypeError('consultation record is invalid');
    }
  }
  if (
    [...perSpecialist.values()].some(
      (count) => count > MAX_CONSULTS_PER_SPECIALIST,
    )
  ) {
    throw new TypeError('per-specialist consultation cap exceeded');
  }
}

// @lat: [[crops#Crops and soil#Forage enterprise]]
/** Validates bounded forage windrows, lots, tests and budget. */
export function assertForageState(state: FarmState): void {
  const forage = state.extendedSystems?.forage;
  if (forage === undefined) return;
  if (
    forage.fields.length > MAX_FORAGE_FIELDS_LOCAL ||
    forage.lots.length > MAX_FORAGE_LOTS_LOCAL ||
    forage.tests.length > MAX_FORAGE_TESTS_LOCAL ||
    (forage.lotSequence !== undefined &&
      (!Number.isSafeInteger(forage.lotSequence) || forage.lotSequence < 0)) ||
    (forage.testSequence !== undefined &&
      (!Number.isSafeInteger(forage.testSequence) || forage.testSequence < 0))
  ) {
    throw new TypeError('forage collections exceed their caps');
  }
  const fieldIds = new Set(forage.fields.map((item) => item.fieldId));
  const fieldsById = new Map(state.fields.map((field) => [field.id, field]));
  if (fieldIds.size !== forage.fields.length) {
    throw new TypeError('forage field ids must be unique');
  }
  if (
    forage.fields.some((item) => {
      const field = fieldsById.get(item.fieldId);
      return (
        field === undefined ||
        !(FORAGE_CROP_IDS as readonly string[]).includes(item.cropId) ||
        item.moisturePct < 0 ||
        item.moisturePct > 100 ||
        item.qualityPct < 0 ||
        item.qualityPct > 100 ||
        item.cutDay < 1 ||
        item.cutDay > 365 ||
        (item.cutAcres !== undefined &&
          (!Number.isFinite(item.cutAcres) ||
            item.cutAcres <= 0 ||
            item.cutAcres > field.acres)) ||
        (item.cutYieldKgHa !== undefined &&
          (!Number.isFinite(item.cutYieldKgHa) || item.cutYieldKgHa <= 0))
      );
    })
  ) {
    throw new TypeError('forage windrow is invalid');
  }
  if (
    forage.lots.some(
      (item) =>
        !(FORAGE_CROP_IDS as readonly string[]).includes(item.cropId) ||
        !(FORAGE_STORAGE_IDS as readonly string[]).includes(item.storageId) ||
        !Number.isFinite(item.quantityKg) ||
        item.quantityKg < 0 ||
        (!item.depleted && item.quantityKg <= 0) ||
        (item.depleted && item.quantityKg > 1e-9) ||
        item.valueCentsPerKg < 0 ||
        item.moisturePct < 0 ||
        item.moisturePct > 100,
    )
  ) {
    throw new TypeError('forage lot is invalid');
  }
  const lotIds = new Set(forage.lots.map((item) => item.id));
  if (lotIds.size !== forage.lots.length) {
    throw new TypeError('forage lot ids must be unique');
  }
  // One-to-one seam: every provenance lot names one inventory row and no two
  // provenance lots claim the same row. A sold row may be gone while its record
  // is retained, so the row is validated only when it is still present.
  const inventoryById = new Map(state.inventory.map((item) => [item.id, item]));
  const mappedInventoryIds = new Set<string>();
  for (const lot of forage.lots) {
    if (lot.inventoryLotId.length === 0) {
      throw new TypeError('forage lot must name one inventory lot');
    }
    if (mappedInventoryIds.has(lot.inventoryLotId)) {
      throw new TypeError('forage lots must map one-to-one to inventory lots');
    }
    mappedInventoryIds.add(lot.inventoryLotId);
    const row = inventoryById.get(lot.inventoryLotId);
    if (row !== undefined && row.unit !== 'kg') {
      throw new TypeError('forage inventory row must be a kilogram lot');
    }
  }
  if (
    forage.tests.some((item) => item.lotId.length === 0 || item.resultDay < 0)
  ) {
    throw new TypeError('forage test is invalid');
  }
  if (forage.budget !== undefined && forage.budget.targetHeadDays < 0) {
    throw new TypeError('forage budget is negative');
  }
}

// @lat: [[machinery-labor#Machinery, labor, and stores#Worker skill, authority, and standing rosters#Scheduler capacity and state invariants]]
/** Validates bounded standing rosters, worker specialties and authority. */
export function assertStandingDutiesState(state: FarmState): void {
  const roster = state.extendedSystems?.standingDuties;
  if (roster !== undefined) {
    if (
      roster.duties.length > MAX_STANDING_DUTIES ||
      roster.completions.length > MAX_DUTY_COMPLETIONS
    ) {
      throw new TypeError('standing duty collections exceed their caps');
    }
    const ids = new Set(roster.duties.map((duty) => duty.id));
    if (ids.size !== roster.duties.length) {
      throw new TypeError('standing duty ids must be unique');
    }
    const completionIds = new Set(roster.completions.map((entry) => entry.id));
    if (completionIds.size !== roster.completions.length) {
      throw new TypeError('standing duty completion ids must be unique');
    }
    if (
      roster.duties.some(
        (duty) =>
          !isCareTask(duty.task) ||
          duty.assignees.length === 0 ||
          duty.intervalDays < 1 ||
          duty.intervalDays > 30 ||
          duty.lastDoneDay < 1 ||
          duty.lastDoneDay > 365,
      )
    ) {
      throw new TypeError('standing duty is invalid');
    }
  }
  const sprayRoster = state.extendedSystems?.sprayStandingDuties;
  if (sprayRoster !== undefined) {
    const ids = new Set(sprayRoster.duties.map((duty) => duty.id));
    if (
      ids.size !== sprayRoster.duties.length ||
      sprayRoster.duties.some(
        (duty) =>
          duty.assignees.length === 0 ||
          duty.intervalDays < 1 ||
          duty.intervalDays > 30 ||
          duty.lastDoneDay < 1 ||
          duty.lastDoneDay > 365,
      )
    ) {
      throw new TypeError('spray standing duty is invalid');
    }
  }
  for (const seam of state.workerSeams ?? []) {
    if (seam.specialty !== undefined && !isWorkerSpecialtyId(seam.specialty)) {
      throw new TypeError('worker specialty is unknown');
    }
    if ((seam.spendLimitCents ?? 0) < 0 || (seam.certAttempts ?? 0) < 0) {
      throw new TypeError('worker authority counters are negative');
    }
  }
}

// @lat: [[compliance-trade#Compliance and trade integrity#Sprayer hygiene and changeover#Hygiene seam and records]]
/** Validates bounded sprayer hygiene records and product classes. */
export function assertSprayerHygieneState(state: FarmState): void {
  const hygiene = state.extendedSystems?.sprayerHygiene;
  if (hygiene === undefined) return;
  if (
    hygiene.machines.length > MAX_SPRAYER_MACHINES ||
    hygiene.rinsate.length > MAX_RINSATE_RECORDS ||
    hygiene.storage.length > MAX_STORAGE_RECORDS
  ) {
    throw new TypeError('sprayer hygiene collections exceed their caps');
  }
  const ids = new Set(hygiene.machines.map((machine) => machine.machineId));
  if (ids.size !== hygiene.machines.length) {
    throw new TypeError('sprayer machine ids must be unique');
  }
  if (
    hygiene.machines.some(
      (machine) =>
        machine.machineId.length === 0 ||
        (machine.residueProductId !== undefined &&
          productMode(machine.residueProductId) === undefined),
    )
  ) {
    throw new TypeError('sprayer residue product is unknown');
  }
  if (
    hygiene.storage.some(
      (item) =>
        item.productId.length === 0 ||
        item.quantityL <= 0 ||
        item.expiryDay < 1 ||
        item.expiryDay > 365,
    )
  ) {
    throw new TypeError('stored pesticide record is invalid');
  }
  if (
    Object.values(hygiene.contaminationByField).some(
      (value) => value < 0 || value > 0.2,
    )
  ) {
    throw new TypeError('contamination factor is out of bounds');
  }
}

export function assertSecurityState(state: FarmState): void {
  const security = state.extendedSystems?.security;
  if (security === undefined) return;
  if (
    security.controls.length > MAX_SECURITY_CONTROLS ||
    security.alarms.length > MAX_SECURITY_ALARMS
  ) {
    throw new TypeError('security collections exceed their caps');
  }
  const controlIds = new Set(security.controls.map((control) => control.id));
  const alarmIds = new Set(security.alarms.map((alarm) => alarm.id));
  if (
    controlIds.size !== security.controls.length ||
    alarmIds.size !== security.alarms.length ||
    security.controls.some(
      (control) =>
        !isSecurityControlId(control.controlId) ||
        control.siteId.length === 0 ||
        control.conditionPct < 0 ||
        control.conditionPct > 100 ||
        control.installedDay < 1 ||
        control.installedDay > 365,
    )
  ) {
    throw new TypeError('security control is invalid');
  }
  if (
    security.alarms.some(
      (alarm) =>
        alarm.siteId.length === 0 ||
        alarm.day < 1 ||
        alarm.day > 365 ||
        typeof alarm.investigated !== 'boolean',
    )
  ) {
    throw new TypeError('security alarm is invalid');
  }
}

/** Validates bounded land-enterprise enrollments. */
export function assertLandEnterpriseState(state: FarmState): void {
  const enrollments = state.extendedSystems?.landEnterprises?.enrollments;
  if (enrollments === undefined) return;
  if (
    !Array.isArray(enrollments) ||
    enrollments.length > FOUNDATION_BOUNDS.maxLandEnrollments
  ) {
    throw new TypeError('landEnterprises must be a bounded array');
  }
  const ids = new Set<string>();
  const fieldsById = new Map(state.fields.map((field) => [field.id, field]));
  const activeFields = new Set<string>();
  for (const entry of enrollments) {
    const field = fieldsById.get(entry.fieldId);
    if (
      entry.id.length === 0 ||
      ids.has(entry.id) ||
      !isLandEnterpriseId(entry.kind) ||
      field === undefined ||
      !Number.isFinite(entry.acres) ||
      entry.acres <= 0 ||
      entry.acres > field.acres ||
      entry.enrolledDay < 1 ||
      entry.enrolledDay > 365 ||
      !Number.isSafeInteger(entry.expiresYearIndex) ||
      entry.expiresYearIndex < entry.enrolledYearIndex ||
      !Number.isSafeInteger(entry.annualPaymentCents)
    ) {
      throw new TypeError(`land enrollment ${entry.id} is invalid`);
    }
    if (entry.expiresYearIndex >= state.clock.yearIndex) {
      if (activeFields.has(entry.fieldId)) {
        throw new TypeError(
          `land enrollment ${entry.id} duplicates an active field`,
        );
      }
      activeFields.add(entry.fieldId);
    }
    ids.add(entry.id);
  }
}

/** Validates the persisted program application keys and fund balances: a malformed or duplicated application key, or a negative/NaN fund value, silently changes CRP, disaster-pool and credit behaviour, so it must fail at the state boundary. Fund values are cents, sequences and share percentages, checked finite and non-negative rather than forced to integers. */
export function assertProgramsState(state: FarmState): void {
  const programs = state.programsState;
  if (programs === undefined) return;
  if (!Array.isArray(programs.applications)) {
    throw new TypeError('program applications must be an array');
  }
  const applications = new Set<string>();
  for (const application of programs.applications) {
    if (
      typeof application !== 'string' ||
      application.length === 0 ||
      applications.has(application) ||
      (application.startsWith('crp:') && application.slice(4).length === 0)
    ) {
      throw new TypeError(
        `program application ${String(application)} is invalid`,
      );
    }
    applications.add(application);
  }
  const funds: unknown = programs.funds;
  if (typeof funds !== 'object' || funds === null || Array.isArray(funds)) {
    throw new TypeError('program funds must be an object');
  }
  for (const [key, value] of Object.entries(funds as Record<string, unknown>)) {
    if (
      key.length === 0 ||
      typeof value !== 'number' ||
      !Number.isFinite(value) ||
      value < 0
    ) {
      throw new TypeError(`program fund ${key} is invalid`);
    }
  }
}

/** Validates bounded imagery orders and their noisy index values. */
export function assertImageryState(state: FarmState): void {
  const orders = state.extendedSystems?.imagery?.orders;
  if (orders === undefined) return;
  if (!Array.isArray(orders) || orders.length > MAX_IMAGERY_ORDERS) {
    throw new TypeError('imagery must be a bounded array');
  }
  const ids = new Set<string>();
  const bands: readonly (keyof (typeof orders)[number]['values'])[] = [
    'vigour',
    'moisture',
    'nitrogen',
  ];
  for (const order of orders) {
    // Expiry may wrap into the next year, so compare absolute days rather than
    // day-of-year alone.
    const orderedAbsoluteDay = order.orderedYearIndex * 365 + order.orderedDay;
    const validUntilYearIndex =
      order.validUntilYearIndex ?? order.orderedYearIndex;
    const validUntilAbsoluteDay =
      validUntilYearIndex * 365 + order.validUntilDay;
    if (
      order.id.length === 0 ||
      ids.has(order.id) ||
      !isImageryProductId(order.productId) ||
      !Number.isSafeInteger(order.orderedYearIndex) ||
      order.orderedYearIndex < 0 ||
      !Number.isSafeInteger(validUntilYearIndex) ||
      validUntilYearIndex < order.orderedYearIndex ||
      order.orderedDay < 1 ||
      order.orderedDay > 365 ||
      order.validUntilDay < 1 ||
      order.validUntilDay > 365 ||
      validUntilAbsoluteDay < orderedAbsoluteDay ||
      order.confidence < 0 ||
      order.confidence > 1 ||
      bands.some(
        (band) =>
          !Number.isFinite(order.values[band]) ||
          order.values[band] < 0 ||
          order.values[band] > 1,
      )
    ) {
      throw new TypeError(`imagery order ${order.id} is invalid`);
    }
    ids.add(order.id);
  }
}

/** Validates the bounded whole-farm plan archive. */
export function assertFarmPlanState(state: FarmState): void {
  const plans = state.extendedSystems?.farmPlan?.plans;
  if (plans === undefined) return;
  if (!Array.isArray(plans) || plans.length > FOUNDATION_BOUNDS.maxFarmPlans) {
    throw new TypeError('farmPlan must be a bounded array');
  }
  const ids = new Set<string>();
  const currentByYear = new Map<number, string>();
  const supersededTargets = new Set<string>();
  for (const plan of plans) {
    if (
      plan.id.length === 0 ||
      ids.has(plan.id) ||
      !Number.isSafeInteger(plan.yearIndex) ||
      plan.yearIndex < 0 ||
      plan.filedDay < 1 ||
      plan.filedDay > 365 ||
      !Number.isSafeInteger(plan.plannedRevenueCents) ||
      plan.plannedRevenueCents < 0 ||
      !Number.isSafeInteger(plan.plannedExpenseCents) ||
      plan.plannedExpenseCents < 0 ||
      !Number.isSafeInteger(plan.capitalIntentCents) ||
      plan.capitalIntentCents < 0 ||
      Object.values(
        plan.acreageByEnterprise as Readonly<Record<string, number>>,
      ).some((value) => !Number.isFinite(value) || value < 0)
    ) {
      throw new TypeError(`farm plan ${plan.id} is invalid`);
    }
    if (
      plan.revision !== undefined &&
      (!Number.isSafeInteger(plan.revision) || plan.revision < 1)
    ) {
      throw new TypeError(`farm plan ${plan.id} is invalid`);
    }
    if (plan.supersedes !== undefined) {
      const superseded = plans.find((entry) => entry.id === plan.supersedes);
      if (
        !ids.has(plan.supersedes) ||
        supersededTargets.has(plan.supersedes) ||
        superseded === undefined ||
        superseded.yearIndex !== plan.yearIndex ||
        plan.revision === undefined ||
        plan.revision !== (superseded.revision ?? 0) + 1
      ) {
        throw new TypeError(`farm plan ${plan.id} is invalid`);
      }
      supersededTargets.add(plan.supersedes);
    } else if (currentByYear.has(plan.yearIndex)) {
      throw new TypeError(`farm plan ${plan.id} is invalid`);
    } else {
      currentByYear.set(plan.yearIndex, plan.id);
    }
    ids.add(plan.id);
  }
}

/** Validates bounded emergency incidents and their response actions. */
export function assertIncidentState(state: FarmState): void {
  const incidents = state.extendedSystems?.incidents;
  if (incidents === undefined) return;
  if (!Array.isArray(incidents) || incidents.length > MAX_INCIDENTS) {
    throw new TypeError('incidents must be a bounded array');
  }
  const ids = new Set<string>();
  for (const incident of incidents) {
    if (
      incident.id.length === 0 ||
      ids.has(incident.id) ||
      !isIncidentKind(incident.kind) ||
      incident.openedDay < 1 ||
      incident.openedDay > 365 ||
      incident.actions.length > MAX_INCIDENT_ACTIONS ||
      typeof incident.lossPosted !== 'boolean'
    ) {
      throw new TypeError(`incident ${incident.id} is invalid`);
    }
    ids.add(incident.id);
  }
}

// @lat: [[compliance-trade#Compliance and trade integrity#Records and logbooks]]
/** Validates the bounded daily operations log and its agent-filed evidence. */
export function assertOperationsLogState(state: FarmState): void {
  const log = state.extendedSystems?.operationsLog;
  if (log === undefined) return;
  if (!Array.isArray(log) || log.length > MAX_OPERATIONS_LOG_ENTRIES) {
    throw new TypeError('operationsLog must be a bounded array');
  }
  const ids = new Set<string>();
  for (const entry of log) {
    if (
      entry.id.length === 0 ||
      ids.has(entry.id) ||
      entry.day < 1 ||
      entry.day > 365 ||
      !Number.isSafeInteger(entry.yearIndex) ||
      entry.yearIndex < 0 ||
      entry.action.length === 0 ||
      entry.action.length > 64 ||
      (entry.note !== undefined && entry.note.length > 200) ||
      typeof entry.filedByAgent !== 'boolean'
    ) {
      throw new TypeError(`operations log entry ${entry.id} is invalid`);
    }
    ids.add(entry.id);
  }
}

/** Validates bounded verification outcomes and the settled credit bucket. */
export function assertVerificationState(state: FarmState): void {
  const verification = state.extendedSystems?.verification;
  if (verification === undefined) return;
  // Counterfactual lens patches carry the priced verification bucket without a
  // full outcome ledger. An absent array is an empty bounded ledger, not a
  // malformed one. Bound and dedupe what is persisted so a replay cannot reject
  // legitimate records merely because the bucket was copied between arms.
  const outcomes = (
    Array.isArray(verification.outcomes) ? verification.outcomes : []
  ).slice(-MAX_VERIFICATION_OUTCOMES);
  const keys = new Set<string>();
  for (const record of outcomes) {
    if (
      !(VERIFY_CHECK_KINDS as readonly string[]).includes(record.checkKind) ||
      !Number.isSafeInteger(record.reworkHours) ||
      record.reworkHours < 0 ||
      !Number.isSafeInteger(record.yearIndex) ||
      record.yearIndex < 0 ||
      !Number.isSafeInteger(record.day) ||
      record.day < 1 ||
      record.day > 365 ||
      (record.finding !== 'PASS' && record.finding !== 'ISSUE_FOUND') ||
      record.key.length === 0
    ) {
      throw new TypeError(`verification record ${record.key} is invalid`);
    }
    if (keys.has(record.key)) continue;
    keys.add(record.key);
  }
  // The credit-vs-gate agreement is only meaningful for a persisted outcome
  // ledger. A lens-supplied bucket prices a proxy credit with no outcomes, so
  // it carries no audit gate to disagree with.
  if (
    Array.isArray(verification.outcomes) &&
    verification.traceabilityCreditCents !== undefined &&
    verification.traceabilityCreditCents !== cleanAuditCreditCents(state)
  ) {
    throw new TypeError('verification credit disagrees with the audit gate');
  }
}

export function assertTillageState(state: FarmState): void {
  const pending = state.workOrders.filter(
    (order) =>
      order.status !== 'complete' &&
      order.status !== 'cancelled' &&
      order.status !== 'failed',
  );
  if (pending.length === 0) return;
  for (const field of state.fields) {
    for (const order of pending) {
      if (order.fieldId !== field.id) continue;
      assertTillageSystem(field, order.operation);
    }
  }
}

/**
 * Field-drainage bounds at every phase boundary. Purpose: a caller cannot
 * persist an unbounded drain at the published fixed install price, and a
 * blowout/blocked outlet cannot leak a phantom trafficability gain. Owner:
 * state invariants; Sync: use the tile authority's published design bounds and
 * the same 0..0.25 gain envelope the Night drainage pass writes.
 */
export function assertDrainageState(state: FarmState): void {
  for (const field of state.fields) {
    const drainage = field.drainage;
    if (drainage === undefined) continue;
    if (
      !Number.isFinite(drainage.acres) ||
      drainage.acres < 0 ||
      !Number.isFinite(drainage.wetSpotFraction) ||
      drainage.wetSpotFraction < 0 ||
      drainage.wetSpotFraction > 1 ||
      !Number.isFinite(drainage.waterwayFraction) ||
      drainage.waterwayFraction < 0 ||
      drainage.waterwayFraction > 1
    ) {
      throw new TypeError(
        `drainage on ${field.id} has an out-of-band fraction`,
      );
    }
    if (drainage.tile !== null && drainage.tile !== undefined) {
      if (
        drainage.tile.spacingM < TILE_DESIGN_BOUNDS.spacingM[0] ||
        drainage.tile.spacingM > TILE_DESIGN_BOUNDS.spacingM[1] ||
        drainage.tile.depthM < TILE_DESIGN_BOUNDS.depthM[0] ||
        drainage.tile.depthM > TILE_DESIGN_BOUNDS.depthM[1] ||
        drainage.tile.drainageCoefficientMmPerDay <
          TILE_DESIGN_BOUNDS.drainageCoefficientMmPerDay[0] ||
        drainage.tile.drainageCoefficientMmPerDay >
          TILE_DESIGN_BOUNDS.drainageCoefficientMmPerDay[1]
      ) {
        throw new TypeError(
          `drainage tile design on ${field.id} is out of band`,
        );
      }
      validateTileSystem(drainage.tile);
    }
    for (const [key, value] of [
      ['tileCondition', drainage.tileCondition],
      ['waterwayCondition', drainage.waterwayCondition],
      ['pondDepthMm', drainage.pondDepthMm],
      ['trafficabilityGain', drainage.trafficabilityGain],
    ] as const) {
      if (value === undefined) continue;
      if (!Number.isFinite(value) || value < 0) {
        throw new TypeError(
          `drainage ${key} on ${field.id} must be non-negative`,
        );
      }
      if (
        (key === 'tileCondition' || key === 'waterwayCondition') &&
        value > 1
      ) {
        throw new TypeError(`drainage ${key} on ${field.id} exceeds one`);
      }
      if (key === 'trafficabilityGain' && value > 0.25) {
        throw new TypeError(
          `drainage trafficability gain on ${field.id} exceeds its band`,
        );
      }
    }
  }
}

/**
 * Rotation-history and graded-lot seams. Purpose: keep the bounded crop-history
 * series and dated graded-lot stamps trustworthy so rotation quality and
 * shelf-life settlement cannot be forged by an out-of-band record. Owner:
 * state invariants; Sync: history cap/uniqueness/order follows the field seam's
 * documented four-year merge, graded stamps follow post-harvest shelf life.
 */
export function assertHistoryAndGradedLots(state: FarmState): void {
  const beneficialLots = state.inventory.filter((lot) =>
    lot.productId.startsWith('beneficial:'),
  );
  for (const lot of beneficialLots) {
    if (!Number.isFinite(lot.quantity) || lot.quantity < 0) {
      throw new TypeError(`beneficial lot ${lot.id} has a negative quantity`);
    }
  }
  for (const field of state.fields) {
    const history = field.fieldHistory ?? [];
    if (history.length > 4) {
      throw new TypeError(`field history on ${field.id} exceeds its cap`);
    }
    const years = new Set<number>();
    let previousFieldYear = -1;
    for (const entry of history) {
      if (
        entry.cropId.length === 0 ||
        !Number.isSafeInteger(entry.yearIndex) ||
        entry.yearIndex < 0 ||
        entry.yearIndex < previousFieldYear ||
        years.has(entry.yearIndex) ||
        (entry.yieldPerAcre !== undefined &&
          (!Number.isFinite(entry.yieldPerAcre) || entry.yieldPerAcre < 0))
      ) {
        throw new TypeError(`field history on ${field.id} is invalid`);
      }
      previousFieldYear = entry.yearIndex;
      years.add(entry.yearIndex);
    }
    for (const [zoneId, series] of Object.entries(field.zoneHistories ?? {})) {
      if (series.length > 4) {
        throw new TypeError(
          `zone history on ${field.id}:${zoneId} exceeds its cap`,
        );
      }
      const cropYears = new Set<string>();
      let previousYear = -1;
      for (const entry of series) {
        const cropYear = `${entry.cropId}:${entry.yearIndex}`;
        if (
          entry.cropId.length === 0 ||
          !Number.isSafeInteger(entry.yearIndex) ||
          entry.yearIndex < 0 ||
          entry.yearIndex < previousYear ||
          cropYears.has(cropYear) ||
          (entry.yieldPerAcre !== undefined &&
            (!Number.isFinite(entry.yieldPerAcre) || entry.yieldPerAcre < 0))
        ) {
          throw new TypeError(
            `zone history on ${field.id}:${zoneId} is invalid`,
          );
        }
        previousYear = entry.yearIndex;
        cropYears.add(cropYear);
      }
    }
  }
  const gradedIds = new Set<string>();
  for (const lot of state.inventory) {
    const graded = lot as typeof lot & {
      readonly gradedAtYearIndex?: number;
      readonly gradedAtDay?: number;
      readonly gradedShelfLifeDays?: number;
      readonly gradedSpoiled?: boolean;
    };
    if (graded.gradedAtDay === undefined) continue;
    if (
      gradedIds.has(lot.id) ||
      !Number.isSafeInteger(graded.gradedAtYearIndex) ||
      (graded.gradedAtYearIndex ?? -1) < 0 ||
      !Number.isSafeInteger(graded.gradedAtDay) ||
      (graded.gradedAtDay ?? 0) < 1 ||
      (graded.gradedAtDay ?? 366) > 365 ||
      (graded.gradedShelfLifeDays !== undefined &&
        (!Number.isFinite(graded.gradedShelfLifeDays) ||
          graded.gradedShelfLifeDays <= 0))
    ) {
      throw new TypeError(`graded lot ${lot.id} has invalid shelf-life stamps`);
    }
    gradedIds.add(lot.id);
  }
}
