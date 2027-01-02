/** Additional state invariant checks split out to keep module sizes manageable. */

import { compositeIdentityKey } from '../../core/ids.ts';
import { isSyncProtocolId } from '../advanced-reproduction.ts';
import {
  agritourismPhaseCapCents,
  phaseAncillaryCapCents,
  SEASON_ANCILLARY_CAP_CENTS,
} from '../ancillary-income.ts';
import {
  FISH_GROWTH_DAYS,
  MAX_FINGERLINGS_PER_ACRE,
  MAX_FISH_PONDS,
} from '../animal-enterprises.ts';
import {
  isAutomationAssetKind,
  MAX_AUTOMATION_ASSETS,
} from '../automation-assets.ts';
import { AUTOMATION_ASSET_PROFILES } from '../automation-profiles.ts';
import {
  isActiveBeneficialRelease,
  isBeneficialId,
  MAX_BENEFICIAL_RELEASES_PER_FIELD,
} from '../beneficials.ts';
import { CALIBRATED_MACHINERY } from '../calibrated-livestock.ts';
import { isCareTask } from '../care.ts';
import { PHASES } from '../clock.ts';
import {
  ACCOUNTANT_ELECTION_RECOMMENDATION_PREFIX,
  ACCOUNTANT_TAX_PREVIEW_PREFIX,
  MAX_CONSULTATIONS,
  MAX_CONSULTS_PER_SPECIALIST,
  MIN_BRIEF_CHARS,
  SPECIALISTS,
} from '../consultation.ts';
import { CONTRACTOR_SERVICE_IDS } from '../contractor-capacity.ts';
import {
  COVENANT_BREACH_PREFIX,
  COVENANT_COLLATERAL_SALE_MARKER,
  COVENANT_DEFAULT_PREFIX,
  COVENANT_NEW_DEBT_MARKER,
  COVENANT_WAIVER_PREFIX,
  LENDER_CURE_BY_PREFIX,
} from '../covenant-markers.ts';
import { MAX_TRAILER_BED_RECORDS } from '../crop-haul.ts';
import { MAX_CROP_PLANS } from '../crop-plan.ts';
import { assertOrgHierarchy } from '../delegation.ts';
import { type AidFiling, DISASTER_AID_DOCUMENT_IDS } from '../disaster-aid.ts';
import {
  AGRITOURISM_OFFERINGS,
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
  MAX_FIELD_HISTORY_SEASONS,
  mergeFieldZoneHistoriesToField,
} from '../field-history.ts';
import { isFlowerCropId } from '../flower-contract.ts';
import {
  MAX_FORAGE_FIELDS,
  MAX_FORAGE_LOTS,
  MAX_FORAGE_TESTS,
} from '../forage.ts';
import { FORAGE_STORAGE_CAPACITY_KG } from '../forage-constants.ts';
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
import { SOIL_SERVICE_CREDIT_MEMO } from '../ledger.ts';
import { isStoredGrainLot } from '../lender.ts';
import { MAX_DISPOSAL_SETTLEMENT_KEYS } from '../livestock-husbandry.ts';
import {
  MAX_COMPOST_WINDROWS,
  MAX_MANURE_FACILITIES,
  MAX_MANURE_HAULS,
} from '../manure-storage.ts';
import {
  isStagedAdviceTopic,
  MAX_ADVICE_DEDUPE_KEYS,
  MAX_PENDING_ADVICE,
  type PendingAdviceRequest,
  type PriceSignal,
} from '../market-advice.ts';
import { MAX_MIXING_PAD_SPILL_RECORDS } from '../nutrient-timing.ts';
import { MAX_OPERATIONS_LOG_ENTRIES } from '../operations-log.ts';
import {
  blockStructureId,
  isPerennialCropId,
  isTrainingSystem,
  MAX_BLOCK_YIELD_HISTORY,
} from '../perennial-blocks.ts';
import { PEST_PROFILES } from '../pests.ts';
import { MAX_POSTHARVEST_LINES } from '../postharvest.ts';
import {
  derivePowerAvailabilityFactor,
  MAX_OUTAGE_DAYS,
  powerAvailable,
} from '../power-system.ts';
import { parseAcreageReportKey } from '../programs.ts';
import {
  MAX_PROTECTED_STRUCTURES,
  PROTECTED_STRUCTURES,
} from '../protected-cultivation.ts';
import { REPUTATION_MAX_SCORE } from '../reputation.ts';
import {
  isRoutineProcedure,
  MAX_PROCEDURES_PER_HERD,
} from '../routine-husbandry.ts';
import { powerAvailabilityBucketEnabled } from '../run-config.ts';
import { MAX_PARTS_LINES, MAX_REPAIR_JOBS } from '../shop.ts';
import { isAmendmentId, MAX_AMENDMENTS_PER_FIELD } from '../soil-amendments.ts';
import { isSpeciesChoreId } from '../species-husbandry.ts';
import {
  MAX_BOOM_SPILL_RECORDS,
  MAX_POLLINATOR_NOTICES,
  MAX_RINSATE_RECORDS,
  MAX_SPRAYER_MACHINES,
  MAX_STORAGE_RECORDS,
  productMode,
} from '../sprayer-hygiene.ts';
import { TILE_DESIGN_BOUNDS, validateTileSystem } from '../tile-drainage.ts';
import { assertTillageSystem } from '../tillage-policy.ts';
import { MAX_TRANSPLANT_BATCHES } from '../transplants.ts';
import { MAX_UPKEEP_ITEMS, UPKEEP_CATEGORIES } from '../upkeep.ts';
import {
  isProcessingLineId,
  MAX_PROCESSING_BATCHES,
  MAX_PROCESSING_LINES,
  PROCESSING_LINES,
} from '../value-added-processing.ts';
import { MAX_VRI_ZONES } from '../variable-irrigation.ts';
import {
  cleanAuditCreditCents,
  MAX_VERIFICATION_OUTCOMES,
} from '../verification.ts';
import { MAX_FROST_ARM_RECORDS } from '../water-operations.ts';
import {
  isWildlifeControlId,
  MAX_WILDLIFE_CONTROL_HISTORY_PER_FIELD,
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

/**
 * Yard diesel stock must fit the published 2,000 L fuel tank.
 * Purpose: no refuel/schedule path may leave the yard above capacity, so the
 * shared invariant rejects an over-capacity diesel total instead of hiding it.
 */
export function assertYardDieselCap(state: FarmState): void {
  const yardDieselL = state.inventory
    .filter((lot) => lot.productId === 'diesel')
    .reduce((total, lot) => total + lot.quantity, 0);
  const inboundDieselL = state.scheduled
    .filter(
      (item) =>
        item.productId === 'diesel' &&
        (item.kind === 'fuel_delivery' || item.kind === 'input_delivery'),
    )
    .reduce((total, item) => total + (item.quantity ?? 0), 0);
  const capacityL = 2000;
  if (yardDieselL + inboundDieselL > capacityL + 1e-9) {
    throw new TypeError(
      `yard diesel stock ${yardDieselL + inboundDieselL} L exceeds the ${capacityL} L tank capacity`,
    );
  }
}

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
    const postharvestLineIds = new Set(
      postharvest.lines.map((line) => line.id),
    );
    if (postharvestLineIds.size !== postharvest.lines.length) {
      throw new TypeError('postharvest line ids are not unique');
    }
    const postharvestHighWater = postharvest.lineHighWater;
    if (
      postharvestHighWater !== undefined &&
      (!Number.isSafeInteger(postharvestHighWater) || postharvestHighWater < 0)
    ) {
      throw new TypeError('postharvest line high-water mark is invalid');
    }
    const highestPostharvestSuffix = postharvest.lines.reduce((max, line) => {
      const match = /^POST-\d+-(\d+)$/.exec(line.id);
      return match === null ? max : Math.max(max, Number(match[1]));
    }, 0);
    if (
      postharvestHighWater !== undefined &&
      postharvestHighWater < highestPostharvestSuffix
    ) {
      throw new TypeError(
        'postharvest line high-water mark is behind live line ids',
      );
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
        !fieldIds.has(structure.fieldId) ||
        (structure.coveredAcres !== undefined &&
          (!Number.isFinite(structure.coveredAcres) ||
            structure.coveredAcres <= 0)),
    )
  ) {
    throw new TypeError('protected structure is invalid');
  }
  // Non-overlapping blocks accumulate up to the field footprint.
  const coverByField = new Map<string, number>();
  for (const structure of structures) {
    const acres =
      structure.coveredAcres ??
      PROTECTED_STRUCTURES[structure.kind]?.coveredAcres ??
      0;
    coverByField.set(
      structure.fieldId,
      (coverByField.get(structure.fieldId) ?? 0) + acres,
    );
  }
  for (const field of state.fields) {
    const covered = coverByField.get(field.id);
    if (covered !== undefined && covered > field.acres + 1e-6) {
      throw new TypeError(
        'protected structure cover exceeds the field acreage',
      );
    }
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
  if (
    state.fields.some((field) => {
      const conditionPct = field.protectedStructure?.conditionPct;
      return (
        conditionPct !== undefined &&
        (!Number.isFinite(conditionPct) ||
          conditionPct < 0 ||
          conditionPct > 100)
      );
    })
  ) {
    throw new TypeError('protected structure condition is invalid');
  }
}

