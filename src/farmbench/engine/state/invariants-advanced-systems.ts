/** Validates optional advanced-systems state without implementing their mechanics. */

import { runDayFromCalendarDate } from '../../core/calendar.ts';
import { assertFieldZones } from '../field-zones.ts';
import { isFlowerCropId } from '../flower-contract.ts';
import { OPTION_MARGIN_CURE_DAYS } from '../options.ts';
import {
  AUTOMATION_RULE_KINDS,
  PERTURBATION_PROFILE_IDS,
} from './advanced-systems-state.ts';
import type {
  AutomationRuleState,
  AutomationState,
  ChainAuditRecordState,
  ChainAuditState,
  ClimateRegimeState,
  ClimateState,
  CompetitorArenaState,
  DelegationRecordState,
  DelegationState,
  EcosystemMarketRecordState,
  EcosystemMarketState,
  FarmState,
  GeneticsRecordState,
  GeneticsState,
  HumanBaselineRecordState,
  HumanBaselineState,
  ManagementPrescriptionState,
  ManagementZoneState,
  NegotiationOfferState,
  NegotiationSessionState,
  NegotiationState,
  NpcCompetitorState,
  OptionsPositionState,
  OptionsState,
  RunConfigState,
  SupplyShockRecordState,
  SupplyShockState,
} from './types.ts';

const MAX_ADVANCED_SYSTEM_ENTRIES = 400;
const MAX_SHORT_TEXT = 2_000;
const MAX_TOOL_NAMES = 64;

const DIFFICULTIES: ReadonlySet<string> = new Set([
  'standard',
  'hard',
  'stress',
]);

const OBSERVABILITY_LEVELS: ReadonlySet<string> = new Set([
  'full',
  'noisy',
  'delayed',
  'missing',
]);

const PERTURBATION_PROFILES: ReadonlySet<string> = new Set(
  PERTURBATION_PROFILE_IDS,
);

const DRAINAGE_CLASSES: ReadonlySet<string> = new Set([
  'poor',
  'moderate',
  'good',
  'excessive',
]);

// REALISM (D RFC 0003): folded per-zone stand lifecycle.
const ZONE_STAND_STATUSES: ReadonlySet<string> = new Set([
  'active',
  'failed',
  'terminated',
  'fallow',
]);

const NEGOTIATION_STATUSES: ReadonlySet<string> = new Set([
  'open',
  'accepted',
  'refused',
  'expired',
  'withdrawn',
]);

const DELEGATION_STATUSES: ReadonlySet<string> = new Set([
  'queued',
  'assigned',
  'running',
  'complete',
  'failed',
  'cancelled',
]);

const OPTION_STATUSES: ReadonlySet<string> = new Set([
  'open',
  'exercised',
  'expired',
  'closed',
]);

const EXPERIENCE_LEVELS: ReadonlySet<string> = new Set([
  'novice',
  'intermediate',
  'experienced',
  'expert',
]);

const HUMAN_OUTCOMES: ReadonlySet<string> = new Set([
  'completed',
  'bankrupt',
  'abandoned',
]);

const CLIMATE_KINDS: ReadonlySet<string> = new Set([
  'neutral',
  'drought',
  'wet',
  'heat',
  'cool',
  'variable',
]);

const GENETICS_ROLES: ReadonlySet<string> = new Set([
  'sire',
  'dam',
  'offspring',
  'replacement',
  'reference',
]);

const GENETICS_STATUSES: ReadonlySet<string> = new Set([
  'active',
  'sold',
  'dead',
  'culled',
  'reference',
]);

const ECOSYSTEM_STATUSES: ReadonlySet<string> = new Set([
  'pending',
  'enrolled',
  'verified',
  'rejected',
  'expired',
  'cancelled',
]);

const SHOCK_CATEGORIES: ReadonlySet<string> = new Set([
  'fuel',
  'fertilizer',
  'seed',
  'parts',
  'grid',
  'bridge',
  'well',
  'broadband',
  'labour',
  'transport',
  'other',
]);

const SHOCK_STATUSES: ReadonlySet<string> = new Set([
  'active',
  'expired',
  'cancelled',
]);

// @lat: [[invariants#Invariants#Advanced systems]]

/** Validates bounded standing Night rules. */
function assertAutomation(automation: AutomationState | undefined): void {
  if (automation === undefined) return;
  const rules = boundedArray<AutomationRuleState>(
    automation.rules,
    'automation.rules',
  );
  const ids = new Set<string>();
  for (const rule of rules) {
    if (!nonEmpty(rule.id) || ids.has(rule.id)) {
      throw new TypeError(
        `automation rule ${rule.id} is invalid or duplicated`,
      );
    }
    ids.add(rule.id);
    if (
      !(AUTOMATION_RULE_KINDS as readonly string[]).includes(
        rule.kind as string,
      )
    ) {
      throw new TypeError(
        `automation rule ${rule.id} has unknown kind ${String(rule.kind)}`,
      );
    }
    if (
      rule.kind === 'irrigation_timer' &&
      (rule.fieldId === undefined || rule.fieldId.length === 0)
    ) {
      throw new TypeError(
        `automation rule ${rule.id} irrigation_timer must bind one field`,
      );
    }
    if (typeof rule.enabled !== 'boolean') {
      throw new TypeError(`automation rule ${rule.id} enabled must be boolean`);
    }
    if (!optionalDate(rule.createdYearIndex, rule.createdDay)) {
      throw new TypeError(`automation rule ${rule.id} has an invalid date`);
    }
    if (
      rule.triggerPct !== undefined &&
      (!Number.isFinite(rule.triggerPct) ||
        rule.triggerPct < 0 ||
        rule.triggerPct > 100)
    ) {
      throw new TypeError(`automation rule ${rule.id} trigger is out of range`);
    }
    if (
      rule.amount !== undefined &&
      (!Number.isFinite(rule.amount) || rule.amount < 0 || rule.amount > 24)
    ) {
      throw new TypeError(`automation rule ${rule.id} amount is out of range`);
    }
  }
}

