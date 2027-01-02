/** Defines insurance policies and evaluates coverage, premiums, and insured losses. */
import { ToolInputError } from '../core/errors.ts';
import {
  RMA_CROP_PROFILES,
  RMA_DEADLINES,
  type RmaCoverageLevel,
  type RmaCropId,
  rmaClaimTimeliness,
  rmaDeadlineRunDay,
  rmaFinalPlantingDay,
  rmaHarvestPriceCentsPerBu,
  rmaPreventedPlantingFactor,
  rmaProducerPremiumCentsPerAcre,
} from './calibrated-finance.ts';
import { clockAtTick, type SimClock } from './clock.ts';
import { complianceFiledDay } from './compliance.ts';
import { COMPLIANCE_FILING_REQUIREMENTS } from './compliance-system.ts';
import {
  DISASTER_AID_NOTICE_DAYS,
  disasterRecoveryCapCents,
  disasterRecoveryKey,
  disasterRecoveryPaidCents,
  FORAGE_DISASTER_EVENTS,
  farmAcreageForAid,
} from './disaster-aid.ts';
import { isFlowerCropId } from './flower-contract.ts';
import { accountBalanceCents, postLedgerEntry } from './ledger.ts';
import { NON_BUSHEL_LOT_CODE } from './market-sale-paths.ts';
import { marketCrop } from './markets.ts';
import { filedAcreageFor, PROGRAM_DOC_FILED_PREFIX } from './programs.ts';
import type { FarmState, NoticeState } from './state/types.ts';

// @lat: [[compliance-trade#Compliance and trade integrity#Finance, certification and program authority]]
/**
 * Whether a crop policy is still in force for the named crop today.
 * Purpose: the `insurance_maintained` covenant must not be satisfied by a
 * lapsed, settled or wrong-crop policy. Owner: insurance domain; every input
 * is state-derived. Sync: the crop fallback matches `createInsurancePolicy`,
 * which stores `corn` for legacy policies without an explicit cropId.
 */
export function cropPolicyActiveFor(
  state: FarmState,
  cropId?: string,
): boolean {
  const policies = state.insurance?.policies ?? [];
  const activePolicies = policies.filter(
    (policy) =>
      cropPolicyCoversDay(policy, state.clock.yearIndex, state.clock.day) &&
      policy.settledYear !== state.clock.yearIndex &&
      (state.clock.day <= policy.premiumDueDay ||
        policy.premiumBilledYearIndex === state.clock.yearIndex),
  );
  if (cropId === undefined) return activePolicies.length > 0;
  // Ornamental bunches have no RMA bushel policy. Purpose: a policy label
  // cannot make one insurable. Owner: insurance-engine. Sync: flower identity
  // comes from flower-contract; the shared rejection code is canonical.
  if (isFlowerCropId(cropId)) return false;
  return activePolicies.some((policy) => (policy.cropId ?? 'corn') === cropId);
}

/** RMA calendar deadlines in crop-year run days, converted from the Jan-based table. */
export const RMA_INSURANCE_DEADLINES = {
  salesClosingDay: rmaDeadlineRunDay(RMA_DEADLINES.salesClosingDay),
  acreageReportDay: rmaDeadlineRunDay(RMA_DEADLINES.acreageReportDay),
  premiumDueDay: rmaDeadlineRunDay(RMA_DEADLINES.premiumDueDay),
  dec10CutoffDay: rmaDeadlineRunDay(RMA_DEADLINES.dec10CutoffDay),
} as const;

/**
 * Discovery descriptor for the code-driven claims counterparty.
 * Purpose: gives status readers an explicit service identity instead of a bare
 * policy record. Owner: engine/insurance-engine.ts. Sync: expectedTools must
 * stay registered in the insurance tool group; standingNeutral records the
 * audit decision not to invent a cosmetic reputation effect.
 */
export const INSURANCE_ADJUSTER_SERVICE = {
  id: 'farmbench:insurance-adjuster',
  name: 'Insurance adjuster service',
  domain: 'insurance',
  namedAdjuster: {
    name: 'Dale Ringwald',
    contact: 'claims.adjusting@farmbench-insurance.example',
    serviceArea: 'Corn Belt insured crop counties',
    responseBandDays: { min: 1, max: 7 },
  },
  standingNeutral: true,
  expectedTools: [
    'enroll_insurance',
    'report_crop_loss',
    'claim_prevented_planting',
    'appeal_insurance_denial',
    'get_insurance_status',
    'get_non_crop_insurance',
    'enroll_non_crop_policy',
    'renew_non_crop_policy',
    'claim_non_crop_loss',
    'inspect_non_crop_policy',
  ],
  evidence: [
    'filed acreage report',
    'proof-of-loss program document',
    'recorded incident or active insured event',
  ],
} as const;

/** Crop events that can support a prevented-planting claim. */
export const PREVENTED_PLANTING_EVENT_IDS: readonly string[] = [
  'flood',
  'drought',
  'severe_drought',
  'frost',
  'hail',
  'cold_snap',
  'winter_storm',
  'blizzard',
  'storm',
  'derecho',
  'wind',
  'wildfire_smoke',
  'heat_wave',
  'heat_dome',
] as const;

/**
 * Natural events accepted as force majeure: the union of the prevented-planting and
 * forage-aid event sets. Read lazily to avoid an initialization cycle.
 */
export function insuranceForceMajeureEventIds(): readonly string[] {
  return [
    ...new Set([...PREVENTED_PLANTING_EVENT_IDS, ...FORAGE_DISASTER_EVENTS]),
  ];
}

// @lat: [[finance#Finance and capital#Final finance parity pass#Idempotent settlement and observation parity#Observation parity and insurance calendar]]
/**
 * What insurance and disaster aid treat as force majeure: the shared event authority
 * plus the gates the engine enforces, so the claim flow invents no copy.
 */
export function insuranceForceMajeurePolicy() {
  return {
    eventIds: insuranceForceMajeureEventIds(),
    qualifiesWhen:
      'a catalog event in eventIds is active on the claimed loss day for the current crop year',
    preventedPlanting: {
      eventIds: PREVENTED_PLANTING_EVENT_IDS,
      finalPlantingGate: true,
      claimCutoff: 'policy.dec10CutoffDay',
    },
    disasterAid: {
      eventIds: FORAGE_DISASTER_EVENTS,
      noticeDays: DISASTER_AID_NOTICE_DAYS,
    },
    hpai: {
      classification: 'engine_event',
      states: ['indemnity', 'blocked_sale'],
    },
  } as const;
}

/** Human-readable force-majeure policy derived from the engine event set. */
export function insuranceForceMajeurePolicyText(): string {
  const policy = insuranceForceMajeurePolicy();
  return [
    `Force majeure in insurance and disaster aid covers ${policy.eventIds.join(', ')}.`,
    `It qualifies when ${policy.qualifiesWhen}.`,
    `Prevented planting also requires the event to start by the policy final planting day and the claim to be filed by the policy's own Dec 10 cutoff; disaster aid requires a state-backed filing within ${policy.disasterAid.noticeDays} days of the loss.`,
    'HPAI draws and control zones stay engine events carrying indemnity and blocked-sale state; they are not a force-majeure waiver.',
  ].join(' ');
}

/**
 * What an accepted crop-insurance appeal restores: the window and the denied
 * indemnity paid only for a recorded denial with complete documents.
 */
export const INSURANCE_APPEAL_POLICY = {
  windowDays: 60,
  windowStarts: 'loss_day',
  restores: ['denied_indemnity'],
  doesNotRestore: [
    'policy_status',
    'coverage_year',
    'prevented_planting_acres',
    'non_crop_policy',
    'a_new_claim',
  ],
  requires: [
    'recorded_denial',
    'appeal_inside_window',
    'complete_claim_documents',
  ],
  paysAs: 'other_income',
} as const;

/** Human-readable appeal policy derived from INSURANCE_APPEAL_POLICY. */
export function insuranceAppealPolicyText(): string {
  return [
    `A crop-insurance appeal has ${INSURANCE_APPEAL_POLICY.windowDays} days from the loss day.`,
    `It restores only the ${INSURANCE_APPEAL_POLICY.restores.join(', ')} already denied on a recorded claim, paid as ${INSURANCE_APPEAL_POLICY.paysAs}.`,
    `It does not restore ${INSURANCE_APPEAL_POLICY.doesNotRestore.join(', ')}.`,
    `It requires ${INSURANCE_APPEAL_POLICY.requires.join(', ')}.`,
  ].join(' ');
}