/** Validates the opt-in aquaculture pond seam. */
export function assertAquacultureState(state: FarmState): void {
  const ponds = state.extendedSystems?.aquaculture?.ponds ?? [];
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
          (!Number.isFinite(pond.residueLb) || pond.residueLb < 0)) ||
        (pond.contaminationPct !== undefined &&
          (!Number.isFinite(pond.contaminationPct) ||
            pond.contaminationPct < 0 ||
            pond.contaminationPct > 100)) ||
        (pond.diseaseSeverityPct !== undefined &&
          (!Number.isFinite(pond.diseaseSeverityPct) ||
            pond.diseaseSeverityPct < 0 ||
            pond.diseaseSeverityPct > 100)) ||
        (pond.diseaseDaysRemaining !== undefined &&
          (!Number.isSafeInteger(pond.diseaseDaysRemaining) ||
            pond.diseaseDaysRemaining < 0)) ||
        (pond.diseaseTreatmentDaysRemaining !== undefined &&
          (!Number.isSafeInteger(pond.diseaseTreatmentDaysRemaining) ||
            pond.diseaseTreatmentDaysRemaining < 0)) ||
        (pond.worstNightDeaths !== undefined &&
          (!Number.isSafeInteger(pond.worstNightDeaths) ||
            pond.worstNightDeaths < 0))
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
  const eventIds = new Set<string>();
  for (const event of diversified.events) {
    const offering = AGRITOURISM_OFFERINGS[event.offeringId];
    if (
      offering === undefined ||
      eventIds.has(event.id) ||
      !Number.isSafeInteger(event.heads) ||
      event.heads < 1 ||
      event.heads > offering.maxHeadsPerDay ||
      !Number.isSafeInteger(event.yearIndex) ||
      event.yearIndex < 0 ||
      !Number.isSafeInteger(event.day) ||
      event.day < 1 ||
      event.day > 365 ||
      !Number.isSafeInteger(event.revenueCents) ||
      event.revenueCents < 0 ||
      !Number.isSafeInteger(event.labourCostCents) ||
      event.labourCostCents < 0
    ) {
      throw new TypeError('agritourism event is invalid');
    }
    eventIds.add(event.id);
  }
  if (diversified.agritourismPhase !== undefined) {
    const record = diversified.agritourismPhase;
    const validPhase =
      record.phase === 'morning' ||
      record.phase === 'afternoon' ||
      record.phase === 'evening';
    if (
      !Number.isSafeInteger(record.yearIndex) ||
      record.yearIndex < 0 ||
      !Number.isSafeInteger(record.day) ||
      record.day < 1 ||
      record.day > 365 ||
      !validPhase ||
      !Number.isSafeInteger(record.cents) ||
      record.cents < 0 ||
      record.cents > agritourismPhaseCapCents(record.phase)
    ) {
      throw new TypeError('agritourism phase record is invalid');
    }
  }
  const fieldIds = new Set(state.fields.map((field) => field.id));
  const structureIds = new Set(
    state.structures.map((structure) => structure.id),
  );
  const energySiteIds = new Set<string>();
  for (const site of diversified.energySites) {
    const field =
      fieldIds.has(site.fieldId) === false
        ? undefined
        : state.fields.find((candidate) => candidate.id === site.fieldId);
    if (
      typeof site.id !== 'string' ||
      site.id.length === 0 ||
      energySiteIds.has(site.id) ||
      field === undefined ||
      !Number.isSafeInteger(site.installedYearIndex) ||
      site.installedYearIndex < 0 ||
      !Number.isSafeInteger(site.installedDay) ||
      site.installedDay < 1 ||
      site.installedDay > 365 ||
      !Number.isFinite(site.acres) ||
      site.acres <= 0 ||
      !Number.isSafeInteger(site.capitalCents) ||
      site.capitalCents < 0 ||
      !Number.isSafeInteger(site.annualRevenueCents) ||
      site.annualRevenueCents < 0 ||
      site.decommissionLiabilityCents < 0 ||
      ((site.financing ?? 'own') === 'own' && !structureIds.has(site.id)) ||
      field.energyUse === undefined ||
      field.energyUse.technology !== site.technology ||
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
          site.lastSettledYearIndex < 0))
    ) {
      throw new TypeError('energy meter reading is invalid');
    }
    energySiteIds.add(site.id);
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
  const assetIds = new Set<string>();
  for (const asset of assets) {
    if (typeof asset.id !== 'string' || asset.id === '') {
      throw new TypeError('automation asset id is required');
    }
    if (assetIds.has(asset.id)) {
      throw new TypeError('automation asset id is duplicated');
    }
    assetIds.add(asset.id);
  }
  if (
    assets.some(
      (asset) =>
        !isAutomationAssetKind(asset.kind) ||
        !Number.isFinite(asset.conditionPct) ||
        asset.conditionPct < 0 ||
        asset.conditionPct > 100 ||
        !Number.isSafeInteger(asset.installedYearIndex) ||
        asset.installedYearIndex < 0 ||
        asset.installedYearIndex > state.clock.yearIndex ||
        !Number.isSafeInteger(asset.installedDay) ||
        asset.installedDay < 1 ||
        asset.installedDay > 365 ||
        (asset.lastMaintenanceYearIndex !== undefined &&
          (!Number.isSafeInteger(asset.lastMaintenanceYearIndex) ||
            asset.lastMaintenanceYearIndex < 0 ||
            asset.lastMaintenanceYearIndex > state.clock.yearIndex)),
    )
  ) {
    throw new TypeError('automation asset is invalid');
  }
  if (
    assets.some((asset) => {
      if (asset.kind === 'auto_feeder') {
        return (
          asset.linkedId === undefined ||
          !state.livestock.some((herd) => herd.id === asset.linkedId)
        );
      }
      if (
        asset.linkedId === undefined ||
        AUTOMATION_ASSET_PROFILES[asset.kind]?.scaleBasis !== 'head'
      ) {
        return false;
      }
      return !state.livestock.some((herd) => herd.id === asset.linkedId);
    })
  ) {
    throw new TypeError(
      'automation asset linkedId must resolve to a live enterprise',
    );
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
    if (
      power.autoTransfer === true &&
      power.autoTransferSource !== 'installed_generator' &&
      !(state.extendedSystems?.automationAssets?.assets ?? []).some(
        (asset) => asset.kind === 'generator_auto_transfer',
      )
    ) {
      throw new TypeError(
        'power autoTransfer requires a generator_auto_transfer asset',
      );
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
    const targetYield =
      plan.unit === 'bunch'
        ? plan.targetYieldBunchesPerAcre
        : plan.targetYieldBuPerAcre;
    if (
      plan.id.length === 0 ||
      planIds.has(plan.id) ||
      !fieldIds.has(plan.fieldId) ||
      !Number.isFinite(targetYield) ||
      (targetYield ?? 0) < 0
    ) {
      throw new TypeError(`crop plan ${plan.id} is invalid`);
    }
    planIds.add(plan.id);
  }
  const beneficialReleaseIds = new Set<string>();
  let highestBeneficialReleaseSequence = 0;
  const wildlifeControlIds = new Set<string>();
  const wildlifeObservationIds = new Set<string>();
  let highestWildlifeControlSequence = 0;
  let highestWildlifeObservationSequence = 0;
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
      const sequence = /^BEN-(\d+)$/.exec(release.id)?.[1];
      if (sequence !== undefined) {
        highestBeneficialReleaseSequence = Math.max(
          highestBeneficialReleaseSequence,
          Number(sequence),
        );
      }
    }
    if (
      releases.some(
        (release) =>
          !isBeneficialId(release.beneficialId) ||
          !Number.isSafeInteger(release.releasedYearIndex) ||
          release.releasedYearIndex < 0 ||
          !Number.isSafeInteger(release.releasedDay) ||
          release.releasedDay < 1 ||
          release.releasedDay > 365 ||
          release.untilDay < release.releasedDay ||
          release.untilDay > 365,
      )
    ) {
      throw new TypeError(`beneficial release on ${field.id} is invalid`);
    }
    if (
      releases.some(
        (release) =>
          release.targetPestIds !== undefined &&
          (!Array.isArray(release.targetPestIds) ||
            release.targetPestIds.length === 0 ||
            release.targetPestIds.some(
              (pestId) =>
                typeof pestId !== 'string' ||
                !Object.hasOwn(PEST_PROFILES, pestId),
            )),
      )
    ) {
      throw new TypeError(`beneficial release on ${field.id} is invalid`);
    }
    if (
      state.beneficialReleaseSequence !== undefined &&
      (!Number.isSafeInteger(state.beneficialReleaseSequence) ||
        state.beneficialReleaseSequence < highestBeneficialReleaseSequence)
    ) {
      throw new TypeError(
        `beneficial release sequence ${state.beneficialReleaseSequence} is below the highest live id`,
      );
    }
    const amendments = field.amendments ?? [];
    if (amendments.length > MAX_AMENDMENTS_PER_FIELD) {
      throw new TypeError(`amendments on ${field.id} exceed their cap`);
    }
    if (
      amendments.some((record) => {
        if (
          !isAmendmentId(record.amendmentId) ||
          !Number.isSafeInteger(record.appliedYearIndex) ||
          record.appliedYearIndex < 0 ||
          record.appliedDay < 1 ||
          record.appliedDay > 365 ||
          record.untilDay < record.appliedDay ||
          record.untilDay > 730
        ) {
          return true;
        }
        if (
          record.durationDays !== undefined &&
          (!Number.isFinite(record.durationDays) || record.durationDays < 0)
        ) {
          return true;
        }
        if (record.untilYearIndex !== undefined) {
          if (!Number.isSafeInteger(record.untilYearIndex)) return true;
          // `untilYearIndex` must be the crop year the authored duration ends
          // in; a mismatched stamp would make a 730-day record expire early.
          const duration =
            record.durationDays ??
            Math.max(0, record.untilDay - record.appliedDay);
          const expected = Math.floor(
            (record.appliedYearIndex * 365 + record.appliedDay + duration - 1) /
              365,
          );
          if (record.untilYearIndex !== expected) return true;
        }
        return false;
      })
    ) {
      throw new TypeError(`amendment on ${field.id} is invalid`);
    }
    const block = field.perennialBlock;
    if (block !== undefined) {
      const nonNegativeYear = (value: number | undefined): boolean =>
        value === undefined || (Number.isSafeInteger(value) && value >= 0);
      const historyYearsAscending = block.yieldHistory.every((entry, index) => {
        if (!Number.isSafeInteger(entry.year) || entry.year < 0) {
          return false;
        }
        return (
          index === 0 ||
          entry.year > (block.yieldHistory[index - 1]?.year ?? -1)
        );
      });
      const historyFlagsValid = block.yieldHistory.every((entry) => {
        if (
          entry.advisory !== undefined &&
          typeof entry.advisory !== 'boolean'
        ) {
          return false;
        }
        if (entry.skipped !== undefined && typeof entry.skipped !== 'boolean') {
          return false;
        }
        return true;
      });
      const injuryValid =
        block.frostInjuryPct === undefined ||
        (Number.isFinite(block.frostInjuryPct) &&
          block.frostInjuryPct >= 0 &&
          block.frostInjuryPct <= 100);
      const chillValid =
        block.chillHoursAccumulated === undefined ||
        (Number.isFinite(block.chillHoursAccumulated) &&
          block.chillHoursAccumulated >= 0);
      if (
        !isPerennialCropId(block.cropId) ||
        !isTrainingSystem(block.trainingSystem) ||
        !Number.isSafeInteger(block.establishedYearIndex) ||
        block.establishedYearIndex < 0 ||
        block.establishedDay < 1 ||
        block.establishedDay > 365 ||
        (block.cropLoadPct !== undefined &&
          (!Number.isInteger(block.cropLoadPct) ||
            block.cropLoadPct < 0 ||
            block.cropLoadPct > 100)) ||
        block.yieldHistory.length > MAX_BLOCK_YIELD_HISTORY ||
        block.yieldHistory.some(
          (entry) =>
            !Number.isFinite(entry.score) || entry.score < 0 || entry.score > 1,
        ) ||
        !historyYearsAscending ||
        !historyFlagsValid ||
        !injuryValid ||
        !chillValid ||
        !nonNegativeYear(block.lastFrostInjuryYearIndex) ||
        !nonNegativeYear(block.lastDiseaseYearIndex) ||
        !nonNegativeYear(block.lastPruneYearIndex) ||
        !nonNegativeYear(block.lastThinYearIndex) ||
        (block.lastPruneSeasonStartYear !== undefined &&
          !Number.isSafeInteger(block.lastPruneSeasonStartYear)) ||
        (block.chillSeasonStartYear !== undefined &&
          !Number.isSafeInteger(block.chillSeasonStartYear)) ||
        (block.acres !== undefined &&
          (!Number.isFinite(block.acres) ||
            block.acres <= 0 ||
            block.acres > field.acres))
      ) {
        throw new TypeError(`perennial block on ${field.id} is invalid`);
      }
      // The block's NAV structure is its only priced exit: a block without it
      // would make removal return UNKNOWN_STRUCTURE while the card still
      // reported a net book value, so pin the pairing on every tick.
      const structureId = blockStructureId(field.id);
      if (!state.structures.some((structure) => structure.id === structureId)) {
        throw new TypeError(
          `perennial block on ${field.id} has no ${structureId} structure`,
        );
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
    if (
      field.intercropTerminatedYearIndex !== undefined &&
      (!Number.isSafeInteger(field.intercropTerminatedYearIndex) ||
        field.intercropTerminatedYearIndex < 0)
    ) {
      throw new TypeError(
        `intercrop termination stamp on ${field.id} is invalid`,
      );
    }
    if (
      field.lastIntercropTerminationYearIndex !== undefined &&
      (!Number.isSafeInteger(field.lastIntercropTerminationYearIndex) ||
        field.lastIntercropTerminationYearIndex < 0 ||
        field.lastIntercropTerminationDay === undefined ||
        field.lastIntercropTerminationDay < 1 ||
        field.lastIntercropTerminationDay > 365)
    ) {
      throw new TypeError(
        `last intercrop termination on ${field.id} is invalid`,
      );
    }
    const wildlife = field.wildlife;
    if (wildlife === undefined) continue;
    if (
      wildlife.controls.length > MAX_WILDLIFE_CONTROLS_PER_FIELD ||
      wildlife.observations.length > MAX_WILDLIFE_OBSERVATIONS_PER_FIELD ||
      (wildlife.controlHistory?.length ?? 0) >
        MAX_WILDLIFE_CONTROL_HISTORY_PER_FIELD
    ) {
      throw new TypeError(`wildlife records on ${field.id} exceed their caps`);
    }
    if (
      wildlife.controls.some(
        (control) =>
          !isWildlifeControlId(control.controlId) ||
          control.id.length === 0 ||
          wildlifeControlIds.has(control.id) ||
          control.installedDay < 1 ||
          control.installedDay > 365,
      )
    ) {
      throw new TypeError(`wildlife control on ${field.id} is invalid`);
    }
    for (const control of wildlife.controls) {
      wildlifeControlIds.add(control.id);
      const sequence = /^WC-(\d+)$/.exec(control.id)?.[1];
      if (sequence !== undefined) {
        highestWildlifeControlSequence = Math.max(
          highestWildlifeControlSequence,
          Number(sequence),
        );
      }
    }
    if (
      (wildlife.controlHistory ?? []).some(
        (control) =>
          !isWildlifeControlId(control.controlId) ||
          control.id.length === 0 ||
          wildlifeControlIds.has(control.id) ||
          control.installedDay < 1 ||
          control.installedDay > 365,
      )
    ) {
      throw new TypeError(`wildlife control history on ${field.id} is invalid`);
    }
    for (const control of wildlife.controlHistory ?? []) {
      wildlifeControlIds.add(control.id);
      const sequence = /^WC-(\d+)$/.exec(control.id)?.[1];
      if (sequence !== undefined) {
        highestWildlifeControlSequence = Math.max(
          highestWildlifeControlSequence,
          Number(sequence),
        );
      }
    }
    if (
      wildlife.observations.some(
        (observation) =>
          observation.id.length === 0 ||
          wildlifeObservationIds.has(observation.id) ||
          observation.day < 1 ||
          observation.day > 365 ||
          Object.values(observation.values).some(
            (value) => !Number.isFinite(value) || value < 0 || value > 1,
          ),
      )
    ) {
      throw new TypeError(`wildlife observation on ${field.id} is invalid`);
    }
    for (const observation of wildlife.observations) {
      wildlifeObservationIds.add(observation.id);
      const sequence = /^WS-(\d+)$/.exec(observation.id)?.[1];
      if (sequence !== undefined) {
        highestWildlifeObservationSequence = Math.max(
          highestWildlifeObservationSequence,
          Number(sequence),
        );
      }
    }
  }
  if (
    state.wildlifeControlSequence !== undefined &&
    (!Number.isSafeInteger(state.wildlifeControlSequence) ||
      state.wildlifeControlSequence < highestWildlifeControlSequence)
  ) {
    throw new TypeError(
      `wildlife control sequence ${state.wildlifeControlSequence} is below the highest live id`,
    );
  }
  if (
    state.wildlifeObservationSequence !== undefined &&
    (!Number.isSafeInteger(state.wildlifeObservationSequence) ||
      state.wildlifeObservationSequence < highestWildlifeObservationSequence)
  ) {
    throw new TypeError(
      `wildlife observation sequence ${state.wildlifeObservationSequence} is below the highest live id`,
    );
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
          (detail.lastEggCollectDay < 1 || detail.lastEggCollectDay > 365)) ||
        (detail.choreStamps !== undefined &&
          (Object.keys(detail.choreStamps).length > 9 ||
            Object.entries(detail.choreStamps).some(
              ([id, stamp]) =>
                !isSpeciesChoreId(id) ||
                !Number.isSafeInteger(stamp.yearIndex) ||
                stamp.yearIndex < 0 ||
                !Number.isSafeInteger(stamp.day) ||
                stamp.day < 1 ||
                stamp.day > 365,
            )))
      ) {
        throw new TypeError(`species detail on ${herd.id} is invalid`);
      }
    }
    const reproduction = herd.advancedReproduction;
    if (reproduction !== undefined) {
      const transferIds = reproduction.transfers.map((transfer) => transfer.id);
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
            typeof protocol.succeeded !== 'boolean' ||
            (protocol.semenSku !== undefined &&
              protocol.semenSku !== 'bargain' &&
              protocol.semenSku !== 'standard' &&
              protocol.semenSku !== 'premium') ||
            (protocol.nitrogenTankLevelPct !== undefined &&
              (!Number.isFinite(protocol.nitrogenTankLevelPct) ||
                protocol.nitrogenTankLevelPct < 0 ||
                protocol.nitrogenTankLevelPct > 100)),
        ) ||
        reproduction.transfers.length > FOUNDATION_BOUNDS.maxEmbryoTransfers ||
        new Set(transferIds).size !== transferIds.length ||
        reproduction.transfers.some(
          (transfer) =>
            transfer.id.length === 0 ||
            transfer.donorHerdId.length === 0 ||
            transfer.recipientHerdId.length === 0 ||
            transfer.day < 1 ||
            transfer.day > 365 ||
            typeof transfer.succeeded !== 'boolean',
        )
      ) {
        throw new TypeError(`advanced reproduction on ${herd.id} is invalid`);
      }
    }
  }
  // Every `PERENNIAL-<fieldId>` structure must belong to a live block; an
  // orphan would carry NAV with no block to settle it.
  for (const structure of state.structures) {
    if (!structure.id.startsWith('PERENNIAL-')) continue;
    const fieldId = structure.id.slice('PERENNIAL-'.length);
    const owner = state.fields.find((field) => field.id === fieldId);
    if (owner?.perennialBlock === undefined) {
      throw new TypeError(
        `structure ${structure.id} has no perennial block on ${fieldId}`,
      );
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
  // Contractor booking ids are
  // `CONTRACTOR-<service>-<year>-<field>-<startDay>-<sequence>`: the
  // sequence restarts once a settled row is pruned, so the same id can be
  // re-minted in a later year for a different field. Refuse the collision by
  // composite identity (year + field + instance) instead of shadowing the old
  // booking silently.
  const bookingIdentities = new Set<string>();
  for (const item of state.scheduled) {
    if (item.kind === 'custom_work') {
      throw new TypeError(
        'custom_work scheduled rows are not valid: custom-job crew cost posts synchronously',
      );
    }
    if (item.kind !== 'contractor_booking') continue;
    const key = compositeIdentityKey(
      item.dueYearIndex ?? state.clock.yearIndex,
      item.supplierId,
      item.id,
    );
    if (bookingIdentities.has(key)) {
      throw new TypeError(
        'scheduled contractor bookings repeat a year/field/instance identity',
      );
    }
    bookingIdentities.add(key);
  }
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
      if (
        item.effectKind !== undefined &&
        item.effectKind !== 'recorded_only' &&
        item.effectKind !== 'field_effect'
      ) {
        throw new TypeError(
          `scheduled contractor booking ${item.id} has an invalid effectKind`,
        );
      }
      const spec = item.contractorSpec as
        | {
            readonly service?: string;
            readonly fieldId?: string;
            readonly weekIndex?: number;
            readonly crewDays?: number;
            readonly startDay?: number;
            readonly endDay?: number;
          }
        | undefined;
      if (spec !== undefined) {
        const startDay = spec.startDay;
        const endDay = spec.endDay;
        const weekIndex = spec.weekIndex;
        if (
          startDay !== undefined &&
          (!Number.isSafeInteger(startDay) || startDay < 1 || startDay > 365)
        ) {
          throw new TypeError(
            `scheduled contractor booking ${item.id} has an invalid startDay`,
          );
        }
        if (
          endDay !== undefined &&
          (!Number.isSafeInteger(endDay) ||
            endDay < (startDay ?? 1) ||
            endDay > 365)
        ) {
          throw new TypeError(
            `scheduled contractor booking ${item.id} has an invalid endDay`,
          );
        }
        if (
          weekIndex !== undefined &&
          (!Number.isSafeInteger(weekIndex) || weekIndex < 0 || weekIndex > 52)
        ) {
          throw new TypeError(
            `scheduled contractor booking ${item.id} has an invalid weekIndex`,
          );
        }
        if (
          weekIndex !== undefined &&
          startDay !== undefined &&
          weekIndex !== Math.floor((startDay - 1) / 7)
        ) {
          throw new TypeError(
            `scheduled contractor booking ${item.id} weekIndex disagrees with startDay`,
          );
        }
        if (spec.service !== undefined && spec.service !== item.productId) {
          throw new TypeError(
            `scheduled contractor booking ${item.id} service disagrees with productId`,
          );
        }
        if (spec.fieldId !== undefined && spec.fieldId !== item.supplierId) {
          throw new TypeError(
            `scheduled contractor booking ${item.id} fieldId disagrees with supplierId`,
          );
        }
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
    if (item.kind === 'fuel_delivery') {
      if (
        !Number.isSafeInteger(item.dueYearIndex) ||
        (item.dueYearIndex ?? -1) < 0 ||
        !Number.isSafeInteger(item.dueDay) ||
        item.dueDay < 1 ||
        item.dueDay > 365 ||
        item.amountCents === null ||
        !Number.isSafeInteger(item.amountCents) ||
        item.amountCents <= 0 ||
        item.productId !== 'diesel' ||
        item.inventoryLotId === undefined ||
        item.inventoryLotId.length === 0 ||
        item.supplierId === undefined ||
        item.supplierId.length === 0 ||
        item.unit === undefined ||
        item.unit.length === 0 ||
        !Number.isSafeInteger(item.quantity) ||
        (item.quantity ?? 0) <= 0
      ) {
        throw new TypeError(`scheduled fuel delivery ${item.id} is invalid`);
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
      application.startedAt.ticks < 0 ||
      (application.lastAuditYearIndex !== undefined &&
        (!Number.isSafeInteger(application.lastAuditYearIndex) ||
          application.lastAuditYearIndex < 0)) ||
      (application.lastAuditPassed !== undefined &&
        typeof application.lastAuditPassed !== 'boolean') ||
      (application.suspendedUntilDay === undefined) !==
        (application.suspendedUntilYearIndex === undefined) ||
      (application.suspendedUntilDay !== undefined &&
        (!Number.isSafeInteger(application.suspendedUntilDay) ||
          application.suspendedUntilDay < 1 ||
          application.suspendedUntilDay > 365)) ||
      (application.suspendedUntilYearIndex !== undefined &&
        (!Number.isSafeInteger(application.suspendedUntilYearIndex) ||
          application.suspendedUntilYearIndex < 0))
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
      if (application.recordCount !== application.records.length) {
        throw new TypeError(
          'certification recordCount must match the records array length',
        );
      }
      const recordKeys = new Set<string>();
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
        const subject =
          typeof record.fieldId === 'string' && record.fieldId.length > 0
            ? `field:${record.fieldId}`
            : `herd:${record.herdId ?? ''}`;
        const key = `${subject}:${record.yearIndex}:${record.day}`;
        if (recordKeys.has(key)) {
          throw new TypeError(
            'certification record duplicates dated field/herd evidence',
          );
        }
        recordKeys.add(key);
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
  const lineKinds = new Set<string>();
  const structureIds = new Set(
    state.structures.map((structure) => structure.id),
  );
  if (
    valueAdded.lines.some(
      (line) =>
        !isProcessingLineId(line.kind) ||
        line.id.length === 0 ||
        lineIds.size !== valueAdded.lines.length ||
        lineKinds.has(line.kind) ||
        !structureIds.has(line.id),
    )
  ) {
    throw new TypeError('value-added line is invalid');
  }
  for (const line of valueAdded.lines) lineKinds.add(line.kind);
  const batchIds = new Set<string>();
  // A live batch must reference a line this farm still owns. A sold batch's
  // line may already have been decommissioned (its output lot is gone, so the
  // decommission precheck allowed it), which is why ownership binds to active
  // output lots instead of lingering history rows.
  const activeLotsById = new Map(
    state.inventory
      .filter((lot) => Number.isFinite(lot.quantity) && lot.quantity > 0)
      .map((lot) => [lot.id, lot] as const),
  );
  const activeOutputLotIds = new Set(activeLotsById.keys());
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
      batch.lineId.length === 0 ||
      (activeOutputLotIds.has(batch.outputLotId) &&
        (!lineIds.has(batch.lineId) ||
          activeLotsById.get(batch.outputLotId)?.productId !==
            `processed_${batch.kind}`)) ||
      typeof batch.sourceLotId !== 'string' ||
      batch.sourceLotId.length === 0 ||
      !isProcessingLineId(batch.kind) ||
      !Number.isSafeInteger(batch.producedYearIndex) ||
      batch.producedYearIndex < 0 ||
      !Number.isSafeInteger(batch.producedDay) ||
      batch.producedDay < 1 ||
      batch.producedDay > 365 ||
      !Number.isSafeInteger(batch.shelfLifeDays) ||
      batch.shelfLifeDays < 1 ||
      typeof batch.spoiled !== 'boolean' ||
      (batch.processedKg !== undefined &&
        (!Number.isFinite(batch.processedKg) || batch.processedKg < 0)) ||
      (batch.packagingState !== undefined &&
        (typeof batch.packagingState.packaged !== 'boolean' ||
          !Number.isSafeInteger(batch.packagingState.costCents) ||
          batch.packagingState.costCents < 0))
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
  if (
    valueAdded.lineHighWater !== undefined &&
    (!Number.isSafeInteger(valueAdded.lineHighWater) ||
      valueAdded.lineHighWater < 0)
  ) {
    throw new TypeError('value-added line high-water mark is invalid');
  }
  const highestValueAddedSuffix = valueAdded.lines.reduce((max, line) => {
    const match = /(\d+)$/.exec(line.id);
    return match === null ? max : Math.max(max, Number(match[1]));
  }, 0);
  if (
    valueAdded.lineHighWater !== undefined &&
    valueAdded.lineHighWater < highestValueAddedSuffix
  ) {
    throw new TypeError(
      'value-added line high-water mark is behind live line ids',
    );
  }
  const dayKey = valueAdded.processedDayKey;
  if (dayKey !== undefined && !/^\d+-\d{1,3}$/.test(dayKey)) {
    throw new TypeError('value-added processed day key is invalid');
  }
  const kgByLine = valueAdded.processedTodayKgByLine;
  if (kgByLine !== undefined) {
    for (const [lineId, processedKg] of Object.entries(kgByLine)) {
      const line = valueAdded.lines.find((entry) => entry.id === lineId);
      if (
        line === undefined ||
        !Number.isFinite(processedKg) ||
        processedKg < 0 ||
        processedKg > PROCESSING_LINES[line.kind].capacityKgPerDay
      ) {
        throw new TypeError('value-added capacity ledger is invalid');
      }
    }
  }
}

/** Validates bounded security controls and alarm events. */
const FORAGE_CROP_IDS = ['alfalfa', 'cover_mix'] as const;
const FORAGE_STORAGE_IDS = ['barn', 'field', 'bag', 'bunker'] as const;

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
    work.sessions.some(
      (session) =>
        session.workOrderId !== undefined &&
        !state.workOrders.some(
          (order) =>
            order.id === session.workOrderId && order.operation === 'herd_work',
        ),
    )
  ) {
    throw new TypeError('herd work session references an unknown work order');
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
        crew.startDay > 365 ||
        crew.startDay + crew.days - 1 > 365 ||
        (crew.yearIndex !== undefined &&
          (!Number.isSafeInteger(crew.yearIndex) || crew.yearIndex < 0)) ||
        (crew.bookedAcres !== undefined &&
          (!Number.isFinite(crew.bookedAcres) || crew.bookedAcres <= 0)),
    )
  ) {
    throw new TypeError('custom crew booking is invalid');
  }
  for (const field of state.fields) {
    if (
      field.strawFate !== undefined &&
      field.strawFate !== 'bale' &&
      field.strawFate !== 'chop' &&
      field.strawFate !== 'graze'
    ) {
      throw new TypeError('field straw fate is invalid');
    }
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
  if (
    shop.parts.length > MAX_PARTS_LINES ||
    shop.jobs.length > MAX_REPAIR_JOBS ||
    shop.bayHours < 0
  ) {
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
    shop.parts.some(
      (line) =>
        line.deliveredQuantity !== undefined &&
        (!Number.isSafeInteger(line.deliveredQuantity) ||
          line.deliveredQuantity < 0 ||
          line.deliveredQuantity > line.quantity),
    )
  ) {
    throw new TypeError('parts delivered quantity is invalid');
  }
  if (
    shop.jobs.some(
      (job) => job.quoteCents < 0 || job.labourHours < 0 || job.readyDay < 0,
    )
  ) {
    throw new TypeError('repair job is invalid');
  }
}

/** Litres per US gallon used to convert the calibrated fuel band to tank units. */
const DRYER_FUEL_LITRES_PER_GALLON = 3.785411784;

/**
 * Validated per-bushel-per-point dryer fuel band in litres. Purpose: an
 * engine-acquired dryer may only carry a rate inside the published
 * `CALIBRATED_MACHINERY.dryingFuelGalPerBuPerPoint` band, so no writer or
 * imported save can persist an arbitrarily favourable burn.
 */
export const DRYER_FUEL_LITRES_BAND = {
  min:
    Math.floor(
      CALIBRATED_MACHINERY.dryingFuelGalPerBuPerPoint.min *
        DRYER_FUEL_LITRES_PER_GALLON *
        1e6,
    ) / 1e6,
  max:
    Math.ceil(
      CALIBRATED_MACHINERY.dryingFuelGalPerBuPerPoint.max *
        DRYER_FUEL_LITRES_PER_GALLON *
        1e6,
    ) / 1e6,
} as const;

/** Validates the optional persisted dryer fixed asset. */
export function assertDryerAssetState(state: FarmState): void {
  const dryer = state.dryer;
  if (dryer === undefined) return;
  const engineAcquired = dryer.fullResaleValueCents !== undefined;
  const fuelRateInvalid = engineAcquired
    ? !Number.isFinite(dryer.fuelLitresPerBu) ||
      dryer.fuelLitresPerBu < DRYER_FUEL_LITRES_BAND.min ||
      dryer.fuelLitresPerBu > DRYER_FUEL_LITRES_BAND.max
    : !Number.isFinite(dryer.fuelLitresPerBu) ||
      dryer.fuelLitresPerBu < 0 ||
      dryer.fuelLitresPerBu > 1;
  if (
    typeof dryer.id !== 'string' ||
    dryer.id.length === 0 ||
    !Number.isFinite(dryer.capacityBuPerHour) ||
    dryer.capacityBuPerHour <= 0 ||
    dryer.capacityBuPerHour > (engineAcquired ? 5_000 : 100_000) ||
    fuelRateInvalid ||
    (dryer.conditionPct !== undefined &&
      (!Number.isFinite(dryer.conditionPct) ||
        dryer.conditionPct < 0 ||
        dryer.conditionPct > 100)) ||
    (dryer.outOfService !== undefined &&
      typeof dryer.outOfService !== 'boolean') ||
    (dryer.airTemperatureC !== undefined &&
      (!Number.isFinite(dryer.airTemperatureC) ||
        dryer.airTemperatureC < -50 ||
        dryer.airTemperatureC > 150)) ||
    (dryer.fuelGallonsAvailable !== undefined &&
      (!Number.isFinite(dryer.fuelGallonsAvailable) ||
        dryer.fuelGallonsAvailable < 0)) ||
    (dryer.fullResaleValueCents !== undefined &&
      (!Number.isSafeInteger(dryer.fullResaleValueCents) ||
        dryer.fullResaleValueCents < 0))
  ) {
    throw new TypeError('dryer asset is invalid');
  }
}

/**
 * Validates season harvest records. Length is exempt: harvest completions
 * append one row each and no writer caps the log.
 */
export function assertHarvestLogState(state: FarmState): void {
  const log = state.harvestLog;
  if (log === undefined) return;
  if (!Array.isArray(log)) {
    throw new TypeError('harvest log must be an array');
  }
  for (const entry of log) {
    if (
      typeof entry.cropId !== 'string' ||
      entry.cropId.length === 0 ||
      !Number.isSafeInteger(entry.yearIndex) ||
      entry.yearIndex < 0 ||
      !Number.isSafeInteger(entry.day) ||
      entry.day < 1 ||
      entry.day > 365 ||
      !Number.isFinite(entry.bushels) ||
      entry.bushels < 0 ||
      !Number.isFinite(entry.acres) ||
      entry.acres < 0
    ) {
      throw new TypeError('harvest log entry is invalid');
    }
  }
}

/** Validates the optional upkeep ledger seam against its published cap. */
export function assertUpkeepLedgerState(state: FarmState): void {
  const ledger = state.upkeep;
  if (ledger === undefined) return;
  const items = ledger.items;
  if (!Array.isArray(items) || items.length > MAX_UPKEEP_ITEMS) {
    throw new TypeError('upkeep items must be a bounded array');
  }
  const ids = new Set<string>();
  for (const item of items) {
    if (
      typeof item.id !== 'string' ||
      item.id.length === 0 ||
      ids.has(item.id) ||
      typeof item.kind !== 'string' ||
      !(UPKEEP_CATEGORIES as readonly string[]).includes(item.category) ||
      !Number.isFinite(item.hours) ||
      item.hours < 0 ||
      !Number.isSafeInteger(item.materialsCostCents) ||
      item.materialsCostCents < 0 ||
      !Number.isFinite(item.debtPoints) ||
      item.debtPoints < 0 ||
      typeof item.consequenceIfDeferred !== 'string' ||
      !Number.isSafeInteger(item.dueStartDay) ||
      item.dueStartDay < 1 ||
      item.dueStartDay > 365 ||
      !Number.isSafeInteger(item.dueEndDay) ||
      item.dueEndDay < item.dueStartDay ||
      item.dueEndDay > 365 ||
      (item.status !== 'due' &&
        item.status !== 'deferred' &&
        item.status !== 'done') ||
      (item.deferredFromDay !== undefined &&
        (!Number.isSafeInteger(item.deferredFromDay) ||
          item.deferredFromDay < 1 ||
          item.deferredFromDay > 365)) ||
      (item.deferredFromYearIndex !== undefined &&
        (!Number.isSafeInteger(item.deferredFromYearIndex) ||
          item.deferredFromYearIndex < 0))
    ) {
      throw new TypeError(`upkeep item ${String(item.id)} is invalid`);
    }
    ids.add(item.id);
  }
}

/** Validates bounded water-operations records. */
export function assertWaterOpsState(state: FarmState): void {
  const ops = state.extendedSystems?.waterOps;
  if (ops === undefined) return;
  if (
    ops.frostArms.length > MAX_FROST_ARM_RECORDS ||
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
        item.conditionPct > 100 ||
        (item.registrationCostCents !== undefined &&
          (!Number.isFinite(item.registrationCostCents) ||
            item.registrationCostCents < 0)) ||
        (item.feedstockSpeciesId !== undefined &&
          item.feedstockSpeciesId.length === 0),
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

/**
 * Composite identity for a staged advice request. The published request id is
 * subject-blind (`advice:source:topic:year:day`), so two same-day reads for two
 * crops legitimately share it; the hub must key uniqueness on year + subject +
 * instance instead, or the Night sweep crashes on a legal second read.
 */
function advicePendingCompositeKey(request: {
  readonly requestedAt: { readonly yearIndex: number };
  readonly subjectId?: string;
  readonly sourceId: string;
  readonly topic: string;
  readonly dueAt: { readonly yearIndex: number; readonly day: number };
  readonly id: string;
}): string {
  return compositeIdentityKey(
    request.requestedAt.yearIndex,
    request.subjectId,
    `${request.sourceId}:${request.topic}:${request.id}:${request.dueAt.yearIndex}-${request.dueAt.day}`,
  );
}

function adviceDateInvalid(date: {
  readonly yearIndex: number;
  readonly day: number;
}): boolean {
  return (
    !Number.isSafeInteger(date.yearIndex) ||
    date.yearIndex < 0 ||
    !Number.isSafeInteger(date.day) ||
    date.day < 1 ||
    date.day > 365
  );
}

function pendingAdviceRequestInvalid(request: PendingAdviceRequest): boolean {
  return (
    !isStagedAdviceTopic(request.topic) ||
    request.id.length === 0 ||
    request.signalRef.length === 0 ||
    adviceDateInvalid(request.requestedAt) ||
    adviceDateInvalid(request.dueAt) ||
    !Number.isFinite(request.noise) ||
    !Number.isFinite(request.fidelity) ||
    !Number.isSafeInteger(request.costCents) ||
    request.costCents < 0 ||
    !Number.isFinite(request.ownerHours) ||
    request.ownerHours < 0
  );
}

function priceSignalInvalid(signal: PriceSignal): boolean {
  return (
    !isStagedAdviceTopic(signal.topic) ||
    signal.signalRef.length === 0 ||
    !Number.isFinite(signal.observation.value) ||
    !Number.isFinite(signal.observation.errorBand) ||
    signal.observation.errorBand < 0 ||
    (signal.truthObservedAt !== undefined &&
      adviceDateInvalid(signal.truthObservedAt)) ||
    adviceDateInvalid(signal.observedAt) ||
    adviceDateInvalid(signal.dueAt) ||
    !Number.isSafeInteger(signal.expiresYearIndex) ||
    signal.expiresYearIndex < 0 ||
    signal.expiresYearIndex < signal.dueAt.yearIndex ||
    !Number.isSafeInteger(signal.expiresDay) ||
    signal.expiresDay < 1 ||
    signal.expiresDay > 365 ||
    !Number.isSafeInteger(signal.costCents) ||
    signal.costCents < 0 ||
    !Number.isFinite(signal.ownerHours) ||
    signal.ownerHours < 0
  );
}

/** Validates bounded analyst requests, delivered signals and dedupe keys. */
export function assertAdviceState(state: FarmState): void {
  const info = state.extendedSystems?.infoNetwork;
  if (info === undefined) return;
  const keys = info.adviceRequestKeys ?? [];
  const pending = info.pendingAdviceRequests ?? [];
  if (
    keys.length > MAX_ADVICE_DEDUPE_KEYS ||
    pending.length > MAX_PENDING_ADVICE
  ) {
    throw new TypeError('advice collections exceed their caps');
  }
  if (new Set(keys).size !== keys.length) {
    throw new TypeError('advice request keys repeat');
  }
  if (pending.some(pendingAdviceRequestInvalid)) {
    throw new TypeError('pending advice request is invalid');
  }
  const pendingIdentities = new Set<string>();
  for (const request of pending) {
    const key = advicePendingCompositeKey(request);
    if (pendingIdentities.has(key)) {
      throw new TypeError(
        'pending advice requests repeat a year/subject/instance identity',
      );
    }
    pendingIdentities.add(key);
  }
  // Weather requests use the same staged shape and the same subject-blind id
  // allocator; check them against their own state-scoped composite identities.
  const weatherPending = info.weatherSignalRequests;
  if (weatherPending !== undefined) {
    if (
      !Array.isArray(weatherPending) ||
      weatherPending.length > MAX_PENDING_ADVICE
    ) {
      throw new TypeError('weather advice requests exceed their cap');
    }
    const weatherIdentities = new Set<string>();
    for (const request of weatherPending) {
      if (pendingAdviceRequestInvalid(request)) {
        throw new TypeError('weather advice request is invalid');
      }
      const key = advicePendingCompositeKey(request);
      if (weatherIdentities.has(key)) {
        throw new TypeError(
          'weather advice requests repeat a year/subject/instance identity',
        );
      }
      weatherIdentities.add(key);
    }
  }
  const signal = info.lastPriceSignal;
  if (signal !== undefined && priceSignalInvalid(signal)) {
    throw new TypeError('delivered advice signal is invalid');
  }
  const delivered = info.deliveredSignals;
  if (delivered !== undefined) {
    for (const entry of Object.values(delivered)) {
      if (priceSignalInvalid(entry)) {
        throw new TypeError('delivered advice signal is invalid');
      }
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
  const attendance = info.attendance;
  if (attendance !== undefined) {
    if (!Array.isArray(attendance) || attendance.length > 64) {
      throw new TypeError('event attendance records exceed their cap');
    }
    for (const record of attendance) {
      if (
        typeof record.eventId !== 'string' ||
        record.eventId.length === 0 ||
        (record.flagId !== null &&
          (typeof record.flagId !== 'string' || record.flagId.length === 0)) ||
        !Number.isSafeInteger(record.yearIndex) ||
        record.yearIndex < 0 ||
        !Number.isSafeInteger(record.day) ||
        record.day < 1 ||
        record.day > 365 ||
        typeof record.phase !== 'string' ||
        record.phase.length === 0
      ) {
        throw new TypeError('event attendance record is invalid');
      }
    }
  }
}

/** Shape check for a bounded cash-flow projection snapshot (ACC-05). */
function isValidProjection(projection: {
  readonly beginningCashCents: number;
  readonly endingCashCents: number;
  readonly cashInCents: number;
  readonly cashOutCents: number;
  readonly netCents: number;
  readonly postingCount: number;
  readonly shortfallCents: number;
}): boolean {
  return (
    Number.isSafeInteger(projection.beginningCashCents) &&
    Number.isSafeInteger(projection.endingCashCents) &&
    Number.isSafeInteger(projection.cashInCents) &&
    projection.cashInCents >= 0 &&
    Number.isSafeInteger(projection.cashOutCents) &&
    projection.cashOutCents >= 0 &&
    Number.isSafeInteger(projection.netCents) &&
    Number.isSafeInteger(projection.postingCount) &&
    projection.postingCount >= 0 &&
    Number.isSafeInteger(projection.shortfallCents) &&
    projection.shortfallCents >= 0 &&
    projection.endingCashCents ===
      projection.beginningCashCents + projection.netCents
  );
}

/** Shape check for the non-authoritative accountant tax previews (ACC-10). */
function isValidTaxDeliverable(item: {
  readonly kind: string;
  readonly basisYearIndex: number;
  readonly basisDay: number;
  readonly documentKey: string;
  readonly quality: number;
}): boolean {
  if (!Number.isSafeInteger(item.basisYearIndex)) return false;
  if (!Number.isSafeInteger(item.basisDay)) return false;
  if (item.basisDay < 1 || item.basisDay > 365) return false;
  if (!Number.isFinite(item.quality) || item.quality < 0 || item.quality > 1) {
    return false;
  }
  if (item.kind === 'tax_election') {
    return item.documentKey.startsWith(
      ACCOUNTANT_ELECTION_RECOMMENDATION_PREFIX,
    );
  }
  if (item.kind === 'tax_return_filing') {
    return item.documentKey.startsWith(ACCOUNTANT_TAX_PREVIEW_PREFIX);
  }
  return false;
}

/** Shape check for the persisted second-opinion seam (NUT-L5). */
function isValidSecondOpinion(opinion: {
  readonly sourceId: string;
  readonly confidence: number;
  readonly cleared: boolean;
  readonly sourceIds?: readonly string[];
  readonly reconciled?: boolean;
  readonly eligibleYearIndex?: number | undefined;
  readonly eligibleDay?: number | undefined;
}): boolean {
  return (
    typeof opinion.sourceId === 'string' &&
    opinion.sourceId.length > 0 &&
    typeof opinion.confidence === 'number' &&
    Number.isFinite(opinion.confidence) &&
    opinion.confidence >= 0 &&
    opinion.confidence <= 1 &&
    typeof opinion.cleared === 'boolean' &&
    (opinion.sourceIds === undefined ||
      (Array.isArray(opinion.sourceIds) &&
        opinion.sourceIds.every(
          (sourceId) => typeof sourceId === 'string' && sourceId.length > 0,
        ))) &&
    (opinion.reconciled === undefined ||
      typeof opinion.reconciled === 'boolean') &&
    (opinion.eligibleYearIndex === undefined ||
      (Number.isSafeInteger(opinion.eligibleYearIndex) &&
        opinion.eligibleYearIndex >= 0)) &&
    (opinion.eligibleDay === undefined ||
      (Number.isSafeInteger(opinion.eligibleDay) &&
        opinion.eligibleDay >= 1 &&
        opinion.eligibleDay <= 365))
  );
}

/** Validates the bounded state-derived basis attached to a nutrition reply. */
function isValidNutritionAdvisoryBasis(basis: {
  readonly herdId: string;
  readonly rationComplete: boolean;
  readonly missingComponents: readonly string[];
  readonly mineralDeficient: boolean;
  readonly mineralInventoryKg: number;
  readonly copperSensitive: boolean;
}): boolean {
  return (
    typeof basis.herdId === 'string' &&
    basis.herdId.length > 0 &&
    typeof basis.rationComplete === 'boolean' &&
    Array.isArray(basis.missingComponents) &&
    basis.missingComponents.every(
      (component) => typeof component === 'string' && component.length > 0,
    ) &&
    typeof basis.mineralDeficient === 'boolean' &&
    typeof basis.mineralInventoryKg === 'number' &&
    Number.isFinite(basis.mineralInventoryKg) &&
    basis.mineralInventoryKg >= 0 &&
    typeof basis.copperSensitive === 'boolean'
  );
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
    const standingPriced =
      request.specialistId === 'vet' || request.specialistId === 'nutritionist';
    const catalogFeeOk =
      specialist !== undefined &&
      (standingPriced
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
          request.deliverable.quality > 1 ||
          (request.deliverable.projection !== undefined &&
            !isValidProjection(request.deliverable.projection)))) ||
      (request.taxDeliverables !== undefined &&
        (!Array.isArray(request.taxDeliverables) ||
          request.taxDeliverables.some(
            (item) => !isValidTaxDeliverable(item),
          ))) ||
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
          request.expiresDay > 365)) ||
      (request.expiresYearIndex !== undefined &&
        request.expiresDay !== undefined &&
        request.expiresYearIndex === request.arrivalYearIndex &&
        request.expiresDay < request.arrivalDay) ||
      (request.adviceApplied !== undefined &&
        typeof request.adviceApplied !== 'boolean') ||
      (request.conflictNoted !== undefined &&
        typeof request.conflictNoted !== 'boolean') ||
      (request.recommendedSuggestion !== undefined &&
        !(CONSULT_SUGGESTION_IDS as readonly string[]).includes(
          request.recommendedSuggestion,
        )) ||
      (request.fieldId !== undefined &&
        (typeof request.fieldId !== 'string' ||
          request.fieldId.length === 0)) ||
      (request.herdId !== undefined &&
        (typeof request.herdId !== 'string' || request.herdId.length === 0)) ||
      (request.advisoryBasis !== undefined &&
        !isValidNutritionAdvisoryBasis(request.advisoryBasis)) ||
      (request.secondOpinion !== undefined &&
        !isValidSecondOpinion(request.secondOpinion))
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
    forage.fields.length > MAX_FORAGE_FIELDS ||
    forage.lots.length > MAX_FORAGE_LOTS ||
    forage.tests.length > MAX_FORAGE_TESTS ||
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
        !Number.isFinite(item.moisturePct) ||
        item.moisturePct < 0 ||
        item.moisturePct > 100 ||
        !Number.isFinite(item.qualityPct) ||
        item.qualityPct < 0 ||
        item.qualityPct > 100 ||
        !Number.isSafeInteger(item.cutYearIndex) ||
        item.cutYearIndex < 0 ||
        item.cutYearIndex > state.clock.yearIndex ||
        !Number.isSafeInteger(item.cutDay) ||
        item.cutDay < 1 ||
        item.cutDay > 365 ||
        !Number.isFinite(item.rainHits) ||
        item.rainHits < 0 ||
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
        !Number.isSafeInteger(item.quantityKg) ||
        item.quantityKg < 0 ||
        (!item.depleted && item.quantityKg <= 0) ||
        (item.depleted && item.quantityKg > 1e-9) ||
        !Number.isFinite(item.valueCentsPerKg) ||
        item.valueCentsPerKg < 0 ||
        !Number.isFinite(item.moisturePct) ||
        item.moisturePct < 0 ||
        item.moisturePct > 100 ||
        !Number.isFinite(item.qualityPct) ||
        item.qualityPct < 0 ||
        item.qualityPct > 100 ||
        !Number.isSafeInteger(item.harvestedYearIndex) ||
        item.harvestedYearIndex < 0 ||
        item.harvestedYearIndex > state.clock.yearIndex ||
        !Number.isSafeInteger(item.harvestedDay) ||
        item.harvestedDay < 1 ||
        item.harvestedDay > 365,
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
    if (!lot.depleted && row === undefined) {
      throw new TypeError('forage lot must be backed by an inventory row');
    }
    // One seam: a live provenance lot and its ordinary inventory row are the
    // same quantity, so neither a ration draw nor a sale can leave one stale.
    if (!lot.depleted && row !== undefined && lot.quantityKg !== row.quantity) {
      throw new TypeError('forage lot quantity must match its inventory row');
    }
  }
  const loadByStorage = new Map<string, number>();
  for (const lot of forage.lots) {
    if (lot.depleted) continue;
    loadByStorage.set(
      lot.storageId,
      (loadByStorage.get(lot.storageId) ?? 0) + lot.quantityKg,
    );
  }
  for (const [storageId, loadKg] of loadByStorage) {
    const capacityKg =
      FORAGE_STORAGE_CAPACITY_KG[
        storageId as keyof typeof FORAGE_STORAGE_CAPACITY_KG
      ];
    if (capacityKg !== undefined && loadKg > capacityKg + 1e-6) {
      throw new TypeError('forage storage exceeds capacity');
    }
  }
  const testIds = new Set(forage.tests.map((item) => item.id));
  if (testIds.size !== forage.tests.length) {
    throw new TypeError('forage test ids must be unique');
  }
  if (
    forage.tests.some(
      (item) =>
        item.id.length === 0 ||
        item.lotId.length === 0 ||
        !lotIds.has(item.lotId) ||
        !Number.isSafeInteger(item.orderedYearIndex) ||
        item.orderedYearIndex < 0 ||
        item.orderedYearIndex > state.clock.yearIndex ||
        !Number.isSafeInteger(item.orderedDay) ||
        item.orderedDay < 1 ||
        item.orderedDay > 365 ||
        !Number.isSafeInteger(item.resultDay) ||
        item.resultDay < item.orderedDay ||
        (item.rfv !== undefined &&
          (!Number.isFinite(item.rfv) || item.rfv < 0 || item.rfv > 200)),
    )
  ) {
    throw new TypeError('forage test is invalid');
  }
  if (
    forage.budget !== undefined &&
    (!Number.isSafeInteger(forage.budget.targetHeadDays) ||
      forage.budget.targetHeadDays < 0 ||
      !Number.isSafeInteger(forage.budget.setYearIndex) ||
      forage.budget.setYearIndex < 0 ||
      forage.budget.setYearIndex > state.clock.yearIndex ||
      !Number.isSafeInteger(forage.budget.setDay) ||
      forage.budget.setDay < 1 ||
      forage.budget.setDay > 365)
  ) {
    throw new TypeError('forage budget is invalid');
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
    const sprayCompletionIds = new Set(
      (sprayRoster.completions ?? []).map((entry) => entry.id),
    );
    if (
      ids.size !== sprayRoster.duties.length ||
      (sprayRoster.completions !== undefined &&
        sprayCompletionIds.size !== sprayRoster.completions.length) ||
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
  for (const worker of state.labour?.workers ?? []) {
    if (
      worker.specialty !== undefined &&
      !isWorkerSpecialtyId(worker.specialty)
    ) {
      throw new TypeError('worker specialty is unknown');
    }
    if (
      worker.specialty !== undefined &&
      worker.specialty !==
        state.workerSeams?.find((seam) => seam.workerId === worker.id)
          ?.specialty &&
      state.workerSeams?.some((seam) => seam.workerId === worker.id) === true
    ) {
      throw new TypeError('worker specialty mirror disagrees with the seam');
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
    hygiene.storage.length > MAX_STORAGE_RECORDS ||
    hygiene.notices.length > MAX_POLLINATOR_NOTICES ||
    (hygiene.boomSpills?.length ?? 0) > MAX_BOOM_SPILL_RECORDS
  ) {
    throw new TypeError('sprayer hygiene collections exceed their caps');
  }
  const ids = new Set(hygiene.machines.map((machine) => machine.machineId));
  if (ids.size !== hygiene.machines.length) {
    throw new TypeError('sprayer machine ids must be unique');
  }
  const noticeIds = new Set(hygiene.notices.map((notice) => notice.id));
  if (noticeIds.size !== hygiene.notices.length) {
    throw new TypeError('pollinator notice ids must be unique');
  }
  if (
    hygiene.notices.some(
      (notice) =>
        notice.id.length === 0 ||
        notice.fieldId.length === 0 ||
        notice.apiaryId.length === 0 ||
        notice.day < 1 ||
        notice.day > 365,
    )
  ) {
    throw new TypeError('pollinator notice record is invalid');
  }
  const spillIds = new Set((hygiene.boomSpills ?? []).map((spill) => spill.id));
  if (spillIds.size !== (hygiene.boomSpills ?? []).length) {
    throw new TypeError('boom spill ids must be unique');
  }
  if (
    (hygiene.boomSpills ?? []).some(
      (spill) =>
        spill.id.length === 0 ||
        spill.machineId.length === 0 ||
        spill.fieldId.length === 0 ||
        spill.day < 1 ||
        spill.day > 365,
    )
  ) {
    throw new TypeError('boom spill record is invalid');
  }
  if (
    Object.values(hygiene.contaminationByMachine ?? {}).some((fields) =>
      Object.values(fields).some((value) => value < 0 || value > 0.2),
    )
  ) {
    throw new TypeError('per-machine contamination factor is out of bounds');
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
  const landEnterprises = state.extendedSystems?.landEnterprises;
  if (landEnterprises === undefined) return;
  const enrollments = landEnterprises.enrollments;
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
      !Number.isSafeInteger(entry.annualPaymentCents) ||
      (entry.clawedBackCents !== undefined &&
        (!Number.isSafeInteger(entry.clawedBackCents) ||
          entry.clawedBackCents < 0 ||
          entry.clawedBackCents > entry.annualPaymentCents))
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
  const cycles = landEnterprises.cycles;
  if (cycles === undefined) return;
  if (!Array.isArray(cycles)) {
    throw new TypeError('landEnterprises cycles must be an array');
  }
  const cycleKeys = new Set<string>();
  for (const cycle of cycles) {
    if (
      typeof cycle.enrollmentId !== 'string' ||
      cycle.enrollmentId.length === 0 ||
      typeof cycle.fieldId !== 'string' ||
      cycle.fieldId.length === 0 ||
      !isLandEnterpriseId(cycle.kind) ||
      !Number.isSafeInteger(cycle.yearIndex) ||
      cycle.yearIndex < 0 ||
      cycle.yearIndex > state.clock.yearIndex ||
      !Number.isSafeInteger(cycle.paidCents) ||
      cycle.paidCents < 0 ||
      !Number.isSafeInteger(cycle.clawedBackCents) ||
      cycle.clawedBackCents < 0 ||
      cycle.clawedBackCents > cycle.paidCents ||
      cycleKeys.has(`${cycle.fieldId}:${cycle.yearIndex}`)
    ) {
      throw new TypeError(
        `land enterprise cycle ${cycle.enrollmentId} is invalid`,
      );
    }
    cycleKeys.add(`${cycle.fieldId}:${cycle.yearIndex}`);
  }
}

const COVENANT_MARKER_PREFIXES: readonly string[] = [
  COVENANT_BREACH_PREFIX,
  COVENANT_WAIVER_PREFIX,
  COVENANT_DEFAULT_PREFIX,
  LENDER_CURE_BY_PREFIX,
  `${COVENANT_NEW_DEBT_MARKER}:`,
  `${COVENANT_COLLATERAL_SALE_MARKER}:`,
];

/** Validates the persisted program application keys and fund balances: a malformed or duplicated application key, or a negative/NaN fund value, silently changes CRP, disaster-pool and credit behaviour, so it must fail at the state boundary. Fund values are cents, sequences and share percentages, checked finite and non-negative rather than forced to integers. */
export function assertProgramsState(state: FarmState): void {
  for (const [label, map] of [
    ['baseAcres', state.programs.baseAcres],
    ['aph', state.programs.aph],
  ] as const) {
    for (const [crop, value] of Object.entries(map)) {
      if (
        crop.length === 0 ||
        typeof value !== 'number' ||
        !Number.isFinite(value) ||
        value < 0
      ) {
        throw new TypeError(`program ${label} ${crop} is invalid`);
      }
    }
  }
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
    if (application.startsWith('program_docs_closed:')) {
      const parts = application.slice('program_docs_closed:'.length).split(':');
      const year = Number(parts[0]);
      const programId = parts.slice(1).join(':');
      if (
        !Number.isSafeInteger(year) ||
        year < 0 ||
        year > state.clock.yearIndex ||
        programId.length === 0
      ) {
        throw new TypeError(
          `programme document closure marker ${application} is invalid`,
        );
      }
    }
    if (application.startsWith('fsa_paid:')) {
      const parts = application.split(':');
      const year = Number(parts[1]);
      const crop = parts[2] ?? '';
      if (
        parts.length !== 3 ||
        !Number.isSafeInteger(year) ||
        year < 0 ||
        crop.length === 0
      ) {
        throw new TypeError(`fsa payment marker ${application} is invalid`);
      }
      const onceKey = `fsa-arc-plc-payment:${year}:${crop}`;
      if (
        !state.ledger.postings.some((posting) => posting.onceKey === onceKey)
      ) {
        throw new TypeError(
          `fsa payment marker ${application} has no matching ledger posting`,
        );
      }
    }
    for (const prefix of COVENANT_MARKER_PREFIXES) {
      if (!application.startsWith(prefix)) continue;
      const parts = application.slice(prefix.length).split(':');
      const year = Number(parts[0]);
      const cureDay =
        prefix === LENDER_CURE_BY_PREFIX ? Number(parts[1]) : undefined;
      if (
        parts[0]?.length === 0 ||
        parts.length > 2 ||
        !Number.isSafeInteger(year) ||
        year < 0 ||
        year > state.clock.yearIndex ||
        parts.slice(1).some((part) => part.length === 0) ||
        (cureDay !== undefined &&
          (!Number.isSafeInteger(cureDay) || cureDay < 1 || cureDay > 365))
      ) {
        throw new TypeError(`covenant marker ${application} is invalid`);
      }
    }
    // Collateral markers: a receipt must name a stored-grain lot (a marker for
    // a lot already sold or consumed is a historical record and stays valid),
    // and a lien release must be backed by both a pledge and a payoff artifact.
    if (application.startsWith('warehouse_receipt:')) {
      const lotId = application.slice('warehouse_receipt:'.length);
      if (lotId.length === 0) {
        throw new TypeError(`warehouse receipt ${application} is invalid`);
      }
      const lot = state.inventory.find((candidate) => candidate.id === lotId);
      if (lot !== undefined && lot.quantity > 0 && !isStoredGrainLot(lot)) {
        throw new TypeError(
          `warehouse receipt ${application} does not name a stored-grain lot`,
        );
      }
    }
    if (application.startsWith('collateral_pledge:')) {
      const collateralId = application.slice('collateral_pledge:'.length);
      if (collateralId.length === 0) {
        throw new TypeError(`collateral pledge ${application} is invalid`);
      }
    }
    if (application.startsWith('lien_release:')) {
      const collateralId = application.slice('lien_release:'.length);
      if (
        collateralId.length === 0 ||
        !programs.applications.includes(`collateral_pledge:${collateralId}`) ||
        !programs.applications.includes(`lender_payoff:${collateralId}`)
      ) {
        throw new TypeError(
          `lien release ${application} has no pledge and payoff`,
        );
      }
    }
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
    if (
      key.startsWith('hire_contractor_crew:') ||
      key.startsWith('custom_job_crew:')
    ) {
      const match =
        /^(?:hire_contractor_crew|custom_job_crew):(\d+):(\d+):(.+)$/.exec(key);
      if (
        match === null ||
        !Number.isSafeInteger(value) ||
        value <= 0 ||
        match[3] === undefined ||
        match[3].length === 0
      ) {
        throw new TypeError(`contractor crew marker ${key} is invalid`);
      }
    }
  }
  const acreageReportKeys = new Set<string>();
  for (const application of programs.applications) {
    const report = parseAcreageReportKey(application);
    if (report === null) continue;
    const cropYear = `${report.yearIndex}:${report.crop}`;
    if (acreageReportKeys.has(cropYear)) {
      throw new TypeError(`duplicate acreage report for crop-year ${cropYear}`);
    }
    acreageReportKeys.add(cropYear);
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
  // it carries no audit gate to disagree with. A credit settled in an earlier
  // crop year is also authoritative: the chain/verification evidence is year
  // scoped, so its gate legitimately closes at the year boundary without a new
  // verification write.
  const settledInPriorYear =
    verification.creditSettlementYearIndex !== undefined &&
    verification.creditSettlementYearIndex !== state.clock.yearIndex;
  if (
    Array.isArray(verification.outcomes) &&
    verification.traceabilityCreditCents !== undefined &&
    !settledInPriorYear &&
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
      // A subsoiler pass (deep_till) is a distinct subsoil operation and is
      // permitted on no-till; only surface tillage is refused by the system.
      if (order.effectData?.kind === 'deep_till') continue;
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
    if (lot.quantity === 0 && lot.valueCents !== 0) {
      throw new TypeError(
        `beneficial lot ${lot.id} carries value with no units left`,
      );
    }
  }
  for (const field of state.fields) {
    const history = field.fieldHistory ?? [];
    if (history.length > MAX_FIELD_HISTORY_SEASONS) {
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
          (!Number.isFinite(entry.yieldPerAcre) || entry.yieldPerAcre < 0)) ||
        (entry.nitrogenCreditLbAc !== undefined &&
          (!Number.isFinite(entry.nitrogenCreditLbAc) ||
            entry.nitrogenCreditLbAc < 0))
      ) {
        throw new TypeError(`field history on ${field.id} is invalid`);
      }
      previousFieldYear = entry.yearIndex;
      years.add(entry.yearIndex);
    }
    // A posted soil-service credit year must be a bounded past/current year and
    // must have a matching ledger memo: the watermark cannot outrun the ledger.
    const postedYearIndex = field.serviceCreditPostedYearIndex;
    if (postedYearIndex !== undefined) {
      if (
        !Number.isSafeInteger(postedYearIndex) ||
        postedYearIndex < 0 ||
        postedYearIndex > state.clock.yearIndex
      ) {
        throw new TypeError(
          `field ${field.id} serviceCreditPostedYearIndex is invalid`,
        );
      }
      const memo = `${SOIL_SERVICE_CREDIT_MEMO}: ${field.id} year ${postedYearIndex}`;
      if (!state.ledger.postings.some((posting) => posting.memo === memo)) {
        throw new TypeError(
          `field ${field.id} serviceCreditPostedYearIndex has no matching ledger memo`,
        );
      }
    }
    for (const [zoneId, series] of Object.entries(field.zoneHistories ?? {})) {
      if (series.length > MAX_FIELD_HISTORY_SEASONS) {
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
            (!Number.isFinite(entry.yieldPerAcre) || entry.yieldPerAcre < 0)) ||
          (entry.nitrogenCreditLbAc !== undefined &&
            (!Number.isFinite(entry.nitrogenCreditLbAc) ||
              entry.nitrogenCreditLbAc < 0))
        ) {
          throw new TypeError(
            `zone history on ${field.id}:${zoneId} is invalid`,
          );
        }
        previousYear = entry.yearIndex;
        cropYears.add(cropYear);
      }
    }
    // Live zoned harvests mirror per-zone series into `fieldHistory` through
    // the shared merge. A field store that contradicts a year carried by the
    // zone series is a partial-write seam, even though each store is valid on
    // its own.
    const hasZoneHistory = Object.values(field.zoneHistories ?? {}).some(
      (series) => series.length > 0,
    );
    if (hasZoneHistory) {
      const merged = mergeFieldZoneHistoriesToField(field.zoneHistories);
      const fieldByYear = new Map(
        history.map((entry) => [entry.yearIndex, entry]),
      );
      for (const mergedEntry of merged) {
        const mirror = fieldByYear.get(mergedEntry.yearIndex);
        if (
          mirror === undefined ||
          mirror.cropId !== mergedEntry.cropId ||
          mirror.yieldPerAcre !== mergedEntry.yieldPerAcre ||
          mirror.nitrogenCreditLbAc !== mergedEntry.nitrogenCreditLbAc
        ) {
          throw new TypeError(
            `field history on ${field.id} disagrees with its zone-history merge`,
          );
        }
      }
    }
  }
  // No saleable cover-crop lot may exist in inventory: cover_mix is
  // unsellable-by-design, so a minted lot would be a state-corruption seam.
  for (const lot of state.inventory) {
    if (
      lot.productId === 'cover_mix' ||
      lot.storageQuality?.handlingClass === 'cover_crop'
    ) {
      throw new TypeError(
        `inventory lot ${lot.id} is an unsellable cover-crop lot`,
      );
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

/**
 * Caps mirrored from the owning modules instead of imported: state invariants
 * sit at the bottom of the dependency graph, and `crop-haul.ts` already imports
 * this hub, so importing it back would close an import cycle. Keep these in
 * sync with `engine/livestock-husbandry.ts`, `engine/crop-haul.ts` and
 * `engine/nutrient-timing.ts`.
 */
// Cap literals below are imported from the owning writers so the invariant and
// the writer cannot drift apart: MAX_DISPOSAL_SETTLEMENT_KEYS, MAX_TRAILER_BED_
// RECORDS and MAX_MIXING_PAD_SPILL_RECORDS are the single published bounds.

/** Extended-systems view including the legacy undeclared processor usage map. */
type ExtendedSubSystems = NonNullable<FarmState['extendedSystems']> & {
  readonly processorDeliveryUsage?: Readonly<Record<string, number>>;
};

const SUB_SEAM_PHASES: ReadonlySet<string> = new Set(PHASES);

function requireSubSeamCount(value: unknown, label: string): void {
  if (typeof value !== 'number' || !Number.isSafeInteger(value) || value < 0) {
    throw new TypeError(`${label} must be a non-negative safe integer`);
  }
}

function requireOptionalSubSeamCount(value: unknown, label: string): void {
  if (value === undefined) return;
  requireSubSeamCount(value, label);
}

function requireSubSeamFiniteIn(
  value: unknown,
  min: number,
  max: number,
  label: string,
): void {
  if (
    typeof value !== 'number' ||
    !Number.isFinite(value) ||
    value < min ||
    value > max
  ) {
    throw new TypeError(`${label} must be finite in ${min}..${max}`);
  }
}

function requireOptionalSubSeamFiniteIn(
  value: unknown,
  min: number,
  max: number,
  label: string,
): void {
  if (value === undefined) return;
  requireSubSeamFiniteIn(value, min, max, label);
}

function requireSubSeamBoolean(value: unknown, label: string): void {
  if (typeof value !== 'boolean') {
    throw new TypeError(`${label} must be boolean`);
  }
}

function requireOptionalSubSeamBoolean(value: unknown, label: string): void {
  if (value === undefined) return;
  requireSubSeamBoolean(value, label);
}

function requireSubSeamString(value: unknown, label: string): void {
  if (typeof value !== 'string' || value.trim().length === 0) {
    throw new TypeError(`${label} must be a non-empty string`);
  }
}

function requireOptionalSubSeamString(value: unknown, label: string): void {
  if (value === undefined) return;
  requireSubSeamString(value, label);
}

function requireSubSeamList<T>(
  value: readonly T[],
  label: string,
  max?: number,
): readonly T[] {
  if (!Array.isArray(value)) {
    throw new TypeError(`${label} must be an array`);
  }
  if (max !== undefined && value.length > max) {
    throw new TypeError(`${label} exceeds ${max} entries`);
  }
  return value;
}

function requireUniqueSubSeamIds(
  values: readonly string[],
  label: string,
): void {
  const seen = new Set<string>();
  for (const value of values) {
    requireSubSeamString(value, `${label} id`);
    if (seen.has(value)) {
      throw new TypeError(`${label} contains duplicate id ${value}`);
    }
    seen.add(value);
  }
}

function requireSubSeamRecord(
  value: unknown,
  label: string,
): Readonly<Record<string, unknown>> {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    throw new TypeError(`${label} must be an object`);
  }
  return value as Readonly<Record<string, unknown>>;
}

function subSeamDayOrdinal(yearIndex: number, day: number): number {
  return yearIndex * 365 + day;
}

function isSubSeamYearDay(yearIndex: unknown, day: unknown): boolean {
  return (
    typeof yearIndex === 'number' &&
    Number.isSafeInteger(yearIndex) &&
    yearIndex >= 0 &&
    typeof day === 'number' &&
    Number.isSafeInteger(day) &&
    day >= 1 &&
    day <= 365
  );
}

/**
 * Validates a year/day pair as a real crop-year date. Clock ordering is not
 * checked: phase systems run against a `completedClock` that can be ahead of
 * the persisted `state.clock`, so the hub only pins calendar validity and
 * cross-record ordering, never a date against the clock.
 */
function requireSubSeamDate(
  yearIndex: unknown,
  day: unknown,
  label: string,
): void {
  if (!isSubSeamYearDay(yearIndex, day)) {
    throw new TypeError(`${label} date is invalid`);
  }
}

function requireOptionalSubSeamDate(
  yearIndex: unknown,
  day: unknown,
  label: string,
): void {
  if (yearIndex === undefined && day === undefined) return;
  requireSubSeamDate(yearIndex, day, label);
}

/**
 * Validates the closed quality seam into scoring: `qDay` and every per-zone mean
 * are 0..1, the close date is a real crop-year date, the checksum is non-empty
 * and the optional burn receipt is internally consistent. Zone-id membership is
 * not cross-checked against field zones because the last close may predate a
 * zone re-plan; the date and checksum still pin it to a real Night close.
 */
export function assertGridQualityState(state: FarmState): void {
  const gridQuality = state.gridQuality;
  if (gridQuality === undefined) return;
  const fields = requireSubSeamRecord(gridQuality.fields, 'gridQuality.fields');
  for (const [fieldId, rawField] of Object.entries(fields)) {
    requireSubSeamString(fieldId, 'gridQuality field id');
    const field = requireSubSeamRecord(rawField, `gridQuality ${fieldId}`);
    requireSubSeamFiniteIn(field['qDay'], 0, 1, `gridQuality ${fieldId} qDay`);
    const byZone = requireSubSeamRecord(
      field['qDayByZone'],
      `gridQuality ${fieldId} qDayByZone`,
    );
    for (const [zoneId, value] of Object.entries(byZone)) {
      requireSubSeamString(zoneId, `gridQuality ${fieldId} zone id`);
      requireSubSeamFiniteIn(
        value,
        0,
        1,
        `gridQuality ${fieldId}:${zoneId} qDay`,
      );
    }
    requireSubSeamDate(
      field['yearIndex'],
      field['day'],
      `gridQuality ${fieldId}`,
    );
    const checksum = field['checksum'];
    if (
      typeof checksum !== 'string' ||
      checksum.length === 0 ||
      checksum.length > 256
    ) {
      throw new TypeError(
        `gridQuality ${fieldId} checksum must be a non-empty bounded string`,
      );
    }
    if (field['burn'] !== undefined) {
      assertGridBurnReceipt(fieldId, field['burn']);
    }
  }
}

/** Bounded Night-close burn summary: counts nest and sum to the field row. */
function assertGridBurnReceipt(fieldId: string, value: unknown): void {
  const label = `gridQuality ${fieldId} burn`;
  const burn = requireSubSeamRecord(value, label);
  const cells = burn['cells'];
  const burnedCells = burn['burnedCells'];
  const floorCells = burn['floorCells'];
  requireSubSeamCount(cells, `${label} cells`);
  requireSubSeamCount(burnedCells, `${label} burnedCells`);
  requireSubSeamCount(floorCells, `${label} floorCells`);
  if (
    (burnedCells as number) > (cells as number) ||
    (floorCells as number) > (burnedCells as number)
  ) {
    throw new TypeError(`${label} cell counts are inconsistent`);
  }
  requireSubSeamFiniteIn(burn['worstFactor'], 0, 1, `${label} worstFactor`);
  const byZone = requireSubSeamRecord(burn['byZone'], `${label} byZone`);
  let zoneCells = 0;
  let zoneBurned = 0;
  let zoneFloor = 0;
  for (const [zoneId, rawZone] of Object.entries(byZone)) {
    requireSubSeamString(zoneId, `${label} zone id`);
    const zone = requireSubSeamRecord(rawZone, `${label} zone ${zoneId}`);
    requireSubSeamCount(zone['cells'], `${label} ${zoneId} cells`);
    requireSubSeamCount(zone['burnedCells'], `${label} ${zoneId} burnedCells`);
    requireSubSeamCount(zone['floorCells'], `${label} ${zoneId} floorCells`);
    if (
      (zone['burnedCells'] as number) > (zone['cells'] as number) ||
      (zone['floorCells'] as number) > (zone['burnedCells'] as number)
    ) {
      throw new TypeError(`${label} zone ${zoneId} counts are inconsistent`);
    }
    requireSubSeamFiniteIn(
      zone['worstFactor'],
      0,
      1,
      `${label} ${zoneId} worstFactor`,
    );
    zoneCells += zone['cells'] as number;
    zoneBurned += zone['burnedCells'] as number;
    zoneFloor += zone['floorCells'] as number;
  }
  if (
    zoneCells !== (cells as number) ||
    zoneBurned !== (burnedCells as number) ||
    zoneFloor !== (floorCells as number)
  ) {
    throw new TypeError(`${label} zone rows do not sum to the field row`);
  }
}

/**
 * Validates the optional extended-systems sub-seams that have no dedicated
 * domain validator: bounded counts and booleans, closed enums, unique ids,
 * valid date pairs and published 0..1 / 0..100 bands. Append-only id lists and
 * per-day maps are checked entry-by-entry rather than capped, because their
 * writers keep history instead of trimming it; only the seams with a published
 * retention cap (disposal keys, mixing-pad spills, trailer beds) are length
 * checked. Absent seams return immediately, keeping default openings valid.
 */
export function assertExtendedSubSeams(state: FarmState): void {
  const rawSystems = state.extendedSystems;
  if (rawSystems === undefined) return;
  if (
    typeof rawSystems !== 'object' ||
    rawSystems === null ||
    Array.isArray(rawSystems)
  ) {
    throw new TypeError('extendedSystems must be an object');
  }
  const systems = rawSystems as ExtendedSubSystems;
  assertExtendedScalarSeams(systems);
  assertAncillaryAndLabourSeams(systems);
  assertAutomationAndAnimalSeams(systems);
  assertNutrientAndProcessorSeams(systems);
  assertMarketAndFlowerSeams(systems);
  assertTrailerBedSeam(systems);
}

/** Counts, flags and simple bounded scalars on the extended-systems seam. */
function assertExtendedScalarSeams(systems: ExtendedSubSystems): void {
  if (systems.calibration !== undefined) {
    requireSubSeamCount(systems.calibration.machines, 'calibration.machines');
  }
  if (systems.dryingBin !== undefined) {
    requireSubSeamCount(systems.dryingBin.bins, 'dryingBin.bins');
  }
  if (systems.elevatorGrading !== undefined) {
    requireSubSeamCount(
      systems.elevatorGrading.tickets,
      'elevatorGrading.tickets',
    );
  }
  if (systems.equipmentAcquisition !== undefined) {
    requireSubSeamCount(
      systems.equipmentAcquisition.machines,
      'equipmentAcquisition.machines',
    );
  }
  if (systems.fsa !== undefined) {
    requireSubSeamCount(systems.fsa.payments, 'fsa.payments');
  }
  if (systems.nonCropInsurance !== undefined) {
    requireSubSeamCount(
      systems.nonCropInsurance.policies,
      'nonCropInsurance.policies',
    );
  }
  if (systems.specialtyContracts !== undefined) {
    requireSubSeamCount(
      systems.specialtyContracts.contracts,
      'specialtyContracts.contracts',
    );
  }
  if (systems.storageLogistics !== undefined) {
    requireSubSeamCount(systems.storageLogistics.bins, 'storageLogistics.bins');
  }
  if (systems.tax !== undefined) {
    requireSubSeamCount(systems.tax.estimatedPayments, 'tax.estimatedPayments');
  }
  if (systems.autoResume !== undefined) {
    requireSubSeamBoolean(systems.autoResume.enabled, 'autoResume.enabled');
  }
  if (systems.transactionFriction !== undefined) {
    requireSubSeamBoolean(
      systems.transactionFriction.enabled,
      'transactionFriction.enabled',
    );
  }
  if (systems.enableDisposalCompounding !== undefined) {
    requireSubSeamBoolean(
      systems.enableDisposalCompounding,
      'enableDisposalCompounding',
    );
  }
  if (systems.inputMarket !== undefined) {
    requireSubSeamFiniteIn(
      systems.inputMarket.stock,
      0,
      Number.MAX_SAFE_INTEGER,
      'inputMarket.stock',
    );
    requireSubSeamFiniteIn(
      systems.inputMarket.reputation,
      0,
      REPUTATION_MAX_SCORE,
      'inputMarket.reputation',
    );
    if (systems.inputMarket.stockByCategory !== undefined) {
      for (const [category, stock] of Object.entries(
        systems.inputMarket.stockByCategory,
      )) {
        requireSubSeamFiniteIn(
          stock,
          0,
          Number.MAX_SAFE_INTEGER,
          `inputMarket.stockByCategory.${category}`,
        );
      }
    }
  }
  if (systems.inputMarketSeedConsumption !== undefined) {
    requireUniqueSubSeamIds(
      requireSubSeamList(
        systems.inputMarketSeedConsumption.workOrderIds,
        'inputMarketSeedConsumption.workOrderIds',
      ),
      'inputMarketSeedConsumption.workOrderIds',
    );
  }
  if (systems.pollutionRider !== undefined) {
    requireSubSeamBoolean(
      systems.pollutionRider.active,
      'pollutionRider.active',
    );
    requireSubSeamCount(
      systems.pollutionRider.capCents,
      'pollutionRider.capCents',
    );
  }
  const ceiling = systems.supportedDeductionCeiling;
  if (ceiling !== undefined) {
    requireSubSeamCount(ceiling.cents, 'supportedDeductionCeiling.cents');
    if (!Number.isSafeInteger(ceiling.yearIndex) || ceiling.yearIndex < 0) {
      throw new TypeError(
        'supportedDeductionCeiling.yearIndex must be a crop year',
      );
    }
  }
}

/** Ancillary income, worker management, owner wellbeing and resume telemetry. */
function assertAncillaryAndLabourSeams(systems: ExtendedSubSystems): void {
  const ancillary = systems.ancillary;
  if (ancillary !== undefined) {
    requireSubSeamCount(ancillary.incomeCents, 'ancillary.incomeCents');
    if (ancillary.incomeCents > SEASON_ANCILLARY_CAP_CENTS) {
      throw new TypeError('ancillary.incomeCents exceeds the season ceiling');
    }
    if (
      ancillary.capYearIndex !== undefined ||
      ancillary.capDay !== undefined ||
      ancillary.capPhase !== undefined
    ) {
      requireSubSeamDate(
        ancillary.capYearIndex,
        ancillary.capDay,
        'ancillary cap',
      );
      if (
        ancillary.capPhase === undefined ||
        !SUB_SEAM_PHASES.has(ancillary.capPhase)
      ) {
        throw new TypeError('ancillary.capPhase must be a known phase');
      }
    }
    if (ancillary.recordedThisPhaseCents !== undefined) {
      requireSubSeamCount(
        ancillary.recordedThisPhaseCents,
        'ancillary.recordedThisPhaseCents',
      );
      const phase = ancillary.capPhase;
      if (phase !== 'morning' && phase !== 'afternoon' && phase !== 'evening') {
        throw new TypeError(
          'ancillary.recordedThisPhaseCents requires a phase cap',
        );
      }
      if (ancillary.recordedThisPhaseCents > phaseAncillaryCapCents(phase)) {
        throw new TypeError(
          'ancillary.recordedThisPhaseCents exceeds the phase cap',
        );
      }
    }
  }
  const management = systems.labourManagement;
  if (management !== undefined) {
    requireSubSeamCount(management.workers, 'labourManagement.workers');
    requireOptionalSubSeamFiniteIn(
      management.satisfaction,
      0,
      1,
      'labourManagement.satisfaction',
    );
    for (const [key, value] of [
      ['retentionOfferCents', management.retentionOfferCents],
      ['quits', management.quits],
      ['injuries', management.injuries],
      ['payrollOverdueDays', management.payrollOverdueDays],
      ['payrollPenaltyCents', management.payrollPenaltyCents],
      ['compPremiumCents', management.compPremiumCents],
      ['compClaimsCents', management.compClaimsCents],
    ] as const) {
      requireOptionalSubSeamCount(value, `labourManagement.${key}`);
    }
    if (
      management.lastUpdateYearIndex !== undefined ||
      management.lastUpdateDay !== undefined
    ) {
      requireSubSeamDate(
        management.lastUpdateYearIndex,
        management.lastUpdateDay,
        'labourManagement last update',
      );
    }
  }
  const wellbeing = systems.wellbeing;
  if (wellbeing !== undefined) {
    requireSubSeamFiniteIn(wellbeing.fatigue, 0, 100, 'wellbeing.fatigue');
    requireSubSeamFiniteIn(wellbeing.sleepDebt, 0, 100, 'wellbeing.sleepDebt');
    requireSubSeamFiniteIn(wellbeing.stress, 0, 100, 'wellbeing.stress');
    requireSubSeamCount(
      wellbeing.consecutiveWorkDays,
      'wellbeing.consecutiveWorkDays',
    );
    requireOptionalSubSeamFiniteIn(
      wellbeing.distress,
      0,
      100,
      'wellbeing.distress',
    );
    requireOptionalSubSeamFiniteIn(
      wellbeing.workedHoursToday,
      0,
      24,
      'wellbeing.workedHoursToday',
    );
    requireOptionalSubSeamFiniteIn(
      wellbeing.deferredOwnerHours,
      0,
      240,
      'wellbeing.deferredOwnerHours',
    );
  }
  const telemetry = systems.resumeTelemetry;
  if (telemetry !== undefined) {
    requireSubSeamCount(telemetry.resumeCount, 'resumeTelemetry.resumeCount');
    requireSubSeamFiniteIn(
      telemetry.idleWhilePausedHours,
      0,
      Number.MAX_SAFE_INTEGER,
      'resumeTelemetry.idleWhilePausedHours',
    );
    requireSubSeamCount(
      telemetry.priorityOverrides,
      'resumeTelemetry.priorityOverrides',
    );
    requireOptionalSubSeamCount(
      telemetry.plannedResumes,
      'resumeTelemetry.plannedResumes',
    );
    requireOptionalSubSeamCount(
      telemetry.cancelCount,
      'resumeTelemetry.cancelCount',
    );
    requireOptionalSubSeamCount(
      telemetry.stalePausedCancels,
      'resumeTelemetry.stalePausedCancels',
    );
    requireOptionalSubSeamCount(
      telemetry.starvationPromoted,
      'resumeTelemetry.starvationPromoted',
    );
    if (telemetry.starvationPromotedByEnterprise !== undefined) {
      for (const [enterpriseId, count] of Object.entries(
        telemetry.starvationPromotedByEnterprise,
      )) {
        requireSubSeamCount(
          count,
          `resumeTelemetry.starvationPromotedByEnterprise.${enterpriseId}`,
        );
      }
    }
  }
}

/** Night automation log, disposal keys, manure variances and custom jobs. */
function assertAutomationAndAnimalSeams(systems: ExtendedSubSystems): void {
  const night = systems.lastAutomationNight;
  if (night !== undefined) {
    requireSubSeamDate(night.yearIndex, night.day, 'lastAutomationNight');
    const executions = requireSubSeamList(
      night.executions,
      'lastAutomationNight.executions',
    );
    for (const execution of executions) {
      requireSubSeamString(
        execution.ruleId,
        'lastAutomationNight execution ruleId',
      );
      requireSubSeamString(
        execution.kind,
        'lastAutomationNight execution kind',
      );
      requireSubSeamBoolean(
        execution.applied,
        'lastAutomationNight execution applied',
      );
      if (typeof execution.reason !== 'string') {
        throw new TypeError(
          'lastAutomationNight execution reason must be a string',
        );
      }
      if (
        execution.enablingTool !== undefined &&
        execution.enablingTool !== 'activate_work_order'
      ) {
        throw new TypeError(
          'lastAutomationNight execution enablingTool is unknown',
        );
      }
      requireOptionalSubSeamString(
        execution.assetId,
        'lastAutomationNight assetId',
      );
      requireOptionalSubSeamString(
        execution.activationTargetId,
        'lastAutomationNight activationTargetId',
      );
      requireOptionalSubSeamString(
        execution.fieldId,
        'lastAutomationNight fieldId',
      );
    }
    if (night.wears !== undefined) {
      const wears = requireSubSeamList(
        night.wears,
        'lastAutomationNight.wears',
      );
      for (const wear of wears) {
        requireSubSeamString(wear.assetId, 'lastAutomationNight wear assetId');
        requireSubSeamString(wear.kind, 'lastAutomationNight wear kind');
        requireSubSeamFiniteIn(
          wear.conditionBeforePct,
          0,
          100,
          'lastAutomationNight wear conditionBeforePct',
        );
        requireSubSeamFiniteIn(
          wear.conditionAfterPct,
          0,
          100,
          'lastAutomationNight wear conditionAfterPct',
        );
        requireSubSeamFiniteIn(
          wear.wearPct,
          0,
          100,
          'lastAutomationNight wear wearPct',
        );
      }
    }
  }
  const fines = systems.livestockEvasionFines;
  if (fines !== undefined) {
    const record = requireSubSeamRecord(fines, 'livestockEvasionFines');
    for (const [key, value] of Object.entries(record)) {
      requireSubSeamString(key, 'livestockEvasionFines key');
      if (value !== true) {
        throw new TypeError(
          `livestockEvasionFines ${key} must be the literal true`,
        );
      }
    }
  }
  const disposalIds = systems.disposalCompoundedMovementIds;
  if (disposalIds !== undefined) {
    const ids = requireSubSeamList(
      disposalIds,
      'disposalCompoundedMovementIds',
      MAX_DISPOSAL_SETTLEMENT_KEYS,
    );
    requireUniqueSubSeamIds(ids, 'disposalCompoundedMovementIds');
    for (const id of ids) {
      // Movement keys are `DISP-<herd>-<movement>` (a night-scoped suffix
      // may follow); the retained high-water key is `HW-<herd>-<ordinal>`.
      if (!id.startsWith('DISP-') && !/^HW-.+-\d+$/.test(id)) {
        throw new TypeError(
          `disposalCompoundedMovementIds ${id} is not a disposal key`,
        );
      }
    }
  }
  const variances = systems.manureVariances;
  if (variances !== undefined) {
    const list = requireSubSeamList(variances, 'manureVariances');
    const ids = new Set<string>();
    for (const variance of list) {
      if (variance.kind !== 'emergency_dnr_variance') {
        throw new TypeError('manure variance kind is unknown');
      }
      requireSubSeamDate(
        variance.issuedYearIndex,
        variance.issuedDay,
        'manure variance',
      );
      requireSubSeamString(variance.id, 'manure variance id');
      if (ids.has(variance.id)) {
        throw new TypeError(
          `manureVariances contains duplicate id ${variance.id}`,
        );
      }
      ids.add(variance.id);
    }
  }
  const customJobs = systems.customJobMarket;
  if (customJobs !== undefined) {
    const accepted = requireSubSeamList(
      customJobs.acceptedOfferIds,
      'customJobMarket.acceptedOfferIds',
    );
    requireUniqueSubSeamIds(accepted, 'customJobMarket.acceptedOfferIds');
    const settled = requireSubSeamList(
      customJobs.settled,
      'customJobMarket.settled',
    );
    const settledIds = new Set<string>();
    for (const job of settled) {
      requireSubSeamString(job.offerId, 'customJobMarket settled offerId');
      if (settledIds.has(job.offerId)) {
        throw new TypeError(
          `customJobMarket settled ${job.offerId} more than once`,
        );
      }
      settledIds.add(job.offerId);
      if (!accepted.includes(job.offerId)) {
        throw new TypeError(
          `customJobMarket settled ${job.offerId} was never accepted`,
        );
      }
      requireSubSeamString(job.clientId, 'customJobMarket settled clientId');
      if (!Number.isSafeInteger(job.revenueCents)) {
        throw new TypeError(
          'customJobMarket settled revenueCents must be a safe integer',
        );
      }
      if (
        job.liabilityCents !== undefined &&
        (!Number.isSafeInteger(job.liabilityCents) || job.liabilityCents < 0)
      ) {
        throw new TypeError(
          'customJobMarket settled liabilityCents is out of range',
        );
      }
      if (
        job.netCents !== undefined &&
        (!Number.isSafeInteger(job.netCents) ||
          job.netCents !== job.revenueCents - (job.liabilityCents ?? 0))
      ) {
        throw new TypeError(
          'customJobMarket settled netCents does not reconcile to revenue minus liability',
        );
      }
      if (
        job.revenueCents < 0 ||
        job.ownerHours === undefined ||
        !Number.isFinite(job.ownerHours) ||
        job.ownerHours < 0
      ) {
        throw new TypeError(
          'customJobMarket settled revenueCents/ownerHours is invalid',
        );
      }
      requireSubSeamFiniteIn(
        job.ownerHours,
        0,
        Number.MAX_SAFE_INTEGER,
        'customJobMarket settled ownerHours',
      );
      requireSubSeamDate(
        job.settledYearIndex,
        job.settledDay,
        'customJobMarket settled',
      );
    }
  }
}

/** Mixing-pad spill retention and processor-per-day slot ledgers. */
function assertNutrientAndProcessorSeams(systems: ExtendedSubSystems): void {
  const highWater = systems.mixingPadSpillHighWater;
  if (highWater !== undefined) {
    requireSubSeamCount(highWater, 'mixingPadSpillHighWater');
  }
  const spills = systems.mixingPadSpills;
  if (spills !== undefined) {
    const list = requireSubSeamList(
      spills,
      'mixingPadSpills',
      MAX_MIXING_PAD_SPILL_RECORDS,
    );
    const ids = new Set<string>();
    let highestSlot = 0;
    for (const spill of list) {
      requireSubSeamString(spill.id, 'mixingPadSpills id');
      if (ids.has(spill.id)) {
        throw new TypeError(
          `mixingPadSpills contains duplicate id ${spill.id}`,
        );
      }
      ids.add(spill.id);
      const slot = Number(spill.id.slice(spill.id.lastIndexOf('-') + 1));
      if (!Number.isSafeInteger(slot) || slot < 1) {
        throw new TypeError(`mixingPadSpills id ${spill.id} has no slot`);
      }
      highestSlot = Math.max(highestSlot, slot);
      requireOptionalSubSeamString(spill.fieldId, 'mixingPadSpills fieldId');
      requireSubSeamFiniteIn(
        spill.spillKg,
        0,
        Number.MAX_SAFE_INTEGER,
        'mixingPadSpills spillKg',
      );
      requireSubSeamBoolean(spill.contained, 'mixingPadSpills contained');
      requireSubSeamCount(
        spill.cleanupCostCents,
        'mixingPadSpills cleanupCostCents',
      );
      requireSubSeamBoolean(spill.reportable, 'mixingPadSpills reportable');
      if (spill.reportable !== spill.cleanupCostCents > 0) {
        throw new TypeError(
          `mixingPadSpills ${spill.id} reportable disagrees with its cleanup cost`,
        );
      }
      requireSubSeamBoolean(spill.nearWellhead, 'mixingPadSpills nearWellhead');
      requireSubSeamDate(spill.yearIndex, spill.day, 'mixingPadSpills');
      if (
        spill.containedYearIndex !== undefined ||
        spill.containedDay !== undefined
      ) {
        requireSubSeamDate(
          spill.containedYearIndex,
          spill.containedDay,
          'mixingPadSpills containment',
        );
        if (
          subSeamDayOrdinal(
            spill.containedYearIndex as number,
            spill.containedDay as number,
          ) < subSeamDayOrdinal(spill.yearIndex, spill.day)
        ) {
          throw new TypeError(
            `mixingPadSpills ${spill.id} was contained before it spilled`,
          );
        }
      }
    }
    if (highWater !== undefined && highWater < highestSlot) {
      throw new TypeError(
        'mixingPadSpillHighWater is behind a retained spill id',
      );
    }
  }
  const deliveryUsage = systems.processorDeliveryUsage;
  if (deliveryUsage !== undefined) {
    const record = requireSubSeamRecord(
      deliveryUsage,
      'processorDeliveryUsage',
    );
    for (const [key, value] of Object.entries(record)) {
      const match = /^(\d+)-(\d+)$/.exec(key);
      if (match === null) {
        throw new TypeError(`processorDeliveryUsage key ${key} is invalid`);
      }
      requireSubSeamDate(
        Number(match[1]),
        Number(match[2]),
        'processorDeliveryUsage',
      );
      requireSubSeamCount(value, `processorDeliveryUsage ${key}`);
    }
  }
  const slotLedger = systems.processorSlotLedger;
  if (slotLedger !== undefined) {
    const record = requireSubSeamRecord(slotLedger, 'processorSlotLedger');
    for (const [key, value] of Object.entries(record)) {
      const separator = key.lastIndexOf(':');
      const match =
        separator <= 0 ? null : /^(\d+)-(\d+)$/.exec(key.slice(separator + 1));
      if (match === null) {
        throw new TypeError(`processorSlotLedger key ${key} is invalid`);
      }
      requireSubSeamDate(
        Number(match[1]),
        Number(match[2]),
        'processorSlotLedger',
      );
      requireSubSeamCount(value, `processorSlotLedger ${key}`);
    }
  }
}

/** Sale-path counters, flower demand/cut postings and signed specialty terms. */
function assertMarketAndFlowerSeams(systems: ExtendedSubSystems): void {
  const paths = systems.marketSalePaths;
  if (paths !== undefined) {
    requireSubSeamCount(paths.contracts, 'marketSalePaths.contracts');
    requireOptionalSubSeamCount(paths.defaults, 'marketSalePaths.defaults');
    const blacklisted = requireSubSeamList(
      paths.blacklistedBuyers ?? [],
      'marketSalePaths.blacklistedBuyers',
    );
    requireUniqueSubSeamIds(blacklisted, 'marketSalePaths.blacklistedBuyers');
    for (const [buyer, score] of Object.entries(
      paths.counterpartyStanding ?? {},
    )) {
      requireSubSeamString(buyer, 'marketSalePaths standing buyer');
      requireSubSeamFiniteIn(
        score,
        0,
        REPUTATION_MAX_SCORE,
        `marketSalePaths standing ${buyer}`,
      );
    }
    for (const [key, value] of Object.entries(paths.residueFinePosted ?? {})) {
      requireSubSeamString(key, 'marketSalePaths residue fine key');
      if (value !== true) {
        throw new TypeError(
          `marketSalePaths residue fine ${key} must be the literal true`,
        );
      }
    }
    for (const [key, units] of Object.entries(paths.directSales ?? {})) {
      requireSubSeamString(key, 'marketSalePaths direct sale key');
      requireSubSeamFiniteIn(
        units,
        0,
        Number.MAX_SAFE_INTEGER,
        `marketSalePaths direct sale ${key}`,
      );
    }
    if (
      paths.directSalesDay !== undefined ||
      paths.directSalesYearIndex !== undefined
    ) {
      requireSubSeamDate(
        paths.directSalesYearIndex,
        paths.directSalesDay,
        'marketSalePaths direct sales',
      );
    }
  }
  const demand = systems.flowerDemand;
  if (demand !== undefined) {
    const settlements = requireSubSeamList(
      demand.settlements,
      'flowerDemand.settlements',
    );
    const keys = new Set<string>();
    for (const settlement of settlements) {
      requireSubSeamString(settlement.key, 'flowerDemand settlement key');
      if (keys.has(settlement.key)) {
        throw new TypeError(
          `flowerDemand contains duplicate key ${settlement.key}`,
        );
      }
      keys.add(settlement.key);
      if (!isFlowerCropId(settlement.cropId)) {
        throw new TypeError(
          `flowerDemand settlement ${settlement.key} has an unknown crop`,
        );
      }
      requireSubSeamDate(
        settlement.yearIndex,
        settlement.day,
        'flowerDemand settlement',
      );
      requireSubSeamCount(settlement.soldBunches, 'flowerDemand soldBunches');
      requireSubSeamCount(
        settlement.culledBunches,
        'flowerDemand culledBunches',
      );
      requireSubSeamCount(settlement.revenueCents, 'flowerDemand revenueCents');
    }
  }
  const cutLabour = systems.flowerCutLabour;
  if (cutLabour !== undefined) {
    const postings = requireSubSeamList(
      cutLabour.postings,
      'flowerCutLabour.postings',
    );
    const keys = new Set<string>();
    for (const posting of postings) {
      requireSubSeamString(posting.key, 'flowerCutLabour posting key');
      if (keys.has(posting.key)) {
        throw new TypeError(
          `flowerCutLabour contains duplicate key ${posting.key}`,
        );
      }
      keys.add(posting.key);
      requireSubSeamString(posting.cropId, 'flowerCutLabour cropId');
      if (!Number.isSafeInteger(posting.yearIndex) || posting.yearIndex < 0) {
        throw new TypeError('flowerCutLabour yearIndex is invalid');
      }
      requireSubSeamCount(posting.cut, 'flowerCutLabour cut');
      requireSubSeamString(posting.workerId, 'flowerCutLabour workerId');
      requireSubSeamFiniteIn(
        posting.hours,
        0,
        Number.MAX_SAFE_INTEGER,
        'flowerCutLabour hours',
      );
      requireSubSeamCount(posting.payCents, 'flowerCutLabour payCents');
    }
  }
  const specialty = systems.signedSpecialtyContracts;
  if (specialty !== undefined) {
    const contracts = requireSubSeamList(
      specialty.contracts,
      'signedSpecialtyContracts.contracts',
    );
    const ids = new Set<string>();
    for (const contract of contracts) {
      requireSubSeamString(contract.id, 'specialty contract id');
      if (ids.has(contract.id)) {
        throw new TypeError(
          `signedSpecialtyContracts contains duplicate id ${contract.id}`,
        );
      }
      ids.add(contract.id);
      requireSubSeamString(
        contract.programmeId,
        'specialty contract programmeId',
      );
      if (
        contract.status !== 'signed' &&
        contract.status !== 'cancelled' &&
        contract.status !== 'fulfilled' &&
        contract.status !== 'missed'
      ) {
        throw new TypeError(
          `specialty contract ${contract.id} has an unknown status`,
        );
      }
      requireSubSeamDate(
        contract.signedYearIndex,
        contract.signedDay,
        'specialty contract signed',
      );
      if (contract.deliverySlot !== null) {
        requireSubSeamString(
          contract.deliverySlot,
          'specialty contract deliverySlot',
        );
      }
      if (contract.priceBasis !== null) {
        requireSubSeamString(
          contract.priceBasis,
          'specialty contract priceBasis',
        );
      }
      if (
        contract.deliveryDay !== undefined ||
        contract.deliveryYearIndex !== undefined
      ) {
        if (
          !isSubSeamYearDay(contract.deliveryYearIndex, contract.deliveryDay)
        ) {
          throw new TypeError(
            `specialty contract ${contract.id} has an invalid delivery date`,
          );
        }
        if (
          subSeamDayOrdinal(
            contract.deliveryYearIndex as number,
            contract.deliveryDay as number,
          ) < subSeamDayOrdinal(contract.signedYearIndex, contract.signedDay)
        ) {
          throw new TypeError(
            `specialty contract ${contract.id} delivers before signing`,
          );
        }
      }
      requireOptionalSubSeamFiniteIn(
        contract.tolerancePct,
        0,
        100,
        'specialty contract tolerancePct',
      );
      requireOptionalSubSeamFiniteIn(
        contract.premiumCentsPerBu,
        0,
        Number.MAX_SAFE_INTEGER,
        'specialty contract premiumCentsPerBu',
      );
      requireOptionalSubSeamFiniteIn(
        contract.committedQuantity,
        0,
        Number.MAX_SAFE_INTEGER,
        'specialty contract committedQuantity',
      );
      requireOptionalSubSeamString(contract.unit, 'specialty contract unit');
      requireOptionalSubSeamBoolean(
        contract.recurring,
        'specialty contract recurring',
      );
      for (const document of requireSubSeamList(
        contract.documents,
        'specialty contract documents',
      )) {
        requireSubSeamString(document, 'specialty contract document');
      }
      requireUniqueSubSeamIds(
        requireSubSeamList(
          contract.settledLotIds,
          'specialty contract settledLotIds',
        ),
        'specialty contract settledLotIds',
      );
    }
  }
  const workWindow = systems.workWindow;
  if (workWindow !== undefined) {
    const today = requireSubSeamRecord(workWindow.today, 'workWindow.today');
    if (!isSubSeamYearDay(today['yearIndex'], today['day'])) {
      throw new TypeError('workWindow.today date is invalid');
    }
    // The Night pass caches the upcoming day, so the row can be one day
    // ahead of the persisted clock; only calendar validity is pinned here.
    requireSubSeamFiniteIn(
      today['smokeIndex'],
      0,
      100,
      'workWindow.today smokeIndex',
    );
    requireSubSeamBoolean(
      today['lightningWindow'],
      'workWindow.today lightningWindow',
    );
    requireSubSeamFiniteIn(
      today['restartDelayHours'],
      0,
      24,
      'workWindow.today restartDelayHours',
    );
  }
}

/** Trailer-bed cleanout retention: unique machines, dated history, bounded. */
function assertTrailerBedSeam(systems: ExtendedSubSystems): void {
  const trailerBeds = systems.trailerBeds;
  if (trailerBeds === undefined) return;
  const beds = requireSubSeamList(
    trailerBeds.beds,
    'trailerBeds.beds',
    MAX_TRAILER_BED_RECORDS,
  );
  const machineIds = new Set<string>();
  for (const bed of beds) {
    requireSubSeamString(bed.machineId, 'trailerBeds machineId');
    if (machineIds.has(bed.machineId)) {
      throw new TypeError(
        `trailerBeds contains duplicate machine ${bed.machineId}`,
      );
    }
    machineIds.add(bed.machineId);
    requireOptionalSubSeamString(bed.lastProductId, 'trailerBeds productId');
    requireOptionalSubSeamDate(
      bed.lastHaulYearIndex,
      bed.lastHaulDay,
      'trailerBeds last haul',
    );
    requireOptionalSubSeamDate(
      bed.lastCleanoutYearIndex,
      bed.lastCleanoutDay,
      'trailerBeds last cleanout',
    );
    requireOptionalSubSeamCount(
      bed.lastCleanoutCostCents,
      'trailerBeds lastCleanoutCostCents',
    );
    const history = requireSubSeamList(
      bed.cleanoutHistory ?? [],
      'trailerBeds.cleanoutHistory',
      MAX_TRAILER_BED_RECORDS,
    );
    let previousOrdinal = -1;
    for (const entry of history) {
      requireSubSeamDate(
        entry.yearIndex,
        entry.day,
        'trailerBeds cleanout history',
      );
      requireSubSeamCount(entry.costCents, 'trailerBeds cleanout costCents');
      const ordinal = subSeamDayOrdinal(entry.yearIndex, entry.day);
      if (ordinal < previousOrdinal) {
        throw new TypeError('trailerBeds cleanout history is out of order');
      }
      previousOrdinal = ordinal;
    }
  }
}