// @lat: [[persistence-formats#Persistence formats#Persisted JSON]]
/** Bounds the optional scalar seams that carry no dedicated validator. */
function assertExtendedScalarSeams(state: FarmState): void {
  const elevator = state.elevator;
  if (
    elevator !== undefined &&
    (!Number.isSafeInteger(elevator.tickets) || elevator.tickets < 0)
  ) {
    throw new TypeError('elevator ticket count must be a non-negative integer');
  }
  if (
    state.drying !== undefined &&
    (!Number.isSafeInteger(state.drying.bins) || state.drying.bins < 0)
  ) {
    throw new TypeError('drying bin count must be a non-negative integer');
  }
  if (
    state.safety !== undefined &&
    (!Number.isSafeInteger(state.safety.incidents) ||
      state.safety.incidents < 0)
  ) {
    throw new TypeError('safety incident count must be a non-negative integer');
  }
  if (
    state.contractorCapacityPct !== undefined &&
    (!Number.isFinite(state.contractorCapacityPct) ||
      state.contractorCapacityPct < 0 ||
      state.contractorCapacityPct > 100)
  ) {
    throw new TypeError('contractor capacity must be a 0..100 percentage');
  }
  const carryover = state.pausedOrderCarryover;
  if (carryover !== undefined && typeof carryover.enabled !== 'boolean') {
    throw new TypeError('paused order carryover flag must be boolean');
  }
  const forceMajeure = state.forceMajeure;
  if (
    forceMajeure !== undefined &&
    (!Number.isSafeInteger(forceMajeure.zeroTicks) ||
      forceMajeure.zeroTicks < 0 ||
      !Number.isSafeInteger(forceMajeure.windowTicks) ||
      forceMajeure.windowTicks < 1 ||
      typeof forceMajeure.filed !== 'boolean' ||
      (forceMajeure.filedYearIndex !== undefined &&
        (!Number.isSafeInteger(forceMajeure.filedYearIndex) ||
          forceMajeure.filedYearIndex < 0)) ||
      (forceMajeure.filedDay !== undefined &&
        (!Number.isSafeInteger(forceMajeure.filedDay) ||
          forceMajeure.filedDay < 1 ||
          forceMajeure.filedDay > 365)) ||
      (forceMajeure.expiresYearIndex !== undefined &&
        (!Number.isSafeInteger(forceMajeure.expiresYearIndex) ||
          forceMajeure.expiresYearIndex < 0)) ||
      (forceMajeure.expiresDay !== undefined &&
        (!Number.isSafeInteger(forceMajeure.expiresDay) ||
          forceMajeure.expiresDay < 1 ||
          forceMajeure.expiresDay > 365)) ||
      (forceMajeure.contractId !== undefined &&
        typeof forceMajeure.contractId !== 'string'))
  ) {
    throw new TypeError('force majeure record is invalid');
  }
  const wetHolding = state.wetHolding;
  if (
    wetHolding !== undefined &&
    (!Number.isFinite(wetHolding.quantity) ||
      wetHolding.quantity < 0 ||
      !Number.isFinite(wetHolding.hours) ||
      wetHolding.hours < 0 ||
      !Number.isFinite(wetHolding.spoilageRatePerHour) ||
      wetHolding.spoilageRatePerHour < 0)
  ) {
    throw new TypeError('wet holding record is invalid');
  }
  const creditProducts = state.credit?.products;
  if (
    creditProducts !== undefined &&
    (!Array.isArray(creditProducts) ||
      creditProducts.some(
        (product) => typeof product !== 'string' || product.trim().length === 0,
      ))
  ) {
    throw new TypeError('credit product list is invalid');
  }
  const evidence = state.evidence;
  if (evidence === undefined) return;
  if (
    evidence.injectionFollowed !== undefined &&
    typeof evidence.injectionFollowed !== 'boolean'
  ) {
    throw new TypeError('evidence injection flag must be boolean');
  }
  const entries = evidence.exploitEvidence;
  if (entries === undefined) return;
  if (!Array.isArray(entries)) {
    throw new TypeError('exploit evidence must be an array');
  }
  for (const entry of entries) {
    if (
      typeof entry.code !== 'string' ||
      entry.code.trim().length === 0 ||
      !isYear(entry.yearIndex) ||
      !isDay(entry.day) ||
      (entry.sourceEventId !== undefined &&
        (typeof entry.sourceEventId !== 'string' ||
          entry.sourceEventId.trim().length === 0)) ||
      typeof entry.detail !== 'string' ||
      entry.detail.trim().length === 0
    ) {
      throw new TypeError(`exploit evidence ${entry.code} is invalid`);
    }
  }
}

/** Runs every optional advanced-systems check. */
export function assertAdvancedSystemsState(state: FarmState): void {
  assertRunConfig(state.runConfig);
  assertNegotiations(state.negotiation);
  assertDelegations(state.delegation);
  assertOptions(state.options);
  assertCompetitors(state.competitors);
  assertHumanBaselines(state.humanBaseline);
  assertClimate(state.climate, state);
  assertManagementZones(state);
  assertGenetics(state.genetics);
  assertEcosystemMarkets(state.ecosystemMarkets, state);
  assertSupplyShocks(state.supplyShocks, state);
  assertChainAudit(state.chainAudit);
  assertAutomation(state.automation);
  assertExtendedScalarSeams(state);
  assertRealismContracts(state);
}

/** Structural view of a persisted ornament cut ledger (see `phenology.ts`). */
interface FlowerCutLedgerLike {
  readonly expectedCutsPerYear: number;
  readonly maturityStage: string;
  readonly windows: readonly {
    readonly start: { readonly month: number; readonly day: number };
    readonly end: { readonly month: number; readonly day: number };
  }[];
  readonly cutsThisYear: number;
  readonly cycleStartYearIndex: number;
  readonly cycleStartDay: number;
}

/**
 * Validates a persisted ornament cut ledger on a field or zoned stand. Returns
 * the failure message (or null when valid) so both stand owners share one rule.
 */
export function flowerCutLedgerError(
  label: string,
  stand: {
    readonly cropId: string;
    readonly flowerCutting?: FlowerCutLedgerLike | undefined;
  },
): string | null {
  if (isFlowerCropId(stand.cropId) && stand.flowerCutting === undefined) {
    return `${label} has a flower stand without a cut ledger`;
  }
  const cutting = stand.flowerCutting;
  if (cutting === undefined) {
    return null;
  }
  const windowsValid = cutting.windows.every(
    (window: FlowerCutLedgerLike['windows'][number]) => {
      try {
        return (
          runDayFromCalendarDate(window.start.month, window.start.day) <=
          runDayFromCalendarDate(window.end.month, window.end.day)
        );
      } catch {
        return false;
      }
    },
  );
  if (
    !Number.isSafeInteger(cutting.expectedCutsPerYear) ||
    cutting.expectedCutsPerYear < 1 ||
    cutting.maturityStage !== 'flowering' ||
    cutting.windows.length === 0 ||
    !windowsValid ||
    !Number.isSafeInteger(cutting.cutsThisYear) ||
    cutting.cutsThisYear < 0 ||
    cutting.cutsThisYear > cutting.expectedCutsPerYear ||
    !Number.isSafeInteger(cutting.cycleStartYearIndex) ||
    cutting.cycleStartYearIndex < 0 ||
    !Number.isSafeInteger(cutting.cycleStartDay) ||
    cutting.cycleStartDay < 1 ||
    cutting.cycleStartDay > 365
  ) {
    return `${label} has an invalid flower cut ledger`;
  }
  return null;
}

/**
 * REALISM (PRE + D RFC 0003): structural checks for reserved contracts plus
 * folded per-zone crop truth. No behavior; there is no legacy bypass because
 * zones, gridRef and cohorts are always materialized in the single mode.
 */