/** Structured insurance policy terms. */
export interface InsurancePolicy {
  readonly policyId: string;
  readonly coverageLevel: number;
  readonly unitStructure: 'basic' | 'enterprise';
  readonly fields: readonly string[];
  readonly insuredAcres: number;
  readonly aph: number;
  readonly projectedPriceCents: number;
  readonly premiumCents: number;
  readonly subsidyPct: number;
  readonly salesClosingDay: number;
  readonly acreageReportDay: number;
  readonly premiumDueDay: number;
  readonly dec10CutoffDay?: number;
  /** Crop-specific final-planting day-of-year used by prevented-planting rules. */
  readonly finalPlantingDay?: number;
  /** Harvest-price basis used for indemnity replacement at settlement. */
  readonly harvestPriceCentsPerBu?: number;
  /** Insured crop; defaults to corn for legacy policies. */
  readonly cropId?: string;
  /** Year-end indemnity already paid on this policy (prevents double pay). */
  readonly settledYear?: number;
  readonly settledCents?: number;
  /** Crop year a loss was reported for the K4 claim workflow. */
  readonly claimYearIndex?: number;
  /** Loss day the agent is reporting (1..365 of the claim year). */
  readonly claimLossDay?: number;
  /** Day the loss was reported (1..365 of the claim year). */
  readonly claimReportedDay?: number;
  /** Whether the report arrived inside the 72-hour notice window. */
  readonly claimNoticeMet?: boolean;
  /** RMA timeliness outcome for the reported loss. */
  readonly claimTimelinessReason?: string;
  /** Adjuster hold clears on this crop-year day; settlement waits for it. */
  readonly adjusterHoldUntilDay?: number;
  /** Whether claim documents were complete when the loss was reported. */
  readonly claimDocumentsComplete?: boolean;
  /** Cancelled policies cannot accept reports or settle an indemnity. */
  readonly status?: 'active' | 'cancelled';
  /** Crop year this policy was enrolled or renewed for. */
  readonly coverageYearIndex?: number;
  /** First day this crop-year's coverage is effective. */
  readonly coverageStartDay?: number;
  /** Crop year for which the premium due day was already billed. */
  readonly premiumBilledYearIndex?: number;
  /** Crop years of harvest history averaged into `aph`, when derived. */
  readonly aphHistoryYears?: number;
}

/** True when a policy's persisted status and effective day cover this date. */
export function cropPolicyCoversDay(
  policy: InsurancePolicy,
  yearIndex: number,
  day: number,
): boolean {
  return (
    policy.status !== 'cancelled' &&
    (policy.coverageYearIndex === undefined ||
      policy.coverageYearIndex === yearIndex) &&
    (policy.coverageStartDay === undefined || day >= policy.coverageStartDay)
  );
}

/** Calendar deadline fields a persisted crop policy owns. */
export type InsurancePolicyDeadlineField =
  | 'salesClosingDay'
  | 'acreageReportDay'
  | 'premiumDueDay'
  | 'dec10CutoffDay';

/**
 * Reads one deadline from the persisted policy record.
 * Purpose: the policy is the only authority for its own calendar. A missing
 * optional field returns null instead of borrowing a current catalog date the
 * policy was never enrolled under. Owner: insurance-engine. Sync:
 * `createInsurancePolicy` writes every supplied deadline onto the record.
 */
export function policyDeadlineDay(
  policy: InsurancePolicy,
  field: InsurancePolicyDeadlineField,
): number | null {
  const value = policy[field];
  return typeof value === 'number' && Number.isSafeInteger(value)
    ? value
    : null;
}

// @lat: [[information-programs#Information, programs, and insurance#Insurance]]
/** Creates an insurance policy from the selected coverage and premium terms. */
export function createInsurancePolicy(input: {
  policyId: string;
  coverageLevel: number;
  unitStructure: 'basic' | 'enterprise';
  fields: readonly string[];
  insuredAcres: number;
  aph: number;
  projectedPriceCents: number;
  subsidyPct: number;
  premiumRate: number;
  cropId?: string;
  premiumCents?: number;
  deadlines?: {
    readonly salesClosingDay: number;
    readonly acreageReportDay: number;
    readonly premiumDueDay: number;
    readonly dec10CutoffDay?: number;
  };
}): InsurancePolicy {
  if (input.cropId !== undefined && isFlowerCropId(input.cropId)) {
    throw new ToolInputError(
      `${NON_BUSHEL_LOT_CODE}: ${input.cropId} is a bunch crop with no bushel insurance program`,
    );
  }
  const liability =
    input.aph *
    input.coverageLevel *
    (input.projectedPriceCents / 100) *
    input.insuredAcres;
  const premiumCents =
    input.premiumCents ?? Math.round(liability * input.premiumRate * 100);
  // The policy record stores crop-year run days: the Jan-based RMA table is
  // converted once by RMA_INSURANCE_DEADLINES, and an explicit caller override
  // is already expected in run days.
  const deadlines = input.deadlines ?? RMA_INSURANCE_DEADLINES;
  const calibratedCrop =
    input.cropId !== undefined && Object.hasOwn(RMA_CROP_PROFILES, input.cropId)
      ? (input.cropId as RmaCropId)
      : undefined;
  return {
    policyId: input.policyId,
    coverageLevel: input.coverageLevel,
    unitStructure: input.unitStructure,
    fields: input.fields,
    insuredAcres: input.insuredAcres,
    aph: input.aph,
    projectedPriceCents: input.projectedPriceCents,
    premiumCents,
    subsidyPct: input.subsidyPct,
    salesClosingDay: deadlines.salesClosingDay,
    acreageReportDay: deadlines.acreageReportDay,
    premiumDueDay: deadlines.premiumDueDay,
    ...(deadlines.dec10CutoffDay === undefined
      ? {}
      : { dec10CutoffDay: deadlines.dec10CutoffDay }),
    ...(calibratedCrop === undefined
      ? {}
      : {
          finalPlantingDay: rmaFinalPlantingDay(calibratedCrop),
          harvestPriceCentsPerBu: rmaHarvestPriceCentsPerBu(calibratedCrop),
        }),
    ...(input.cropId === undefined ? {} : { cropId: input.cropId }),
  };
}

/** Catalog enterprise-unit premium for insured acres at the chosen coverage. */
export function rmaInsurancePremiumCents(
  crop: RmaCropId,
  coverage: RmaCoverageLevel,
  acres: number,
): number {
  if (!Number.isFinite(acres) || acres < 0) {
    throw new RangeError('insured acres must be finite and non-negative');
  }
  return Math.round(rmaProducerPremiumCentsPerAcre(crop, coverage) * acres);
}

/** Guarantee per insured acre in whole cents, derived from policy terms. */
export function insuranceGuaranteeCentsPerAcre(
  policy: InsurancePolicy,
): number {
  return Math.round(
    policy.aph * policy.coverageLevel * policy.projectedPriceCents,
  );
}

/** Calculates the insurance indemnity owed for a covered loss. */
export function indemnityCents(
  guaranteedYield: number,
  actualYield: number,
  priceCents: number,
  acres: number,
): number {
  const shortfall = Math.max(0, guaranteedYield - actualYield);
  return Math.round(shortfall * priceCents * acres);
}

/**
 * Acres planted to `cropId` in `yearIndex`, derived from persisted evidence.
 * Purpose: a failed stand can be terminated before harvest, which clears
 * `field.cropStand`; a surviving stand is therefore not planting proof. Harvest
 * summaries, harvest rows, live stands and completed planting work orders all
 * count once per field, and `fieldIds` narrows the measure to an insured
 * policy's fields. Owner: insurance-engine. Sync: the settlement fraud gate
 * and `insuredUnitYield` read the same evidence.
 */