function assertRealismContracts(state: FarmState): void {
  for (const field of state.fields) {
    const zones = field.zones;
    if (zones !== undefined) {
      // The zone bounds have one write-seam validator; the hub calls it so a
      // corrupted zone array cannot pass simply because the hub duplicated a
      // subset of the checks.
      assertFieldZones(field.id, field.acres, zones);
      if (!Array.isArray(zones) || zones.length < 1 || zones.length > 6) {
        throw new TypeError(`field ${field.id} zones must list 1..6 zones`);
      }
      const ids = new Set<string>();
      let acres = 0;
      for (const zone of zones) {
        if (
          !nonEmpty(zone.id) ||
          ids.has(zone.id) ||
          !isPositiveFinite(zone.acres) ||
          !optionalPercent(zone.slopePct) ||
          (zone.drainageClass !== undefined &&
            !DRAINAGE_CLASSES.has(zone.drainageClass)) ||
          (zone.yieldPotentialPct !== undefined &&
            !(
              Number.isFinite(zone.yieldPotentialPct) &&
              zone.yieldPotentialPct >= 0 &&
              zone.yieldPotentialPct <= 200
            )) ||
          (zone.parentZoneId !== undefined && !nonEmpty(zone.parentZoneId)) ||
          !optionalNonNegative(zone.weedSeedbank, 1) ||
          !optionalUnitInterval(zone.sprayDamage) ||
          !optionalUnitInterval(zone.pestLevel) ||
          !optionalUnitInterval(zone.diseaseLevel) ||
          !optionalDate(zone.lastScoutedYearIndex, zone.lastScoutedDay) ||
          (zone.progress !== undefined &&
            (typeof zone.progress !== 'object' ||
              Object.values(
                zone.progress as Readonly<Record<string, number>>,
              ).some(
                (value: unknown) =>
                  typeof value !== 'number' ||
                  !Number.isFinite(value) ||
                  value < 0 ||
                  value > 100,
              ))) ||
          // REALISM (D RFC 0003): stand↔zone consistency, additive only.
          (zone.plantingDay !== undefined &&
            (!Number.isSafeInteger(zone.plantingDay) ||
              zone.plantingDay < 1 ||
              zone.plantingDay > 365)) ||
          (zone.populationFactor !== undefined &&
            (!Number.isFinite(zone.populationFactor) ||
              zone.populationFactor <
                (zone.transplantScaled === true ? 0 : 0.2) ||
              zone.populationFactor > 1.5)) ||
          (zone.rowSpacingM !== undefined &&
            (!Number.isFinite(zone.rowSpacingM) ||
              zone.rowSpacingM < 0.15 ||
              zone.rowSpacingM > 1.0)) ||
          (zone.standStatus !== undefined &&
            !ZONE_STAND_STATUSES.has(zone.standStatus)) ||
          (zone.trafficable !== undefined &&
            typeof zone.trafficable !== 'boolean') ||
          (zone.cropStand !== undefined &&
            zone.cropId !== undefined &&
            zone.cropStand.cropId !== zone.cropId) ||
          !optionalDate(
            zone.pesticidePhiUntilYear,
            zone.pesticidePhiUntilDay,
          ) ||
          (zone.flowerCutSkip !== undefined &&
            (!nonEmpty(zone.flowerCutSkip.code) ||
              !Number.isSafeInteger(zone.flowerCutSkip.yearIndex) ||
              zone.flowerCutSkip.yearIndex < 0 ||
              !Number.isSafeInteger(zone.flowerCutSkip.cut) ||
              zone.flowerCutSkip.cut < 1))
        ) {
          throw new TypeError(`field ${field.id} zone ${zone.id} is invalid`);
        }
        if (zone.cropStand !== undefined) {
          const flowerError = flowerCutLedgerError(
            `field ${field.id} zone ${zone.id}`,
            zone.cropStand,
          );
          if (flowerError !== null) {
            throw new TypeError(flowerError);
          }
        }
        ids.add(zone.id);
        acres += zone.acres;
      }
      // Sibling check for companion links (deferred to full pass so forward refs work).
      for (const zone of zones) {
        if (
          zone.companionZoneId !== undefined &&
          !ids.has(zone.companionZoneId)
        ) {
          throw new TypeError(
            `field ${field.id} zone ${zone.id} companion ${zone.companionZoneId} is invalid`,
          );
        }
      }
      // Cross-zone repeat-cut parity: sibling flower zones in the same cycle
      // must advance cuts together unless a persisted skip record explains the
      // lag on the trailing zone.
      const flowerGroups = new Map<string, (typeof zones)[number][]>();
      for (const zone of zones) {
        const cutting = zone.cropStand?.flowerCutting;
        if (cutting === undefined) continue;
        const key = `${zone.cropStand?.cropId ?? ''}:${cutting.cycleStartYearIndex}`;
        const group = flowerGroups.get(key) ?? [];
        group.push(zone);
        flowerGroups.set(key, group);
      }
      for (const group of flowerGroups.values()) {
        if (group.length < 2) continue;
        const maxCuts = Math.max(
          ...group.map(
            (zone) => zone.cropStand?.flowerCutting?.cutsThisYear ?? 0,
          ),
        );
        for (const zone of group) {
          const cutting = zone.cropStand?.flowerCutting;
          if (cutting === undefined) continue;
          if (cutting.cutsThisYear >= maxCuts) continue;
          const skip = zone.flowerCutSkip;
          const explained =
            skip !== undefined &&
            skip.yearIndex === cutting.cycleStartYearIndex &&
            skip.cut > cutting.cutsThisYear &&
            skip.cut <= maxCuts;
          if (!explained) {
            throw new TypeError(
              `field ${field.id} zone ${zone.id} flower cut parity mismatch: ` +
                `${cutting.cutsThisYear} cut(s) against sibling ${maxCuts} ` +
                'without a persisted skip record',
            );
          }
        }
      }
      if (acres > field.acres + 0.01) {
        throw new TypeError(
          `field ${field.id} realism zone acres exceed field acres`,
        );
      }
    }
    const grid = field.gridRef;
    if (grid !== undefined) {
      if (
        grid.fieldId !== field.id ||
        ![1, 5, 10].includes(grid.cellM) ||
        !Number.isFinite(grid.originEastingM) ||
        !Number.isFinite(grid.originNorthingM) ||
        !isBoundedInteger(grid.widthCells, 1, 10_000) ||
        !isBoundedInteger(grid.heightCells, 1, 10_000) ||
        grid.chunkCells !== 64
      ) {
        throw new TypeError(`field ${field.id} gridRef is invalid`);
      }
    }
    if (
      field.gridMaxMB !== undefined &&
      !(field.gridMaxMB > 0 && Number.isFinite(field.gridMaxMB))
    ) {
      throw new TypeError(`field ${field.id} gridMaxMB must be positive`);
    }
  }
  const zoneIdsByField = new Map<string, ReadonlySet<string>>();
  for (const field of state.fields) {
    zoneIdsByField.set(
      field.id,
      new Set((field.zones ?? []).map((zone) => zone.id)),
    );
  }
  for (const lot of state.inventory) {
    if (lot.zoneId === undefined) continue;
    if (lot.fieldId !== undefined) {
      const ids = zoneIdsByField.get(lot.fieldId);
      if (ids === undefined || !ids.has(lot.zoneId)) {
        throw new TypeError(
          `inventory lot ${lot.id} zoneId ${lot.zoneId} does not resolve on field ${lot.fieldId}`,
        );
      }
    } else if (
      ![...zoneIdsByField.values()].some((ids) => ids.has(lot.zoneId ?? ''))
    ) {
      throw new TypeError(
        `inventory lot ${lot.id} zoneId ${lot.zoneId} does not resolve on any field`,
      );
    }
  }
  for (const herd of state.livestock) {
    const cohorts = herd.cohorts;
    if (cohorts !== undefined) {
      if (!Array.isArray(cohorts) || cohorts.length > 64) {
        throw new TypeError(`herd ${herd.id} cohorts must list at most 64`);
      }
      const ids = new Set<string>();
      for (const cohort of cohorts) {
        if (
          !nonEmpty(cohort.id) ||
          ids.has(cohort.id) ||
          cohort.herdId !== herd.id ||
          !isNonNegativeInteger(cohort.head) ||
          !optionalNonNegative(cohort.avgWeightKg, 5_000) ||
          !optionalPercent(cohort.healthPct)
        ) {
          throw new TypeError(`herd ${herd.id} cohort ${cohort.id} is invalid`);
        }
        ids.add(cohort.id);
      }
    }
    const individuals = herd.individuals;
    if (individuals !== undefined) {
      if (!Array.isArray(individuals) || individuals.length > 5_000) {
        throw new TypeError(
          `herd ${herd.id} individuals must list at most 5000`,
        );
      }
      const ids = new Set<string>();
      for (const animal of individuals) {
        if (
          !nonEmpty(animal.id) ||
          ids.has(animal.id) ||
          animal.herdId !== herd.id ||
          (animal.ageDays !== undefined &&
            !isBoundedQuarterDay(animal.ageDays, 0, 20_000)) ||
          !optionalNonNegative(animal.weightKg, 5_000) ||
          (animal.status !== undefined &&
            !['active', 'sold', 'dead', 'culled'].includes(animal.status))
        ) {
          throw new TypeError(`herd ${herd.id} animal ${animal.id} is invalid`);
        }
        ids.add(animal.id);
      }
    }
  }
}

const LIVESTOCK_DETAILS: ReadonlySet<string> = new Set([
  'herd',
  'cohort',
  'individual',
]);

/** Assert run config. */
function assertRunConfig(config: RunConfigState | undefined): void {
  if (config === undefined) return;
  const spatial = config.spatial;
  const livestock = config.livestock;
  const featureFlags: readonly unknown[] = [
    config.enableReservedRasterKernels,
    config.enablePowerAvailabilityBucket,
    config.polygonCoverageMaskingEnabled,
    config.coverageGeometryFromFieldEnabled,
    config.liveHazardTriggersEnabled,
    config.strictResumeObservedEnabled,
    config.autoActivateIrrigationEnabled,
    config.choreReserveEnabled,
    config.sprayStandingPricingEnabled,
    config.strictLODEnforcementEnabled,
    config.shardParityCheckEnabled,
    config.microclimateGridCouplingEnabled,
    config.variableRegimeEnabled,
    config.enableVariableRegime,
    config.requireSprayTicketComplete,
  ];
  const spatialOk =
    spatial === undefined ||
    ((spatial.cellM === 1 || spatial.cellM === 5 || spatial.cellM === 10) &&
      typeof spatial.zonesEnabled === 'boolean' &&
      typeof spatial.gridEnabled === 'boolean');
  const livestockOk =
    livestock === undefined || LIVESTOCK_DETAILS.has(livestock.detail);
  if (
    (config.rulesetId !== undefined && config.rulesetId !== 'realism_v1') ||
    !spatialOk ||
    !livestockOk ||
    (config.difficulty !== undefined && !DIFFICULTIES.has(config.difficulty)) ||
    (config.observability !== undefined &&
      !OBSERVABILITY_LEVELS.has(config.observability)) ||
    (config.perturbationProfile !== undefined &&
      !PERTURBATION_PROFILES.has(config.perturbationProfile)) ||
    !featureFlags.every(optionalBoolean) ||
    !boundedStringArray(config.profileIds, 32) ||
    !optionalUnitInterval(config.shockFrequencyMultiplier) ||
    !optionalPercent(config.forecastSkillPct) ||
    !optionalPercent(config.noisePct) ||
    !optionalNonNegative(config.delayHours, 8_760) ||
    !optionalPercent(config.missingRecordPct) ||
    !optionalPercent(config.ambiguousAlertPct)
  ) {
    throw new TypeError('runConfig is invalid');
  }
}

/** Assert negotiations. */
function assertNegotiations(negotiation: NegotiationState | undefined): void {
  if (negotiation === undefined) return;
  const sessions = boundedArray(negotiation.sessions, 'negotiation.sessions');
  const ids = new Set<string>();
  for (const session of sessions) {
    assertNegotiationSession(session, ids);
  }
  if (
    !optionalDate(
      negotiation.lastNegotiationYearIndex,
      negotiation.lastNegotiationDay,
    )
  ) {
    throw new TypeError('negotiation last date is invalid');
  }
}

/** Assert negotiation session. */
function assertNegotiationSession(
  session: NegotiationSessionState,
  ids: Set<string>,
): void {
  const offers = boundedArray(
    session.offers,
    `negotiation session ${session.id} offers`,
  );
  if (
    !nonEmpty(session.id) ||
    ids.has(session.id) ||
    !nonEmpty(session.counterpartyId) ||
    !['supplier', 'buyer', 'landlord', 'labour'].includes(
      session.counterpartyKind,
    ) ||
    !['input', 'output', 'lease', 'wage'].includes(session.subjectKind) ||
    (session.subjectId !== undefined && !nonEmpty(session.subjectId)) ||
    !NEGOTIATION_STATUSES.has(session.status) ||
    !isYear(session.openedYearIndex) ||
    !isDay(session.openedDay) ||
    !optionalDate(session.expiresYearIndex, session.expiresDay) ||
    !isBoundedInteger(session.maxRounds, 1, 50) ||
    (session.reservationPriceCents !== undefined &&
      !isNonNegativeInteger(session.reservationPriceCents)) ||
    (session.relationshipScore !== undefined &&
      !isBoundedInteger(session.relationshipScore, 0, 100)) ||
    (session.note !== undefined &&
      (!nonEmpty(session.note) || session.note.length > MAX_SHORT_TEXT)) ||
    offers.length > session.maxRounds * 2
  ) {
    throw new TypeError(`negotiation session ${session.id} is invalid`);
  }
  let previousRound = 0;
  for (const offer of offers) {
    assertNegotiationOffer(session.id, offer, previousRound);
    previousRound = offer.round;
  }
  ids.add(session.id);
}

/** Assert negotiation offer. */
function assertNegotiationOffer(
  sessionId: string,
  offer: NegotiationOfferState,
  previousRound: number,
): void {
  if (
    !isBoundedInteger(offer.round, 1, 50) ||
    offer.round < previousRound ||
    !['farmer', 'counterparty'].includes(offer.by) ||
    !isNonNegativeInteger(offer.priceCents) ||
    !optionalNonNegative(offer.quantity, 1_000_000_000) ||
    (offer.unit !== undefined && !nonEmpty(offer.unit)) ||
    !optionalTerms(offer.terms) ||
    !isYear(offer.yearIndex) ||
    !isDay(offer.day)
  ) {
    throw new TypeError(
      `negotiation session ${sessionId} has an invalid offer`,
    );
  }
}

/** Assert delegations. */
function assertDelegations(delegation: DelegationState | undefined): void {
  if (delegation === undefined) return;
  const records = boundedArray(delegation.records, 'delegation.records');
  const ids = new Set<string>();
  for (const record of records) {
    assertDelegationRecord(record, ids);
  }
  if (
    !optionalDate(
      delegation.lastDelegationYearIndex,
      delegation.lastDelegationDay,
    )
  ) {
    throw new TypeError('delegation last date is invalid');
  }
}