export function plantedAcresForCrop(
  state: FarmState,
  cropId: string,
  yearIndex: number,
  fieldIds?: ReadonlySet<string>,
): number {
  const scoped = fieldIds !== undefined && fieldIds.size > 0 ? fieldIds : null;
  const summaryAcres = new Map<string, number>();
  for (const summary of state.harvestSummaries ?? []) {
    if (summary.cropId !== cropId || summary.yearIndex !== yearIndex) continue;
    if (scoped !== null && !scoped.has(summary.fieldId)) continue;
    summaryAcres.set(
      summary.fieldId,
      (summaryAcres.get(summary.fieldId) ?? 0) + summary.acres,
    );
  }
  const fieldAcres = new Map(
    state.fields.map((field) => [field.id, field.acres]),
  );
  const plantedFields = new Set<string>(summaryAcres.keys());
  for (const field of state.fields) {
    if (scoped !== null && !scoped.has(field.id)) continue;
    if (
      field.cropStand?.cropId === cropId &&
      field.cropStand.plantingYear === yearIndex
    ) {
      plantedFields.add(field.id);
    }
  }
  for (const order of state.workOrders ?? []) {
    if (order.status !== 'complete') continue;
    const effect = order.effectData;
    if (effect?.kind !== 'plant_crop' || effect.cropId !== cropId) continue;
    if (scoped !== null && !scoped.has(order.fieldId)) continue;
    // A planting order is booked in the crop year its stand is planted; the
    // order carries only its creation tick, so derive the year from it.
    if (clockAtTick(order.createdTick).yearIndex !== yearIndex) continue;
    plantedFields.add(order.fieldId);
  }
  let acres = 0;
  for (const fieldId of plantedFields) {
    acres += summaryAcres.get(fieldId) ?? fieldAcres.get(fieldId) ?? 0;
  }
  let fieldlessAcres = 0;
  for (const entry of state.harvestLog ?? []) {
    if (entry.cropId !== cropId || entry.yearIndex !== yearIndex) continue;
    if (entry.fieldId !== undefined) {
      if (scoped !== null && !scoped.has(entry.fieldId)) continue;
      if (plantedFields.has(entry.fieldId)) continue;
      plantedFields.add(entry.fieldId);
      acres += entry.acres;
    } else {
      fieldlessAcres += entry.acres;
    }
  }
  if (plantedFields.size === 0) acres += fieldlessAcres;
  return acres;
}

/**
 * Measured yield the policy indemnifies against. Purpose: RMA measures
 * production on the insured unit, so a policy bound to named fields averages
 * only those fields' harvest and stands instead of the whole farm's crop.
 * Owner: insurance-engine. Sync: harvest summaries carry the per-field
 * attribution legacy `harvestLog` rows lack; a policy with no field set keeps
 * the farm-wide measure. `yearIndex` defaults to the clock year for direct
 * callers, while year-end settlement passes the completed crop year explicitly.
 */
function insuredUnitYield(
  state: FarmState,
  policy: InsurancePolicy,
  yearIndex = state.clock.yearIndex,
): number {
  const cropId = policy.cropId ?? 'corn';
  const policyFields = new Set(policy.fields ?? []);
  const scopedToFields = policyFields.size > 0;
  let harvestedBu = 0;
  const summaries = (state.harvestSummaries ?? []).filter(
    (entry) => entry.cropId === cropId && entry.yearIndex === yearIndex,
  );
  if (summaries.length > 0) {
    for (const summary of summaries) {
      if (scopedToFields && !policyFields.has(summary.fieldId)) continue;
      harvestedBu += summary.bushels;
    }
  } else {
    const logEntries = (state.harvestLog ?? []).filter(
      (entry) => entry.cropId === cropId && entry.yearIndex === yearIndex,
    );
    const anyFieldIds = logEntries.some((entry) => entry.fieldId !== undefined);
    for (const entry of logEntries) {
      if (
        scopedToFields &&
        anyFieldIds &&
        (entry.fieldId === undefined || !policyFields.has(entry.fieldId))
      ) {
        continue;
      }
      harvestedBu += entry.bushels;
    }
  }
  const plantedAcres = plantedAcresForCrop(
    state,
    cropId,
    yearIndex,
    scopedToFields ? policyFields : undefined,
  );
  return plantedAcres > 0 ? harvestedBu / plantedAcres : 0;
}

export function indemnityCentsFromPolicy(
  state: FarmState,
  policy: InsurancePolicy,
  yearIndex = state.clock.yearIndex,
): number {
  const cropId = policy.cropId ?? 'corn';
  const actualBuPerAcre = insuredUnitYield(state, policy, yearIndex);
  const priceCentsPerBu =
    policy.harvestPriceCentsPerBu ??
    (Object.hasOwn(RMA_CROP_PROFILES, cropId)
      ? rmaHarvestPriceCentsPerBu(cropId as RmaCropId)
      : policy.projectedPriceCents);
  // Prevented-planting acres already collected a separate indemnity for
  // staying unplanted, so they cannot also collect a crop-loss indemnity in
  // the same crop year (F16-05 / CIE-04). The persisted `pp_claimed:` marker
  // is the authority; it never comes from a caller argument.
  const preventedAcres = preventedPlantingEncumbranceAcresForCrop(
    state,
    cropId,
    yearIndex,
  );
  const indemnityAcres = Math.max(0, policy.insuredAcres - preventedAcres);
  return indemnityCents(
    policy.aph * policy.coverageLevel,
    actualBuPerAcre,
    priceCentsPerBu,
    indemnityAcres,
  );
}

/** Calculates the planting loss attributable to an insured event. */
export function preventedPlantingCents(
  acres: number,
  guaranteeCentsPerAcre: number,
  factor = 0.55,
): number {
  return Math.round(acres * guaranteeCentsPerAcre * factor);
}

/** Prevented-planting indemnity using the calibrated crop factor (55/60%). */
export function preventedPlantingCentsForCrop(
  acres: number,
  guaranteeCentsPerAcre: number,
  crop: RmaCropId,
): number {
  return preventedPlantingCents(
    acres,
    guaranteeCentsPerAcre,
    rmaPreventedPlantingFactor(crop),
  );
}

// @lat: [[enterprise-economics#Enterprise economics#Upkeep, insurance, and lending]]
/** Published APH history window: 4-10 crop years averaged into the yield. */
export const APH_MINIMUM_YEARS = 4;
export const APH_MAXIMUM_YEARS = 10;

/** Approved actual production history from the most recent 4-10 crop years. */
export function aphYieldFromHistory(
  yields: readonly number[],
  options: {
    readonly minimumYears?: number;
    readonly maximumYears?: number;
    readonly replacementYield?: number;
  } = {},
): number {
  const minimumYears = options.minimumYears ?? APH_MINIMUM_YEARS;
  const maximumYears = options.maximumYears ?? APH_MAXIMUM_YEARS;
  if (!Number.isInteger(minimumYears) || minimumYears < 1) {
    throw new RangeError('minimum APH years must be a positive integer');
  }
  if (!Number.isInteger(maximumYears) || maximumYears < minimumYears) {
    throw new RangeError('maximum APH years must be at least the minimum');
  }
  if (yields.some((value) => !Number.isFinite(value) || value < 0)) {
    throw new RangeError('APH yields must be finite and non-negative');
  }
  const recent = yields.slice(-maximumYears);
  if (recent.length === 0) {
    if (options.replacementYield === undefined) {
      throw new RangeError(
        'APH history is empty and no replacement yield was supplied',
      );
    }
    return options.replacementYield;
  }
  const filled = [...recent];
  while (filled.length < minimumYears) {
    filled.push(options.replacementYield ?? recent[recent.length - 1] ?? 0);
  }
  return (
    Math.round(
      (filled.reduce((total, value) => total + value, 0) / filled.length) *
        1000,
    ) / 1000
  );
}

/**
 * Per-year actual yield from harvest history recorded before `yearIndex`.
 * Purpose: APH must come from past production, never from the current crop
 * year or a caller argument. Owner: insurance-engine. Sync: reads the same
 * `harvestLog` records `indemnityCentsFromPolicy` treats as harvested acres.
 */
export function harvestYieldsBefore(
  state: FarmState,
  cropId: string,
  yearIndex: number,
  options: { readonly maxYieldBuPerAcre?: number } = {},
): number[] {
  const totalsByYear = new Map<number, { bushels: number; acres: number }>();
  for (const entry of state.harvestLog ?? []) {
    if (entry.cropId !== cropId || entry.yearIndex >= yearIndex) continue;
    if (!Number.isFinite(entry.acres) || entry.acres <= 0) continue;
    if (!Number.isFinite(entry.bushels) || entry.bushels < 0) continue;
    const totals = totalsByYear.get(entry.yearIndex) ?? {
      bushels: 0,
      acres: 0,
    };
    totalsByYear.set(entry.yearIndex, {
      bushels: totals.bushels + entry.bushels,
      acres: totals.acres + entry.acres,
    });
  }
  return [...totalsByYear.entries()]
    .sort(([left], [right]) => left - right)
    .map(([, totals]) => {
      const actualYield = totals.bushels / totals.acres;
      const ceiling = options.maxYieldBuPerAcre;
      if (ceiling === undefined || !Number.isFinite(ceiling) || ceiling <= 0) {
        return actualYield;
      }
      // A single outlier harvest cannot inflate a future APH above the crop's
      // catalog yield ceiling (the same ceiling harvest settlement enforces).
      return Math.min(actualYield, ceiling);
    });
}

// @lat: [[enterprise-economics#Enterprise economics]]
/** Subsidised premium paid by the producer after the federal share. */
export function insuranceSubsidyCents(
  grossPremiumCents: number,
  subsidyPct: number,
): number {
  if (!Number.isSafeInteger(grossPremiumCents) || grossPremiumCents < 0) {
    throw new RangeError('gross premium must be non-negative whole cents');
  }
  if (!Number.isFinite(subsidyPct) || subsidyPct < 0 || subsidyPct > 1) {
    throw new RangeError('subsidy share must be in [0, 1]');
  }
  return Math.max(0, Math.round(grossPremiumCents * (1 - subsidyPct)));
}

/** Named insurance appeal reason variant used across insurance engine. */
export type InsuranceAppealReason =
  | 'accepted'
  | 'late'
  | 'insufficient_evidence'
  | 'not_denied';

/** Structured insurance appeal result exchanged between insurance engine callers. */
export interface InsuranceAppealResult {
  readonly overturned: boolean;
  readonly paidCents: number;
  readonly deadlineDay: number;
  readonly reason: InsuranceAppealReason;
  readonly denialDay?: number;
}

/** Scheduled-item kind for a pending prevented-planting settlement. */
export const PREVENTED_PLANTING_KIND = 'prevented_planting_payment';

/**
 * Per-pass dedupe key for one prevented-planting item: the item id minus the
 * trailing filing day, matching the persisted claim identity so it pays at most once.
 */
export function preventedPlantingDedupeKey(itemId: string): string | null {
  if (!itemId.startsWith('PP-')) return null;
  const parts = itemId.split('-');
  if (parts.length < 5) return null;
  const day = Number(parts[parts.length - 1]);
  const year = Number(parts[parts.length - 2]);
  if (
    !Number.isSafeInteger(day) ||
    day < 1 ||
    day > 365 ||
    !Number.isSafeInteger(year) ||
    year < 0
  ) {
    return null;
  }
  return parts.slice(1, -1).join('-');
}

/**
 * Splits a prevented-planting dedupe key (`<policy>-<event>-<year>`) into its
 * identity parts. Purpose: hyphenated policy ids (the normal `POL-1` form)
 * cannot be recovered by splitting on the first hyphen, so the closed event-id
 * list anchors the split to the trailing event token. Owner: insurance-engine.
 * Sync: `preventedPlantingDedupeKey` builds this exact key shape.
 */
export function preventedPlantingDedupeKeyParts(dedupeKey: string):
  | {
      readonly policyId: string;
      readonly eventId: string;
      readonly yearIndex: number;
    }
  | undefined {
  for (const eventId of PREVENTED_PLANTING_EVENT_IDS) {
    const suffix = `-${encodeURIComponent(eventId)}-`;
    const anchor = dedupeKey.lastIndexOf(suffix);
    if (anchor <= 0) continue;
    const yearText = dedupeKey.slice(anchor + suffix.length);
    const yearIndex = Number(yearText);
    if (!Number.isSafeInteger(yearIndex) || yearIndex < 0) continue;
    const encodedPolicy = dedupeKey.slice(0, anchor);
    if (encodedPolicy.length === 0) continue;
    return {
      policyId: decodeURIComponent(encodedPolicy),
      eventId,
      yearIndex,
    };
  }
  return undefined;
}

/**
 * Funds marker key for one paid prevented-planting item per claim identity, so a
 * re-filed duplicate cannot pay on a later tick; stamped with the indemnity posting.
 */
export function preventedPlantingPaidKey(dedupeKey: string): string {
  if (dedupeKey.length === 0) {
    throw new RangeError('prevented-planting dedupe key must not be empty');
  }
  return `pp_paid:${dedupeKey}`;
}

// @lat: [[scheduler#Work scheduling#Contractor service contracts]]
/**
 * Funds marker key for one consumed prevented-planting event per policy year.
 * Purpose: stops a multi-day qualifying event from paying a full indemnity on
 * every day the scheduled item is settled and removed. Owner: engine.
 * Sync: must use the same policy/event/year identity as the claim handler.
 */
export function preventedPlantingClaimKey(
  policyId: string,
  eventId: string,
  yearIndex: number,
): string {
  return `pp_claim:${encodeURIComponent(policyId)}:${encodeURIComponent(eventId)}:${yearIndex}`;
}

/**
 * Per-claim funds key for the acres a claim consumed: a stand or harvest recorded
 * after filing drops the item instead of minting an indemnity.
 */
export function preventedPlantingAcresKey(dedupeKey: string): string {
  if (dedupeKey.length === 0) {
    throw new RangeError('prevented-planting dedupe key must not be empty');
  }
  return `pp_acres:${dedupeKey}`;
}

/**
 * Funds key for prevented-planting acres consumed on one crop-year pool: one
 * coverage per crop year, shared by every event and policy on the same acreage report.
 */
export function preventedPlantingCumulativeKey(
  crop: string,
  yearIndex: number,
): string {
  if (crop.length === 0) {
    throw new RangeError('prevented-planting crop must not be empty');
  }
  return `pp_claimed:${encodeURIComponent(crop)}:${yearIndex}`;
}

/**
 * Funds key marking one field encumbered by a prevented-planting claim in a
 * crop year. Purpose: prevented planting is field-scoped so planting/harvest
 * of an unencumbered field is not blocked by a claim on another field
 * (F-RF-04). Owner: engine. Sync: the claim handler writes the same key.
 */
export function preventedPlantingFieldKey(
  crop: string,
  yearIndex: number,
  fieldId: string,
): string {
  if (crop.length === 0) {
    throw new RangeError('prevented-planting crop must not be empty');
  }
  if (fieldId.length === 0) {
    throw new RangeError('prevented-planting field id must not be empty');
  }
  return `pp_field:${encodeURIComponent(crop)}:${yearIndex}:${encodeURIComponent(fieldId)}`;
}

/** True when any per-field prevented-planting marker exists for the crop year. */
function preventedPlantingHasFieldMarkers(
  state: FarmState,
  crop: string,
  yearIndex: number,
): boolean {
  const prefix = `pp_field:${encodeURIComponent(crop)}:${yearIndex}:`;
  return Object.keys(state.programsState?.funds ?? {}).some((key) =>
    key.startsWith(prefix),
  );
}

/**
 * Prevented-planting acres encumbering one crop year. A crop that collected an
 * indemnity for staying unplanted cannot also be planted or harvested in the
 * same crop year; the marker is additive state, never a caller input.
 * When `fieldId` is supplied, a per-field marker scopes the encumbrance to the
 * fields actually claimed; legacy crop-wide markers still apply farm-wide.
 */
export function preventedPlantingEncumbranceAcresForCrop(
  state: FarmState,
  crop: string,
  yearIndex: number,
  fieldId?: string,
): number {
  const funds = state.programsState?.funds ?? {};
  if (fieldId !== undefined) {
    const fieldAcres =
      funds[preventedPlantingFieldKey(crop, yearIndex, fieldId)];
    if (
      typeof fieldAcres === 'number' &&
      Number.isFinite(fieldAcres) &&
      fieldAcres > 0
    ) {
      return fieldAcres;
    }
    if (preventedPlantingHasFieldMarkers(state, crop, yearIndex)) return 0;
  }
  const acres = funds[preventedPlantingCumulativeKey(crop, yearIndex)];
  return typeof acres === 'number' && Number.isFinite(acres) && acres > 0
    ? acres
    : 0;
}

/**
 * Funds key for the prevented-planting acres already consumed on one policy
 * in one crop year.
 * Purpose: a single policy must not pay several events up to the filed
 * acreage when its own insured acreage is smaller. Owner: engine. Sync: keyed
 * by the same encoded policy id as `preventedPlantingClaimKey`.
 */
export function preventedPlantingPolicyAcresKey(
  policyId: string,
  yearIndex: number,
): string {
  if (policyId.length === 0) {
    throw new RangeError('prevented-planting policy id must not be empty');
  }
  return `pp_policy:${encodeURIComponent(policyId)}:${yearIndex}`;
}

/**
 * Why the crop's acres no longer resolve to unplanted ground, or null. The same
 * gate runs at filing and settlement, so later planting or harvest drops the
 * indemnity. Stands only count when planted in the claimed crop year
 * (`plantingYear === yearIndex`), and `fieldIds` narrows the stand check to
 * the fields actually claimed (F-RF-04).
 */