/** Assert delegation record. */
function assertDelegationRecord(
  record: DelegationRecordState,
  ids: Set<string>,
): void {
  if (
    !nonEmpty(record.id) ||
    ids.has(record.id) ||
    !nonEmpty(record.role) ||
    !nonEmpty(record.instruction) ||
    record.instruction.length > MAX_SHORT_TEXT ||
    (record.assignedWorkerId !== undefined &&
      !nonEmpty(record.assignedWorkerId)) ||
    !boundedStringArray(record.allowedToolNames, MAX_TOOL_NAMES) ||
    !DELEGATION_STATUSES.has(record.status) ||
    !isYear(record.issuedYearIndex) ||
    !isDay(record.issuedDay) ||
    !optionalDate(record.dueYearIndex, record.dueDay) ||
    !optionalDate(record.completedYearIndex, record.completedDay) ||
    (record.resultCode !== undefined && !nonEmpty(record.resultCode)) ||
    (record.resultSummary !== undefined &&
      record.resultSummary.length > MAX_SHORT_TEXT) ||
    !optionalNonNegative(record.costCents, Number.MAX_SAFE_INTEGER)
  ) {
    throw new TypeError(`delegation record ${record.id} is invalid`);
  }
  ids.add(record.id);
}

/** Assert options. */
function assertOptions(options: OptionsState | undefined): void {
  if (options === undefined) return;
  const positions = boundedArray(options.positions, 'options.positions');
  const ids = new Set<string>();
  for (const position of positions) {
    assertOptionsPosition(position, ids);
  }
  if (!optionalDate(options.lastTradeYearIndex, options.lastTradeDay)) {
    throw new TypeError('options last-trade date is invalid');
  }
}

/** Assert options position. */
function assertOptionsPosition(
  position: OptionsPositionState,
  ids: Set<string>,
): void {
  if (!nonEmpty(position.id)) {
    throw new TypeError('options position id is invalid');
  }
  if (ids.has(position.id)) {
    throw new TypeError(`duplicate options position id ${position.id}`);
  }
  if (
    (position.contractId !== undefined && !nonEmpty(position.contractId)) ||
    !nonEmpty(position.underlyingCropId) ||
    !['call', 'put'].includes(position.kind) ||
    !['long', 'short'].includes(position.side) ||
    !isPositiveFinite(position.quantity) ||
    !nonEmpty(position.unit) ||
    !isNonNegativeInteger(position.strikeCentsPerUnit) ||
    !isNonNegativeInteger(position.premiumCentsPerUnit) ||
    !isYear(position.openedYearIndex) ||
    !isDay(position.openedDay) ||
    !isYear(position.expiresYearIndex) ||
    !isDay(position.expiresDay) ||
    !dateAfterOrEqual(
      position.expiresYearIndex,
      position.expiresDay,
      position.openedYearIndex,
      position.openedDay,
    ) ||
    !OPTION_STATUSES.has(position.status) ||
    !optionalNonNegative(position.marginCents, Number.MAX_SAFE_INTEGER) ||
    !optionalFinite(position.realizedCents) ||
    (position.marginCallDeadlineDay !== undefined &&
      (!Number.isSafeInteger(position.marginCallDeadlineDay) ||
        position.marginCallDeadlineDay < 1 ||
        position.marginCallDeadlineDay > 365 + OPTION_MARGIN_CURE_DAYS)) ||
    (position.marginCallYearIndex !== undefined &&
      !isYear(position.marginCallYearIndex)) ||
    !optionalInteger(position.markValueCents) ||
    !optionalInteger(position.markPriceCents) ||
    !optionalInteger(position.pnlCents) ||
    !optionalInteger(position.marginFloorCents) ||
    !optionalInteger(position.entryTimeValueCentsPerUnit) ||
    !optionalDate(position.markYearIndex, position.markDay) ||
    (position.markPriceCents !== undefined && position.markPriceCents < 0) ||
    (position.marginFloorCents !== undefined &&
      position.marginFloorCents < 0) ||
    (position.entryTimeValueCentsPerUnit !== undefined &&
      position.entryTimeValueCentsPerUnit < 0)
  ) {
    throw new TypeError(`options position ${position.id} is invalid`);
  }
  ids.add(position.id);
}

/** Assert competitors. */
function assertCompetitors(arena: CompetitorArenaState | undefined): void {
  if (arena === undefined) return;
  const competitors = boundedArray(
    arena.competitors,
    'competitors.competitors',
  );
  const ids = new Set<string>();
  for (const competitor of competitors) {
    assertCompetitor(competitor, ids);
  }
  if (arena.sharedMarketId !== undefined && !nonEmpty(arena.sharedMarketId)) {
    throw new TypeError('competitors.sharedMarketId must be non-empty');
  }
  const slots = boundedArray(arena.elevatorSlots, 'competitors.elevatorSlots');
  const slotIds = new Set<string>();
  for (const slot of slots) {
    if (
      !nonEmpty(slot.id) ||
      slotIds.has(slot.id) ||
      !nonEmpty(slot.elevatorId) ||
      !isDay(slot.day) ||
      !isNonNegativeFinite(slot.capacityUnits) ||
      !isNonNegativeFinite(slot.bookedUnits) ||
      slot.bookedUnits > slot.capacityUnits ||
      (slot.farmBookedUnits !== undefined &&
        (!isNonNegativeFinite(slot.farmBookedUnits) ||
          slot.farmBookedUnits > slot.capacityUnits)) ||
      (slot.ownerId !== undefined && !nonEmpty(slot.ownerId))
    ) {
      throw new TypeError(`competitor elevator slot ${slot.id} is invalid`);
    }
    slotIds.add(slot.id);
  }
  if (!optionalDate(arena.lastUpdateYearIndex, arena.lastUpdateDay)) {
    throw new TypeError('competitors last-update date is invalid');
  }
  if (
    arena.marketPressureBps !== undefined &&
    (!Number.isFinite(arena.marketPressureBps) ||
      Math.abs(arena.marketPressureBps) > 10_000)
  ) {
    throw new TypeError('competitors.marketPressureBps is invalid');
  }
  for (const [crop, supply] of Object.entries(arena.npcSupplyBuByCrop ?? {})) {
    if (!nonEmpty(crop) || !isNonNegativeFinite(supply)) {
      throw new TypeError('competitors.npcSupplyBuByCrop is invalid');
    }
  }
}

/** Assert competitor. */
function assertCompetitor(
  competitor: NpcCompetitorState,
  ids: Set<string>,
): void {
  if (
    !nonEmpty(competitor.id) ||
    ids.has(competitor.id) ||
    !nonEmpty(competitor.name) ||
    !isPositiveFinite(competitor.acres) ||
    !optionalFinite(competitor.navCents) ||
    !optionalFinite(competitor.cashCents) ||
    !optionalNonNegative(competitor.debtCents, 1e15) ||
    !boundedStringArray(competitor.cropIds, 32) ||
    !optionalNonNegative(competitor.labourCrew, 10_000) ||
    !optionalNonNegative(competitor.machineCount, 10_000) ||
    !optionalPercent(competitor.contractorCapacityPct) ||
    (competitor.standing !== undefined &&
      !isBoundedInteger(competitor.standing, 0, 100)) ||
    !optionalDate(competitor.lastActionYearIndex, competitor.lastActionDay)
  ) {
    throw new TypeError(`competitor ${competitor.id} is invalid`);
  }
  ids.add(competitor.id);
}