export function preventedPlantingAcresBlock(
  state: FarmState,
  crop: string,
  yearIndex: number,
  fieldIds?: readonly string[],
): {
  readonly code: 'CROP_PLANTED' | 'CROP_HARVESTED';
  readonly acres: number;
} | null {
  const claimedFields =
    fieldIds === undefined || fieldIds.length === 0
      ? undefined
      : new Set(fieldIds);
  let standAcres = 0;
  for (const field of state.fields) {
    if (claimedFields !== undefined && !claimedFields.has(field.id)) continue;
    if (
      field.cropStand?.cropId === crop &&
      field.cropStand.plantingYear === yearIndex
    ) {
      standAcres += field.acres;
      continue;
    }
    // A zoned field keeps its stand on the zone records, not at field level,
    // so a whole-field stand check would miss a planted zoned field and let a
    // prevented-planting claim be filed over standing crop (CIE-06).
    for (const zone of field.zones ?? []) {
      if (
        zone.cropStand?.cropId === crop &&
        zone.cropStand.plantingYear === yearIndex
      ) {
        standAcres += zone.acres;
      }
    }
  }
  if (standAcres > 0) return { code: 'CROP_PLANTED', acres: standAcres };
  let harvestedAcres = 0;
  for (const entry of state.harvestLog ?? []) {
    if (entry.cropId === crop && entry.yearIndex === yearIndex) {
      harvestedAcres += entry.acres;
    }
  }
  if (harvestedAcres > 0) {
    return { code: 'CROP_HARVESTED', acres: harvestedAcres };
  }
  return null;
}

/**
 * Policy and event identity for one prevented-planting dedupe key, resolved
 * from the persisted claim marker the filing wrote. Purpose: settlement
 * re-checks the shared per-event recovery ceiling against the same event and
 * reads the same policy terms the filing used. Owner: insurance-engine. Sync:
 * the `pp_claim:<policy>:<event>:<year>` key shape matches the claim handler.
 */
function preventedPlantingClaimIdentityFor(
  state: FarmState,
  dedupeKey: string,
  yearIndex: number,
): { readonly policyId: string; readonly eventId: string } | undefined {
  const funds = state.programsState?.funds ?? {};
  for (const key of Object.keys(funds)) {
    if (!key.startsWith('pp_claim:')) continue;
    const [, encodedPolicy, encodedEvent, year] = key.split(':');
    if (
      encodedPolicy === undefined ||
      encodedEvent === undefined ||
      Number(year) !== yearIndex
    ) {
      continue;
    }
    if (dedupeKey === `${encodedPolicy}-${encodedEvent}-${yearIndex}`) {
      return {
        policyId: decodeURIComponent(encodedPolicy),
        eventId: decodeURIComponent(encodedEvent),
      };
    }
  }
  return undefined;
}