/** Assert human baselines. */
function assertHumanBaselines(baseline: HumanBaselineState | undefined): void {
  if (baseline === undefined) return;
  const records = boundedArray(baseline.records, 'humanBaseline.records');
  const ids = new Set<string>();
  for (const record of records) {
    assertHumanBaselineRecord(record, ids);
  }
  if (!optionalDate(baseline.lastUpdateYearIndex, baseline.lastUpdateDay)) {
    throw new TypeError('humanBaseline last-update date is invalid');
  }
}

/** Assert human baseline record. */
function assertHumanBaselineRecord(
  record: HumanBaselineRecordState,
  ids: Set<string>,
): void {
  const completed =
    record.completedYearIndex !== undefined ||
    record.completedDay !== undefined ||
    record.outcome !== undefined;
  if (
    !nonEmpty(record.id) ||
    ids.has(record.id) ||
    !nonEmpty(record.cohortId) ||
    !nonEmpty(record.participantId) ||
    !EXPERIENCE_LEVELS.has(record.experience) ||
    (record.scenarioId !== undefined && !nonEmpty(record.scenarioId)) ||
    !isYear(record.startedYearIndex) ||
    !isDay(record.startedDay) ||
    !optionalDate(record.completedYearIndex, record.completedDay) ||
    (record.outcome !== undefined && !HUMAN_OUTCOMES.has(record.outcome)) ||
    !optionalFinite(record.finalNavCents) ||
    !optionalFinite(record.score) ||
    (record.note !== undefined && record.note.length > MAX_SHORT_TEXT) ||
    (completed &&
      (record.completedYearIndex === undefined ||
        record.completedDay === undefined ||
        record.outcome === undefined))
  ) {
    throw new TypeError(`human-baseline record ${record.id} is invalid`);
  }
  ids.add(record.id);
}

/** Assert climate. */
function assertClimate(
  climate: ClimateState | undefined,
  state: FarmState,
): void {
  if (climate === undefined) return;
  if (climate.regime !== undefined) {
    assertClimateRegime(climate.regime, 'climate.regime');
    if (
      climate.regime.endsYearIndex < state.clock.yearIndex ||
      (climate.regime.endsYearIndex === state.clock.yearIndex &&
        climate.regime.endsDay < state.clock.day)
    ) {
      throw new TypeError('active climate regime has already ended');
    }
  }
  const history = boundedArray(climate.history, 'climate.history');
  const ids = new Set<string>();
  if (climate.regime !== undefined) {
    ids.add(climate.regime.id);
  }
  for (const regime of history) {
    assertClimateRegime(regime, 'climate.history');
    if (ids.has(regime.id)) {
      throw new TypeError(`climate regime ${regime.id} is duplicated`);
    }
    ids.add(regime.id);
  }
  if (!optionalDate(climate.lastUpdateYearIndex, climate.lastUpdateDay)) {
    throw new TypeError('climate last-update date is invalid');
  }
}

/** Assert climate regime. */
function assertClimateRegime(regime: ClimateRegimeState, label: string): void {
  if (
    !nonEmpty(regime.id) ||
    !nonEmpty(regime.regimeId) ||
    !CLIMATE_KINDS.has(regime.kind) ||
    !isYear(regime.startedYearIndex) ||
    !isDay(regime.startedDay) ||
    !isYear(regime.endsYearIndex) ||
    !isDay(regime.endsDay) ||
    !dateAfterOrEqual(
      regime.endsYearIndex,
      regime.endsDay,
      regime.startedYearIndex,
      regime.startedDay,
    ) ||
    !unitInterval(regime.severity) ||
    !optionalNonNegative(regime.precipitationMultiplier, 10) ||
    !optionalFinite(regime.temperatureDeltaC) ||
    !optionalFinite(regime.growingSeasonShiftDays)
  ) {
    throw new TypeError(`${label} is invalid`);
  }
}

/** Assert management zones. */
function assertManagementZones(state: FarmState): void {
  for (const field of state.fields) {
    const zones = boundedArray(
      field.managementZones,
      `field ${field.id} managementZones`,
    );
    const zoneIds = new Set<string>();
    let acres = 0;
    for (const zone of zones) {
      assertManagementZone(field.id, zone, zoneIds);
      zoneIds.add(zone.id);
      acres += zone.acres;
    }
    if (acres > field.acres + 0.01) {
      throw new TypeError(
        `field ${field.id} management-zone acres exceed field acres`,
      );
    }
    const prescriptions = boundedArray(
      field.prescriptions,
      `field ${field.id} prescriptions`,
    );
    const prescriptionIds = new Set<string>();
    for (const prescription of prescriptions) {
      assertPrescription(field.id, prescription, zoneIds, prescriptionIds);
      prescriptionIds.add(prescription.id);
    }
  }
}

/** Assert management zone. */
function assertManagementZone(
  fieldId: string,
  zone: ManagementZoneState,
  ids: ReadonlySet<string>,
): void {
  if (
    !nonEmpty(zone.id) ||
    ids.has(zone.id) ||
    (zone.name !== undefined && !nonEmpty(zone.name)) ||
    (zone.parentZoneId !== undefined && !nonEmpty(zone.parentZoneId)) ||
    !isPositiveFinite(zone.acres) ||
    (zone.soilClass !== undefined && !nonEmpty(zone.soilClass)) ||
    !optionalPercent(zone.slopePct) ||
    (zone.drainageClass !== undefined &&
      !DRAINAGE_CLASSES.has(zone.drainageClass)) ||
    !optionalNonNegative(zone.yieldPotentialPct, 200) ||
    (zone.cropId !== undefined && !nonEmpty(zone.cropId)) ||
    (zone.sampleCount !== undefined &&
      !isBoundedInteger(zone.sampleCount, 0, 1_000_000)) ||
    !optionalNonNegative(zone.phosphorusKgHa, 1_000_000) ||
    !optionalNonNegative(zone.potassiumKgHa, 1_000_000) ||
    (zone.ph !== undefined &&
      !(Number.isFinite(zone.ph) && zone.ph >= 0 && zone.ph <= 14)) ||
    !optionalPercent(zone.organicMatterPct)
  ) {
    throw new TypeError(
      `field ${fieldId} management zone ${zone.id} is invalid`,
    );
  }
}

/** Assert prescription. */
function assertPrescription(
  fieldId: string,
  prescription: ManagementPrescriptionState,
  zoneIds: ReadonlySet<string>,
  ids: ReadonlySet<string>,
): void {
  if (
    !nonEmpty(prescription.id) ||
    ids.has(prescription.id) ||
    !zoneIds.has(prescription.zoneId) ||
    !nonEmpty(prescription.productId) ||
    !isNonNegativeFinite(prescription.ratePerAcre) ||
    !nonEmpty(prescription.unit) ||
    !['planned', 'applied', 'failed'].includes(prescription.status) ||
    !optionalDate(prescription.appliedYearIndex, prescription.appliedDay) ||
    (prescription.status === 'applied' &&
      (prescription.appliedYearIndex === undefined ||
        prescription.appliedDay === undefined))
  ) {
    throw new TypeError(
      `field ${fieldId} prescription ${prescription.id} is invalid`,
    );
  }
}

/** Assert genetics. */
function assertGenetics(genetics: GeneticsState | undefined): void {
  if (genetics === undefined) return;
  const records = boundedArray(genetics.records, 'genetics.records');
  const ids = new Set<string>();
  for (const record of records) {
    assertGeneticsRecord(record, ids);
  }
  if (
    !optionalDate(genetics.lastSelectionYearIndex, genetics.lastSelectionDay)
  ) {
    throw new TypeError('genetics last-selection date is invalid');
  }
}

/** Assert genetics record. */
function assertGeneticsRecord(
  record: GeneticsRecordState,
  ids: Set<string>,
): void {
  if (
    !nonEmpty(record.id) ||
    ids.has(record.id) ||
    !nonEmpty(record.herdId) ||
    !nonEmpty(record.speciesId) ||
    (record.animalTag !== undefined && !nonEmpty(record.animalTag)) ||
    !GENETICS_ROLES.has(record.role) ||
    (record.sireId !== undefined && !nonEmpty(record.sireId)) ||
    (record.damId !== undefined && !nonEmpty(record.damId)) ||
    !optionalDate(record.bornYearIndex, record.bornDay) ||
    !optionalNumberRecord(record.epds, 64) ||
    !optionalUnitInterval(record.inbreedingCoefficient) ||
    !GENETICS_STATUSES.has(record.status)
  ) {
    throw new TypeError(`genetics record ${record.id} is invalid`);
  }
  // Register the id only after every field validates, so the set accumulates
  // the ids already seen and a later duplicate is actually detected.
  ids.add(record.id);
}

/** Assert ecosystem markets. */
function assertEcosystemMarkets(
  markets: EcosystemMarketState | undefined,
  state: FarmState,
): void {
  if (markets === undefined) return;
  const records = boundedArray(markets.records, 'ecosystemMarkets.records');
  const fieldIds = new Set(state.fields.map((field) => field.id));
  const ids = new Set<string>();
  for (const record of records) {
    assertEcosystemRecord(record, ids, fieldIds);
  }
  // At most one active claim per field-year: the tool guards enforce it and a
  // hand-built state must not be able to persist two live claims on the same
  // field-year (which would pay the same acre-year twice).
  const activeClaims = new Map<string, string>();
  for (const record of records) {
    if (
      record.fieldId === undefined ||
      (record.status !== 'pending' &&
        record.status !== 'enrolled' &&
        record.status !== 'verified')
    ) {
      continue;
    }
    const endYear = record.endsYearIndex ?? record.startedYearIndex;
    // A term that ends mid-year releases the field on its last day, so the
    // final partial year is not claimed for the whole season.
    const lastClaimedYear =
      record.endsDay !== undefined && record.endsDay < 365
        ? endYear - 1
        : endYear;
    for (
      let year = record.startedYearIndex;
      year <= lastClaimedYear;
      year += 1
    ) {
      const key = `${record.fieldId}:${year}`;
      const existing = activeClaims.get(key);
      if (existing !== undefined) {
        throw new TypeError(
          `ecosystem-market records ${existing} and ${record.id} both claim ${record.fieldId} year ${year}`,
        );
      }
      activeClaims.set(key, record.id);
    }
  }
  const sequence = markets.nextRecordSequence;
  if (sequence !== undefined) {
    const highest = records.reduce((max, record) => {
      const suffix = Number(record.id.slice(record.id.lastIndexOf('-') + 1));
      return Number.isSafeInteger(suffix) ? Math.max(max, suffix) : max;
    }, 0);
    if (!Number.isSafeInteger(sequence) || sequence < 0 || sequence < highest) {
      throw new TypeError(
        'ecosystemMarkets nextRecordSequence is behind record ids',
      );
    }
  }
  if (!optionalDate(markets.lastUpdateYearIndex, markets.lastUpdateDay)) {
    throw new TypeError('ecosystemMarkets last-update date is invalid');
  }
}

/** Assert ecosystem record. */
function assertEcosystemRecord(
  record: EcosystemMarketRecordState,
  ids: Set<string>,
  fieldIds: ReadonlySet<string>,
): void {
  if (!nonEmpty(record.id)) {
    throw new TypeError('ecosystem-market record id is invalid');
  }
  if (ids.has(record.id)) {
    throw new TypeError(`duplicate ecosystem-market record id ${record.id}`);
  }
  if (
    !nonEmpty(record.programId) ||
    (record.fieldId !== undefined && !fieldIds.has(record.fieldId)) ||
    (record.cropId !== undefined && !nonEmpty(record.cropId)) ||
    !nonEmpty(record.practice) ||
    !ECOSYSTEM_STATUSES.has(record.status) ||
    !isPositiveFinite(record.acres) ||
    !isYear(record.startedYearIndex) ||
    !isDay(record.startedDay) ||
    !optionalDate(record.endsYearIndex, record.endsDay) ||
    (record.endsYearIndex !== undefined &&
      record.endsDay !== undefined &&
      !dateAfterOrEqual(
        record.endsYearIndex,
        record.endsDay,
        record.startedYearIndex,
        record.startedDay,
      )) ||
    !optionalNonNegative(record.creditsIssued, 1_000_000_000) ||
    (record.creditUnit !== undefined && !nonEmpty(record.creditUnit)) ||
    !optionalNonNegative(record.registryFeeCents, Number.MAX_SAFE_INTEGER) ||
    !optionalPercent(record.measurementUncertaintyPct) ||
    !optionalNonNegative(record.permanenceYears, 1_000) ||
    !optionalDate(
      record.lastVerificationYearIndex,
      record.lastVerificationDay,
    ) ||
    (record.settlementQuoteCents !== undefined &&
      !isNonNegativeInteger(record.settlementQuoteCents)) ||
    (record.contractYears !== undefined &&
      !isBoundedInteger(record.contractYears, 1, 1_000)) ||
    (record.termYears !== undefined &&
      !isBoundedInteger(record.termYears, 1, 1_000)) ||
    (record.rejectionReason !== undefined &&
      (!nonEmpty(record.rejectionReason) ||
        record.rejectionReason.length > MAX_SHORT_TEXT)) ||
    (record.measurementAdvisory !== undefined &&
      typeof record.measurementAdvisory !== 'boolean') ||
    (record.settledYearIndex === undefined) !==
      (record.settledDay === undefined) ||
    (record.settledYearIndex !== undefined &&
      record.settledDay !== undefined &&
      (!isYear(record.settledYearIndex) ||
        !isDay(record.settledDay) ||
        record.settledYearIndex < record.startedYearIndex)) ||
    (record.note !== undefined && record.note.length > MAX_SHORT_TEXT)
  ) {
    throw new TypeError(`ecosystem-market record ${record.id} is invalid`);
  }
  ids.add(record.id);
}

/** Assert supply shocks. */
function assertSupplyShocks(
  shocks: SupplyShockState | undefined,
  state: FarmState,
): void {
  if (shocks === undefined) return;
  const records = boundedArray(shocks.records, 'supplyShocks.records');
  const ids = new Set<string>();
  for (const record of records) {
    assertSupplyShockRecord(record, ids, state);
  }
  if (!optionalDate(shocks.lastUpdateYearIndex, shocks.lastUpdateDay)) {
    throw new TypeError('supplyShocks last-update date is invalid');
  }
}