/** Settles due prevented-planting payments as other-income indemnity. */
export function settleDuePreventedPlanting(
  state: FarmState,
  clock: SimClock,
): FarmState {
  const due = state.scheduled.filter(
    (item) =>
      item.kind === PREVENTED_PLANTING_KIND &&
      (item.dueYearIndex ?? clock.yearIndex) === clock.yearIndex &&
      item.dueDay === clock.day &&
      (item.amountCents ?? 0) > 0,
  );
  if (due.length === 0) return state;
  let next = state;
  const paidClaimKeys = new Set<string>();
  for (const item of due) {
    const dedupeKey = preventedPlantingDedupeKey(item.id);
    const paidKey =
      dedupeKey === null ? null : preventedPlantingPaidKey(dedupeKey);
    const alreadyPaid =
      dedupeKey !== null &&
      (paidClaimKeys.has(dedupeKey) ||
        (paidKey !== null && (next.programsState?.funds?.[paidKey] ?? 0) > 0));
    if (alreadyPaid) {
      // Same policy/event/year already paid (this pass or a persisted earlier
      // posting): the claim key was consumed, so this replayed or re-filed
      // duplicate settles nothing. Drop it with a notice instead of paying a
      // second indemnity.
      next = {
        ...next,
        scheduled: next.scheduled.filter(
          (scheduledItem) => scheduledItem.id !== item.id,
        ),
        notices: [
          ...next.notices,
          {
            id: `NOTICE-PREVENTED-PLANTING-DUPLICATE-${item.id}`,
            day: clock.day,
            yearIndex: clock.yearIndex,
            phase: clock.phase,
            code: 'PREVENTED_PLANTING_DUPLICATE',
            message: `Duplicate prevented-planting settlement skipped: ${item.id}`,
          },
        ],
      };
      continue;
    }
    const crop = item.productId ?? 'corn';
    const blocked = preventedPlantingAcresBlock(
      next,
      crop,
      clock.yearIndex,
      item.fieldIds,
    );
    // The persisted claim is the acre marker written at filing. Re-read it so
    // a crafted item with no filed claim (or one whose acres were since
    // planted) settles nothing; legacy items without a marker fall back to the
    // scheduled quantity.
    const persistedAcres =
      dedupeKey === null
        ? item.quantity
        : (next.programsState?.funds?.[preventedPlantingAcresKey(dedupeKey)] ??
          item.quantity);
    // Re-check the acreage multiplier against real farmland at settlement. The
    // filing-time cap is not enough on its own: state can change and a crafted
    // or legacy claim marker must not mint an indemnity on acres the farm
    // never had. Fail closed and consume the item with a notice.
    const eligibleAcres = farmAcreageForAid(state);
    const overFarmAcres =
      persistedAcres !== undefined && persistedAcres > eligibleAcres;
    if (
      blocked !== null ||
      persistedAcres === undefined ||
      persistedAcres <= 0 ||
      overFarmAcres
    ) {
      const reason = overFarmAcres
        ? `${persistedAcres} claimed acres exceed the ${eligibleAcres} acres on the farm`
        : blocked === null
          ? 'no persisted claim for the acres'
          : blocked.code === 'CROP_PLANTED'
            ? `${blocked.acres} acres of ${crop} stand`
            : `${blocked.acres} harvested acres of ${crop}`;
      next = {
        ...next,
        scheduled: next.scheduled.filter(
          (scheduledItem) => scheduledItem.id !== item.id,
        ),
        notices: [
          ...next.notices,
          {
            id: `NOTICE-PREVENTED-PLANTING-UNPLANTED-${item.id}`,
            day: clock.day,
            yearIndex: clock.yearIndex,
            phase: clock.phase,
            code: overFarmAcres
              ? 'PREVENTED_PLANTING_ACRES_OVER_FARM'
              : blocked === null
                ? 'PREVENTED_PLANTING_CLAIM_MISSING'
                : 'PREVENTED_PLANTING_ACRES_PLANTED',
            message: `Prevented-planting indemnity dropped for ${item.id}: ${reason}`,
          },
        ],
      };
      continue;
    }
    const persistedIdentity =
      dedupeKey === null
        ? undefined
        : preventedPlantingClaimIdentityFor(next, dedupeKey, clock.yearIndex);
    const keyParts =
      dedupeKey === null
        ? undefined
        : preventedPlantingDedupeKeyParts(dedupeKey);
    const identity =
      item.policyId !== undefined && item.eventId !== undefined
        ? { policyId: item.policyId, eventId: item.eventId }
        : (persistedIdentity ??
          (keyParts !== undefined && keyParts.yearIndex === clock.yearIndex
            ? { policyId: keyParts.policyId, eventId: keyParts.eventId }
            : undefined));
    const policyId = identity?.policyId;
    const policy =
      policyId === undefined
        ? undefined
        : (next.insurance?.policies ?? []).find(
            (candidate) => candidate.policyId === policyId,
          );
    // The prevented-planting sweep runs after the crop settlement, so it must
    // re-check the same coverage-void and policy-status gates the crop
    // indemnity uses (CIE-05). A policy that never attached, was cancelled, is
    // outside its coverage window or already settled cannot pay a
    // prevented-planting indemnity.
    const coverageVoid = coverageVoidForFilings(
      next.programsState?.applications ?? [],
      clock.yearIndex,
    );
    if (
      policy === undefined ||
      coverageVoid.voided ||
      policy.status === 'cancelled' ||
      !cropPolicyCoversDay(policy, clock.yearIndex, clock.day) ||
      policy.settledYear === clock.yearIndex
    ) {
      const reason = coverageVoid.voided
        ? `coverage void for ${coverageVoid.reasons.join(', ')}`
        : policy === undefined
          ? 'policy not found'
          : policy.status === 'cancelled'
            ? 'policy cancelled'
            : !cropPolicyCoversDay(policy, clock.yearIndex, clock.day)
              ? 'policy not in force on the settlement day'
              : 'policy already settled for this crop year';
      next = {
        ...next,
        scheduled: next.scheduled.filter(
          (scheduledItem) => scheduledItem.id !== item.id,
        ),
        notices: [
          ...next.notices,
          {
            id: `NOTICE-PREVENTED-PLANTING-VOID-${item.id}`,
            day: clock.day,
            yearIndex: clock.yearIndex,
            phase: clock.phase,
            code: 'PREVENTED_PLANTING_COVERAGE_VOID',
            message: `Prevented-planting indemnity dropped for ${item.id}: ${reason}`,
          },
        ],
      };
      continue;
    }
    if (dedupeKey !== null) {
      paidClaimKeys.add(dedupeKey);
    }
    let amountCents = item.amountCents ?? 0;
    const itemAmountCents = amountCents;
    let recoveryAdjustment:
      | {
          readonly recoveryKey: string;
          readonly bucketCents: number;
          readonly reservationInBucket: number;
          readonly payableCents: number;
        }
      | undefined;
    if (dedupeKey !== null) {
      // Recompute the indemnity from the persisted policy guarantee, the
      // calibrated prevented-planting factor and the claimed acres instead
      // of trusting the scheduled amount.
      if (Object.hasOwn(RMA_CROP_PROFILES, crop)) {
        amountCents = preventedPlantingCentsForCrop(
          persistedAcres,
          insuranceGuaranteeCentsPerAcre(policy),
          crop as RmaCropId,
        );
      }
      // Re-check the shared per-event recovery ceiling from live state. The
      // filing-time clamp is not enough on its own: an insurance settlement
      // or another claim can consume room before this item comes due.
      if (identity !== undefined) {
        const recoveryKey = disasterRecoveryKey(
          identity.eventId,
          undefined,
          clock.yearIndex,
        );
        const report = filedAcreageFor(
          next.programsState?.applications ?? [],
          clock.yearIndex,
          crop,
        );
        const policyFieldIds = (policy.fields ?? []).filter((id) =>
          next.fields.some((field) => field.id === id),
        );
        const fieldEligibleAcres =
          policyFieldIds.length > 0
            ? policyFieldIds.reduce(
                (total, id) =>
                  total +
                  Math.max(
                    0,
                    next.fields.find((field) => field.id === id)?.acres ?? 0,
                  ),
                0,
              )
            : farmAcreageForAid(next);
        const maxClaimAcres = Math.min(
          report?.filedAcres ?? persistedAcres,
          policy?.insuredAcres ?? persistedAcres,
          farmAcreageForAid(next),
          fieldEligibleAcres,
        );
        const recoveryCapCents = disasterRecoveryCapCents(maxClaimAcres);
        const bucketRaw = next.programsState?.funds?.[recoveryKey] ?? 0;
        const bucketCents =
          Number.isFinite(bucketRaw) && bucketRaw > 0 ? bucketRaw : 0;
        // The filing wrote this claim's reserved indemnity into the bucket.
        // Exclude only that reservation so the room is the genuine pre-claim
        // headroom; a crafted item with no reservation gets no subtraction.
        const reservationInBucket = Math.min(bucketCents, itemAmountCents);
        const priorExcluding = Math.max(
          0,
          disasterRecoveryPaidCents(
            next,
            identity.eventId,
            undefined,
            clock.yearIndex,
          ) - reservationInBucket,
        );
        const remainingRecovery = Math.max(
          0,
          recoveryCapCents - priorExcluding,
        );
        const payableCents = Math.min(amountCents, remainingRecovery);
        if (payableCents <= 0) {
          const nextBucket = Math.max(0, bucketCents - reservationInBucket);
          next = {
            ...next,
            programsState: {
              applications: next.programsState?.applications ?? [],
              funds: {
                ...(next.programsState?.funds ?? {}),
                [recoveryKey]: nextBucket,
              },
            },
            scheduled: next.scheduled.filter(
              (scheduledItem) => scheduledItem.id !== item.id,
            ),
            notices: [
              ...next.notices,
              {
                id: `NOTICE-PREVENTED-PLANTING-RECOVERY-CAP-${item.id}`,
                day: clock.day,
                yearIndex: clock.yearIndex,
                phase: clock.phase,
                code: 'PREVENTED_PLANTING_RECOVERY_CAP',
                message: `Prevented-planting indemnity dropped for ${item.id}: shared recovery cap exhausted`,
              },
            ],
          };
          continue;
        }
        amountCents = payableCents;
        recoveryAdjustment = {
          recoveryKey,
          bucketCents,
          reservationInBucket,
          payableCents,
        };
      }
    }
    const ledger = postLedgerEntry(
      next.ledger,
      clock,
      `Prevented-planting indemnity: ${item.productId ?? item.id}`,
      [
        {
          accountId: 'cash',
          direction: 'debit',
          amountCents,
        },
        {
          accountId: 'other_income',
          direction: 'credit',
          amountCents,
        },
      ],
      `INSURANCE-PP:${item.id}`,
    );
    next = {
      ...next,
      ledger,
      finance: {
        ...next.finance,
        cashCents: accountBalanceCents(ledger, 'cash'),
      },
      scheduled: next.scheduled.filter(
        (scheduledItem) => scheduledItem.id !== item.id,
      ),
      notices: [
        ...next.notices,
        {
          id: `NOTICE-PREVENTED-PLANTING-${item.id}`,
          day: clock.day,
          yearIndex: clock.yearIndex,
          phase: clock.phase,
          code: 'PREVENTED_PLANTING_PAID',
          message: `Prevented-planting indemnity paid: ${amountCents}c`,
        },
      ],
    };
    if (recoveryAdjustment !== undefined) {
      // Reconcile the shared recovery marker with the amount actually paid:
      // the filing reserved one amount and settlement may pay less when room
      // shrank in the meantime.
      const nextBucket = Math.max(
        0,
        recoveryAdjustment.bucketCents -
          recoveryAdjustment.reservationInBucket +
          recoveryAdjustment.payableCents,
      );
      next = {
        ...next,
        programsState: {
          applications: next.programsState?.applications ?? [],
          funds: {
            ...(next.programsState?.funds ?? {}),
            [recoveryAdjustment.recoveryKey]: nextBucket,
          },
        },
      };
    }
    if (paidKey !== null) {
      // Stamp the paid marker with the posting so a later re-file for the
      // same policy/event/year is a no-op (completed-state guard).
      next = {
        ...next,
        programsState: {
          applications: next.programsState?.applications ?? [],
          funds: { ...next.programsState?.funds, [paidKey]: 1 },
        },
      };
    }
  }
  return next;
}

/** Reviews a denied claim appeal against the 60-day evidence window. */
export function insuranceAppealDecision(input: {
  readonly deniedCents: number;
  readonly denied: boolean;
  readonly lossDay: number;
  readonly appealDay: number;
  readonly evidenceComplete: boolean;
  readonly windowDays?: number;
  readonly denialDay?: number;
}): InsuranceAppealResult {
  if (!Number.isFinite(input.deniedCents) || input.deniedCents < 0) {
    throw new RangeError('denied claim amount must be non-negative');
  }
  const windowDays = input.windowDays ?? INSURANCE_APPEAL_POLICY.windowDays;
  const deadlineDay = input.lossDay + windowDays;
  const audit =
    input.denialDay === undefined ? {} : { denialDay: input.denialDay };
  if (!input.denied) {
    return {
      overturned: false,
      paidCents: 0,
      deadlineDay,
      reason: 'not_denied',
      ...audit,
    };
  }
  if (input.appealDay > deadlineDay) {
    return {
      overturned: false,
      paidCents: 0,
      deadlineDay,
      reason: 'late',
      ...audit,
    };
  }
  if (!input.evidenceComplete) {
    return {
      overturned: false,
      paidCents: 0,
      deadlineDay,
      reason: 'insufficient_evidence',
      ...audit,
    };
  }
  return {
    overturned: true,
    paidCents: Math.round(input.deniedCents),
    deadlineDay,
    reason: 'accepted',
    ...audit,
  };
}

/** Notice code marking an authoritative crop-claim denial. */
export const INSURANCE_CLAIM_DENIED_NOTICE_CODE = 'INSURANCE_CLAIM_DENIED';

/** Structured authoritative crop-claim denial exchanged with appeal callers. */
export interface InsuranceClaimDenial {
  readonly policyId: string;
  readonly claimId: string;
  readonly deniedCents: number;
  readonly lossDay: number;
  readonly yearIndex: number;
  readonly day: number;
  readonly reason: string;
}

/** Stable notice id for one recorded crop-claim denial. */
export function insuranceDenialNoticeId(denial: InsuranceClaimDenial): string {
  return [
    'NOTICE-INS-DENIAL',
    encodeURIComponent(denial.policyId),
    encodeURIComponent(denial.claimId),
    denial.yearIndex,
    denial.lossDay,
    denial.deniedCents,
    denial.day,
  ].join(':');
}

/** Builds the authoritative denial notice written when a claim is blocked. */
export function insuranceDenialNotice(
  denial: InsuranceClaimDenial,
  clock: SimClock,
): NoticeState {
  return {
    id: insuranceDenialNoticeId(denial),
    day: clock.day,
    yearIndex: clock.yearIndex,
    phase: clock.phase,
    code: INSURANCE_CLAIM_DENIED_NOTICE_CODE,
    message: `Insurance claim denied: ${denial.reason}`,
  };
}

/** Decodes a recorded denial notice, or null for an unrelated notice. */
function parseInsuranceDenialNotice(
  notice: NoticeState,
): InsuranceClaimDenial | null {
  if (notice.code !== INSURANCE_CLAIM_DENIED_NOTICE_CODE) return null;
  const parts = notice.id.split(':');
  if (parts.length !== 7 || parts[0] !== 'NOTICE-INS-DENIAL') return null;
  const policyId = decodeURIComponent(parts[1] ?? '');
  const claimId = decodeURIComponent(parts[2] ?? '');
  const [yearIndex, lossDay, deniedCents, day] = parts
    .slice(3)
    .map((part) => Number(part));
  if (
    policyId.length === 0 ||
    claimId.length === 0 ||
    !Number.isSafeInteger(yearIndex) ||
    (yearIndex ?? -1) < 0 ||
    !Number.isSafeInteger(lossDay) ||
    !Number.isSafeInteger(deniedCents) ||
    (deniedCents ?? -1) < 0 ||
    !Number.isSafeInteger(day)
  ) {
    return null;
  }
  return {
    policyId,
    claimId,
    deniedCents: deniedCents ?? 0,
    lossDay: lossDay ?? 0,
    yearIndex: yearIndex ?? 0,
    day: day ?? 0,
    reason: notice.message,
  };
}

/** Indemnity a settled policy would have paid, used as the denied amount. */
function deniedIndemnityForPolicy(
  state: FarmState,
  policy: InsurancePolicy,
  yearIndex: number,
): number {
  return indemnityCentsFromPolicy(state, policy, yearIndex);
}

/**
 * Resolves an authoritative denial for a policy/claim from run state.
 * Purpose: a denial is written on the final Night of a crop year, so the
 * appeal must still resolve it in the next crop year while the 60-day window
 * is open. Without an explicit year, the most recent recorded denial at or
 * before the current year is authoritative; the window gate still refuses a
 * stale appeal as `late`. Owner: insurance-engine. Sync: the appeal handler
 * supplies no fixed year so the year roll does not hide the prior denial.
 */
export function findInsuranceClaimDenial(
  state: FarmState,
  input: {
    readonly policyId: string;
    readonly claimId?: string;
    readonly yearIndex?: number;
  },
): InsuranceClaimDenial | null {
  const policy = (state.insurance?.policies ?? []).find(
    (candidate) => candidate.policyId === input.policyId,
  );
  if (policy === undefined) return null;
  const currentYear = state.clock.yearIndex;
  let latest: InsuranceClaimDenial | null = null;
  for (const notice of state.notices) {
    const denial = parseInsuranceDenialNotice(notice);
    if (denial === null || denial.policyId !== input.policyId) continue;
    if (input.claimId !== undefined && denial.claimId !== input.claimId) {
      continue;
    }
    if (input.yearIndex !== undefined) {
      if (denial.yearIndex !== input.yearIndex) continue;
    } else if (denial.yearIndex > currentYear) {
      continue;
    }
    if (
      latest === null ||
      denial.yearIndex * 365 + denial.day >= latest.yearIndex * 365 + latest.day
    ) {
      latest = denial;
    }
  }
  if (latest !== null) return latest;
  const yearIndex = input.yearIndex ?? policy.claimYearIndex;
  if (
    yearIndex === undefined ||
    yearIndex > currentYear ||
    policy.claimYearIndex !== yearIndex ||
    policy.claimLossDay === undefined
  ) {
    return null;
  }
  const blocked = state.notices.find(
    (notice) =>
      (notice.code === 'INSURANCE_CLAIM_BLOCKED' ||
        notice.code === 'INSURANCE_COVERAGE_VOID') &&
      notice.yearIndex === yearIndex &&
      notice.id.includes(input.policyId),
  );
  if (blocked === undefined) return null;
  return {
    policyId: policy.policyId,
    claimId: blocked.id,
    deniedCents: deniedIndemnityForPolicy(state, policy, yearIndex),
    lossDay: policy.claimLossDay,
    yearIndex,
    day: blocked.day,
    reason: blocked.code,
  };
}

/** True when a granted appeal already exists for this denial notice. */
export function insuranceAppealAlreadyGranted(
  notices: readonly NoticeState[],
  claimId: string,
): boolean {
  return notices.some(
    (notice) =>
      notice.code === 'INSURANCE_APPEAL_GRANTED' &&
      notice.id.includes(encodeURIComponent(claimId)),
  );
}

/** Crop-insurance notice window: a loss must be reported within 72 hours. */
export const CROP_CLAIM_NOTICE_DAYS = RMA_DEADLINES.noticeOfLossDays;

/** Provisional adjuster hold after a reported crop loss, in crop-year days. */
export const CROP_ADJUSTER_HOLD_DAYS = RMA_DEADLINES.adjusterHoldDays;

/** Structured crop-loss report exchanged between insurance claim callers. */
export interface CropLossReportInput {
  readonly lossDay: number;
  readonly reportedDay: number;
  readonly yearIndex?: number;
  readonly documentsComplete?: boolean;
}

/** Result of recording a crop-loss report on a policy. */
export interface CropLossReport {
  readonly noticeMet: boolean;
  readonly adjusterHoldUntilDay: number;
  readonly documentsComplete: boolean;
  readonly deadlineDay: number;
  readonly timelinessReason: string;
}

/**
 * Crop named by a canonical proof-of-loss document id, or null.
 * Purpose: an underscore-joined id such as `proof_of_loss_corn` is not a
 * document naming a crop, so it cannot self-attest a covered loss. Owner:
 * insurance-engine. Sync: accepts `proof_of_loss[:/]<crop>` and the legacy
 * `<crop>[:/]proof_of_loss` form persisted by older filings.
 */
export function proofOfLossCrop(document: string): string | null {
  const tokens = document.split(/[:/]/);
  const index = tokens.indexOf('proof_of_loss');
  if (index < 0) return null;
  const isCropToken = (token: string | undefined): token is string =>
    token !== undefined && /^[a-z][a-z0-9_]*$/.test(token);
  const after = tokens[index + 1];
  if (isCropToken(after)) return after;
  const before = index > 0 ? tokens[index - 1] : undefined;
  return isCropToken(before) ? before : null;
}

/**
 * Derives crop-claim document completeness from filed state: a current-year
 * acreage report plus a filed proof-of-loss/program document for the crop.
 * Caller attestations are never accepted as evidence.
 */
export function claimDocumentsFiledForCrop(
  state: FarmState,
  yearIndex: number,
  cropId: string,
): boolean {
  const applications = state.programsState?.applications ?? [];
  const crop = marketCrop(cropId);
  if (filedAcreageFor(applications, yearIndex, crop) === null) return false;
  return applications.some((entry) => {
    if (!entry.startsWith(PROGRAM_DOC_FILED_PREFIX)) return false;
    const document = entry.slice(PROGRAM_DOC_FILED_PREFIX.length);
    const documented = proofOfLossCrop(document);
    return (
      documented !== null && (documented === crop || documented === cropId)
    );
  });
}

/**
 * Which crop-claim documents are still missing for a crop-year: the named
 * piece the refusal must disclose so the agent knows which tool to call.
 */
export function missingCropClaimDocuments(
  state: FarmState,
  yearIndex: number,
  cropId: string,
): readonly ('acreage_report' | 'proof_of_loss')[] {
  const applications = state.programsState?.applications ?? [];
  const crop = marketCrop(cropId);
  const missing: ('acreage_report' | 'proof_of_loss')[] = [];
  if (filedAcreageFor(applications, yearIndex, crop) === null) {
    missing.push('acreage_report');
  }
  const proofOfLoss = applications.some((entry) => {
    if (!entry.startsWith(PROGRAM_DOC_FILED_PREFIX)) return false;
    const document = entry.slice(PROGRAM_DOC_FILED_PREFIX.length);
    const documented = proofOfLossCrop(document);
    return (
      documented !== null && (documented === crop || documented === cropId)
    );
  });
  if (!proofOfLoss) missing.push('proof_of_loss');
  return missing;
}