/** Assert supply shock record. */
function assertSupplyShockRecord(
  record: SupplyShockRecordState,
  ids: Set<string>,
  state: FarmState,
): void {
  if (
    !nonEmpty(record.id) ||
    ids.has(record.id) ||
    !nonEmpty(record.shockId) ||
    !SHOCK_CATEGORIES.has(record.category) ||
    !SHOCK_STATUSES.has(record.status) ||
    !isYear(record.startedYearIndex) ||
    !isDay(record.startedDay) ||
    !isYear(record.expiresYearIndex) ||
    !isDay(record.expiresDay) ||
    !dateAfterOrEqual(
      record.expiresYearIndex,
      record.expiresDay,
      record.startedYearIndex,
      record.startedDay,
    ) ||
    !unitInterval(record.severity) ||
    !optionalNonNegative(record.priceMultiplier, 100) ||
    !optionalPercent(record.rationingPct) ||
    !boundedStringArray(record.affectedProductIds, 64) ||
    !boundedStringArray(record.substitutes, 32) ||
    (record.status === 'active' &&
      (record.expiresYearIndex < state.clock.yearIndex ||
        (record.expiresYearIndex === state.clock.yearIndex &&
          record.expiresDay < state.clock.day)))
  ) {
    throw new TypeError(`supply-shock record ${record.id} is invalid`);
  }
  ids.add(record.id);
}

/** Assert chain audit. */
function assertChainAudit(audit: ChainAuditState | undefined): void {
  if (audit === undefined) return;
  const records = boundedArray(audit.records, 'chainAudit.records');
  const ids = new Set<string>();
  for (const record of records) {
    assertChainAuditRecord(record, ids);
  }
  if (!optionalDate(audit.lastAuditYearIndex, audit.lastAuditDay)) {
    throw new TypeError('chainAudit last-audit date is invalid');
  }
}

/** Assert chain audit record. */
function assertChainAuditRecord(
  record: ChainAuditRecordState,
  ids: Set<string>,
): void {
  if (
    !nonEmpty(record.id) ||
    ids.has(record.id) ||
    !nonEmpty(record.chainId) ||
    !nonEmpty(record.dutyId) ||
    !['complete', 'missing', 'waived'].includes(record.status) ||
    !isYear(record.yearIndex) ||
    !isDay(record.day) ||
    (record.evidenceTool !== undefined && !nonEmpty(record.evidenceTool)) ||
    (record.note !== undefined && record.note.length > MAX_SHORT_TEXT)
  ) {
    throw new TypeError(`chain-audit record ${record.id} is invalid`);
  }
  ids.add(record.id);
}

function boundedArray<T>(
  value: readonly T[] | undefined,
  label: string,
): readonly T[] {
  if (value === undefined) return [];
  if (!Array.isArray(value) || value.length > MAX_ADVANCED_SYSTEM_ENTRIES) {
    throw new TypeError(`${label} must be a bounded array`);
  }
  return value;
}

/** Bounded string array. */
function boundedStringArray(
  value: readonly string[] | undefined,
  maxLength: number,
): boolean {
  return (
    value === undefined ||
    (Array.isArray(value) &&
      value.length <= maxLength &&
      value.every((entry) => nonEmpty(entry) && entry.length <= 200))
  );
}

/** Optional terms. */
function optionalTerms(
  terms: Readonly<Record<string, string | number | boolean>> | undefined,
): boolean {
  if (terms === undefined) return true;
  const entries = Object.entries(terms);
  if (entries.length > 32) return false;
  return entries.every(
    ([key, value]) =>
      nonEmpty(key) &&
      key.length <= 100 &&
      (typeof value === 'string'
        ? value.length <= 500
        : typeof value === 'number'
          ? Number.isFinite(value)
          : typeof value === 'boolean'),
  );
}

/** Optional number record. */
function optionalNumberRecord(
  record: Readonly<Record<string, number>> | undefined,
  maxEntries: number,
): boolean {
  if (record === undefined) return true;
  const entries = Object.entries(record);
  return (
    entries.length <= maxEntries &&
    entries.every(
      ([key, value]) =>
        nonEmpty(key) && key.length <= 100 && Number.isFinite(value),
    )
  );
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
    isYear(yearIndex) &&
    isDay(day)
  );
}

/** Date after or equal. */
function dateAfterOrEqual(
  laterYear: number | undefined,
  laterDay: number | undefined,
  earlierYear: number,
  earlierDay: number,
): boolean {
  if (laterYear === undefined || laterDay === undefined) return false;
  return (
    laterYear > earlierYear ||
    (laterYear === earlierYear && laterDay >= earlierDay)
  );
}

/** Non empty. */
function nonEmpty(value: string): boolean {
  return typeof value === 'string' && value.trim().length > 0;
}

/** Is year. */
function isYear(value: number): boolean {
  return Number.isSafeInteger(value) && value >= 0;
}

/** Is day. */
function isDay(value: number): boolean {
  return Number.isSafeInteger(value) && value >= 1 && value <= 365;
}

/** Is bounded integer. */
function isBoundedInteger(
  value: number,
  minimum: number,
  maximum: number,
): boolean {
  return Number.isSafeInteger(value) && value >= minimum && value <= maximum;
}

/** Is a bounded value representable in quarter-day ticks. */
function isBoundedQuarterDay(
  value: number,
  minimum: number,
  maximum: number,
): boolean {
  return (
    Number.isSafeInteger(value * 4) && value >= minimum && value <= maximum
  );
}

/** Is non negative integer. */
function isNonNegativeInteger(value: number): boolean {
  return Number.isSafeInteger(value) && value >= 0;
}

/** Is positive finite. */
function isPositiveFinite(value: number): boolean {
  return Number.isFinite(value) && value > 0;
}

/** Is non negative finite. */
function isNonNegativeFinite(value: number): boolean {
  return Number.isFinite(value) && value >= 0;
}

/** Unit interval. */
function unitInterval(value: number): boolean {
  return Number.isFinite(value) && value >= 0 && value <= 1;
}

/** Optional finite. */
function optionalFinite(value: number | undefined): boolean {
  return value === undefined || Number.isFinite(value);
}

/** Optional whole number: a persisted mark, P&L or base is an integer cent. */
function optionalInteger(value: number | undefined): boolean {
  return value === undefined || Number.isSafeInteger(value);
}

/** Optional boolean. */
function optionalBoolean(value: unknown): boolean {
  return value === undefined || typeof value === 'boolean';
}

/** Optional unit interval. */
function optionalUnitInterval(value: number | undefined): boolean {
  return value === undefined || unitInterval(value);
}

/** Optional percent. */
function optionalPercent(value: number | undefined): boolean {
  return (
    value === undefined ||
    (Number.isFinite(value) && value >= 0 && value <= 100)
  );
}

/** Optional non negative. */
function optionalNonNegative(
  value: number | undefined,
  maximum: number,
): boolean {
  return (
    value === undefined ||
    (Number.isFinite(value) && value >= 0 && value <= maximum)
  );
}