/**
 * Recorded evidence for a crop loss day: the earliest harvest record for the
 * crop in the year or the earliest qualifying natural event that could have
 * caused the loss. Purpose: a caller cannot push the 72-hour notice clock
 * later when the state already dates the loss. Owner: insurance-engine. Sync:
 * the same force-majeure event set the prevented-planting and disaster-aid
 * gates accept supplies event days; `harvestLog` supplies harvest days.
 */
export function recordedCropLossDay(
  state: FarmState,
  cropId: string,
  yearIndex: number,
): number | undefined {
  const days: number[] = [];
  for (const entry of state.harvestLog ?? []) {
    if (entry.yearIndex !== yearIndex || entry.cropId !== cropId) continue;
    if (Number.isSafeInteger(entry.day) && entry.day >= 1 && entry.day <= 365) {
      days.push(entry.day);
    }
  }
  const qualifyingEvents = new Set(insuranceForceMajeureEventIds());
  for (const event of state.events ?? []) {
    if (event.yearIndex !== yearIndex) continue;
    if (!qualifyingEvents.has(event.eventId)) continue;
    if (Number.isSafeInteger(event.day) && event.day >= 1 && event.day <= 365) {
      days.push(event.day);
    }
  }
  return days.length === 0 ? undefined : Math.min(...days);
}

const CROP_POLICY_CLAIM_MARKER_KEYS = [
  'settledYear',
  'settledCents',
  'claimYearIndex',
  'claimLossDay',
  'claimReportedDay',
  'claimNoticeMet',
  'claimTimelinessReason',
  'adjusterHoldUntilDay',
  'claimDocumentsComplete',
] as const;

/**
 * Clears a prior crop year's settlement and claim markers when coverage
 * renews. Purpose: a renewed policy is a new coverage year; leaving a paid
 * prior-year `settledCents` beside a new `claimYearIndex` breaks the
 * paid-claim invariant and blocks the second-year claim. Owner:
 * insurance-engine. Sync: callers that open a new coverage year use this so
 * the invariant stays a one-year rule.
 */
export function renewedCropPolicy(
  policy: InsurancePolicy,
  yearIndex: number,
  day: number,
): InsurancePolicy {
  const next: Record<string, unknown> = {
    ...policy,
    status: 'active',
    coverageYearIndex: yearIndex,
    coverageStartDay: day,
  };
  for (const key of CROP_POLICY_CLAIM_MARKER_KEYS) delete next[key];
  return next as unknown as InsurancePolicy;
}

/** Drops a prior-year settlement marker before a new loss report is recorded. */
function withoutPriorSettlement(policy: InsurancePolicy): InsurancePolicy {
  if (policy.settledYear === undefined && policy.settledCents === undefined) {
    return policy;
  }
  const next: Record<string, unknown> = { ...policy };
  delete next.settledYear;
  delete next.settledCents;
  return next as unknown as InsurancePolicy;
}

export function reportCropLossNotice(
  policy: InsurancePolicy,
  input: CropLossReportInput,
  yearIndex: number,
): InsurancePolicy {
  if (
    !Number.isSafeInteger(input.lossDay) ||
    input.lossDay < 1 ||
    input.lossDay > 365
  ) {
    throw new RangeError('loss day must be an integer from 1 to 365');
  }
  if (
    !Number.isSafeInteger(input.reportedDay) ||
    input.reportedDay < 1 ||
    input.reportedDay > 365
  ) {
    throw new RangeError('reported day must be an integer from 1 to 365');
  }
  if (input.reportedDay < input.lossDay) {
    throw new RangeError('a loss cannot be reported before it happens');
  }
  if (policy.settledYear === yearIndex) {
    throw new RangeError('a settled policy cannot accept a new loss report');
  }
  if (!cropPolicyCoversDay(policy, yearIndex, input.lossDay)) {
    throw new RangeError('loss occurred outside the policy coverage window');
  }
  const timeliness = rmaClaimTimeliness({
    lossDay: input.lossDay,
    reportedDay: input.reportedDay,
  });
  const noticeMet =
    timeliness.timely &&
    input.reportedDay - input.lossDay <= CROP_CLAIM_NOTICE_DAYS;
  const documentsComplete = input.documentsComplete === true;
  return {
    ...withoutPriorSettlement(policy),
    claimYearIndex: yearIndex,
    claimLossDay: input.lossDay,
    claimReportedDay: input.reportedDay,
    claimNoticeMet: noticeMet,
    adjusterHoldUntilDay: input.reportedDay + CROP_ADJUSTER_HOLD_DAYS,
    claimDocumentsComplete: documentsComplete,
    claimTimelinessReason: timeliness.reason,
  };
}

const CROP_CLAIM_BLOCK_REASONS = [
  'no_claim',
  'late_notice',
  'missing_documents',
  'late_notice_and_missing_documents',
  'adjuster_hold',
] as const;

/** Named crop-claim block reason variant used across insurance settlement. */
export type CropClaimBlockReason = (typeof CROP_CLAIM_BLOCK_REASONS)[number];

/** Result of checking whether a crop claim clears settlement. */
export interface CropClaimReadiness {
  readonly ready: boolean;
  readonly reason: CropClaimBlockReason | 'ready';
}

/** Checks the 72-hour notice, adjuster hold and document rules for a policy. */
export function cropClaimReadiness(
  policy: InsurancePolicy,
  yearIndex: number,
  day: number,
  documentsFiled?: boolean,
): CropClaimReadiness {
  if (
    !cropPolicyCoversDay(policy, yearIndex, policy.claimLossDay ?? day) ||
    policy.claimYearIndex !== yearIndex ||
    policy.claimLossDay === undefined ||
    policy.claimReportedDay === undefined
  ) {
    return { ready: false, reason: 'no_claim' };
  }
  const noticeMet = policy.claimNoticeMet === true;
  const documentsComplete =
    policy.claimDocumentsComplete === true && documentsFiled !== false;
  if (!noticeMet && !documentsComplete) {
    return { ready: false, reason: 'late_notice_and_missing_documents' };
  }
  if (!noticeMet) return { ready: false, reason: 'late_notice' };
  if (!documentsComplete) {
    return { ready: false, reason: 'missing_documents' };
  }
  if (
    policy.adjusterHoldUntilDay === undefined ||
    day < policy.adjusterHoldUntilDay
  ) {
    return { ready: false, reason: 'adjuster_hold' };
  }
  return { ready: true, reason: 'ready' };
}

/** Compliance filings whose absence or lateness voids crop coverage. */
export const COVERAGE_VOIDING_FILING_IDS = [
  'acreage_report',
  'insurance_sales_closing',
] as const;

/** Named compliance filing that voids coverage when missed or late. */
export type CoverageVoidingFilingId =
  (typeof COVERAGE_VOIDING_FILING_IDS)[number];

/** Coverage-void outcome derived from compliance filing records. */
export interface CoverageVoidOutcome {
  readonly voided: boolean;
  readonly reasons: readonly CoverageVoidingFilingId[];
}

/**
 * Resolves the `coverage_reduced_or_voided` outcome for the filings that carry
 * it, so settlement can withhold indemnity when coverage never attached.
 */
export function coverageVoidForFilings(
  applications: readonly string[],
  yearIndex?: number,
): CoverageVoidOutcome {
  const reasons: CoverageVoidingFilingId[] = [];
  for (const filingId of COVERAGE_VOIDING_FILING_IDS) {
    const requirement = COMPLIANCE_FILING_REQUIREMENTS.find(
      (candidate) => candidate.id === filingId,
    );
    if (requirement === undefined) continue;
    const filedDay = complianceFiledDay(applications, filingId, yearIndex);
    // The sales-closing filing must use the same authority as enrollment:
    // both read the run-day conversion of the Jan-based RMA deadline, so a
    // compliance due day on a different basis cannot silently void a policy.
    // Other voiding filings keep their compliance due day.
    const dueDay =
      filingId === 'insurance_sales_closing'
        ? RMA_INSURANCE_DEADLINES.salesClosingDay
        : requirement.dueDay;
    if (filedDay === null || (dueDay !== undefined && filedDay > dueDay)) {
      reasons.push(filingId);
    }
  }
  return { voided: reasons.length > 0, reasons };
}
