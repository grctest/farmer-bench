/** Calculates eligibility and payments for farm support programs and benefits. */
import {
  FSA_CALIBRATED_REFERENCE_CENTS,
  fsaNetPaymentCents,
  fsaSignupOpen,
} from './calibrated-finance.ts';
import { createMarketState, marketCrop, marketPrice } from './markets.ts';
import {
  type ArcBenchmarkValidation,
  acreageSpotCheck,
  arcPaymentCents,
  FSA_ACREAGE_SPOT_TOLERANCE_PCT,
  FSA_PLC_REFERENCE_CENTS,
  FSA_SPOT_CHECK_CODE,
  filedAcreageFor,
  fsaCropKey,
  fsaDocumentClosureReady,
  fsaElectionDayFor,
  fsaEligibilityForState,
  fsaPlantedAcresForCrop,
  fsaProgramYearIndexFor,
  plcPaymentCents,
  validateArcBenchmarkAgainstState,
} from './programs.ts';
import type { FarmState } from './state/types.ts';

/** Structured request for the state-derived FSA payment readout. */
export interface FsaPaymentReadoutInput {
  readonly crop: string;
  readonly spotCheck?: boolean;
  readonly yearIndex?: number;
}

/** State-derived FSA payment, sharing settlement's evidence and price tables. */
export interface FsaPaymentReadout {
  readonly yearIndex: number;
  readonly crop: string;
  readonly election: 'ARC' | 'PLC' | null;
  readonly enrolled: boolean;
  readonly eligible: boolean;
  readonly documentsComplete: boolean;
  readonly eligibilityReasons: ReturnType<
    typeof fsaEligibilityForState
  >['reasons'];
  readonly baseAcres: number;
  readonly plantedAcres: number;
  readonly plantedSource: 'standing' | 'field_history' | 'base_acres';
  readonly filedAcres: number | null;
  /** Payment yield (APH) per acre the programme uses for the crop. */
  readonly paymentYieldBuPerAcre: number;
  readonly referenceCentsPerUnit: number;
  readonly spotCentsPerUnit: number;
  readonly benchmarkCentsPerAcre: number;
  readonly arcBenchmarkValidation: ArcBenchmarkValidation;
  readonly signupWindowOpen: boolean;
  readonly enrolledDay: number;
  readonly signupWindowEnforced: boolean;
  /** Retained as an explicit inverse for clients that display gate status. */
  readonly signupWindowUnenforced: boolean;
  readonly grossPaymentCents: number;
  readonly sequestrationCents: number;
  readonly paymentCents: number;
  readonly verification: ReturnType<typeof acreageSpotCheck> | null;
  readonly code: 'OK' | 'ACREAGE_REPORT_MISSING' | typeof FSA_SPOT_CHECK_CODE;
}

/**
 * Computes the FSA ARC/PLC readout from farm state with the same evidence,
 * calibrated reference prices and netting as the Day-215 settlement pass. A
 * filed/planted variance or state-invalid ARC benchmark blocks payment; signup
 * targets the next crop year and eligibility uses the same state-backed gate.
 */
export function fsaPaymentReadout(
  state: FarmState,
  input: FsaPaymentReadoutInput,
): FsaPaymentReadout {
  const crop = fsaCropKey(input.crop);
  const yearIndex =
    input.yearIndex ??
    fsaProgramYearIndexFor(state.clock.yearIndex, state.clock.day);
  const applications = state.programsState?.applications ?? [];
  const electionEntry = applications.find(
    (entry) =>
      entry === `arc_plc:ARC:${crop}` || entry === `arc_plc:PLC:${crop}`,
  );
  const election =
    electionEntry === undefined
      ? null
      : (electionEntry.split(':')[1] as 'ARC' | 'PLC');
  const recordedElectionDay = fsaElectionDayFor(applications, yearIndex, crop);
  const enrolledDay = recordedElectionDay ?? state.clock.day;
  const eligibility = fsaEligibilityForState(state, crop, yearIndex);
  const enrolled =
    election !== null && !eligibility.reasons.includes('MISSED_ENROLMENT');
  const documentsComplete = fsaDocumentClosureReady(
    applications,
    crop,
    yearIndex,
  );
  const baseAcres = state.programs.baseAcres[crop] ?? 0;
  const aphYield = state.programs.aph[crop] ?? 0;
  const referenceCents =
    FSA_CALIBRATED_REFERENCE_CENTS[
      crop as keyof typeof FSA_CALIBRATED_REFERENCE_CENTS
    ] ??
    FSA_PLC_REFERENCE_CENTS[crop] ??
    0;
  const spot =
    marketPrice(state.market ?? createMarketState(), marketCrop(crop)) ?? 0;
  const filed = filedAcreageFor(applications, yearIndex, crop);
  const evidence = fsaPlantedAcresForCrop(state, crop, yearIndex);
  const benchmark =
    state.programsState?.funds?.[`fsa_arc_benchmark_${crop}`] ?? 0;
  const arcBenchmarkValidation = validateArcBenchmarkAgainstState(state, crop);
  let verification: ReturnType<typeof acreageSpotCheck> | null = null;
  if (filed !== null) {
    verification = acreageSpotCheck({
      filedAcres: filed.filedAcres,
      plantedAcres: evidence.acres,
      tolerancePct: FSA_ACREAGE_SPOT_TOLERANCE_PCT,
    });
  }
  const summary: FsaPaymentReadout = {
    yearIndex,
    crop,
    election,
    enrolled,
    eligible: eligibility.eligible,
    documentsComplete,
    eligibilityReasons: eligibility.reasons,
    baseAcres,
    plantedAcres: evidence.acres,
    plantedSource: evidence.source,
    filedAcres: filed?.filedAcres ?? null,
    paymentYieldBuPerAcre: aphYield,
    referenceCentsPerUnit: referenceCents,
    spotCentsPerUnit: spot,
    benchmarkCentsPerAcre: benchmark,
    arcBenchmarkValidation,
    signupWindowOpen: fsaSignupOpen(state.clock.day),
    enrolledDay,
    signupWindowEnforced: true,
    signupWindowUnenforced: false,
    grossPaymentCents: 0,
    sequestrationCents: 0,
    paymentCents: 0,
    verification,
    code: 'OK',
  };
  if (verification !== null && !verification.passed) {
    return { ...summary, code: FSA_SPOT_CHECK_CODE };
  }
  if (input.spotCheck === true && filed === null) {
    return { ...summary, code: 'ACREAGE_REPORT_MISSING' };
  }
  if (!eligibility.eligible || !documentsComplete || !(referenceCents > 0)) {
    return summary;
  }
  let gross = 0;
  if (election === 'PLC') {
    gross = plcPaymentCents({
      baseAcres,
      paymentYieldBuPerAcre: aphYield,
      referencePriceCentsPerBu: referenceCents,
      effectivePriceCentsPerBu: spot,
    });
  } else if (
    election === 'ARC' &&
    benchmark > 0 &&
    arcBenchmarkValidation.status !== 'invalid'
  ) {
    gross = arcPaymentCents({
      baseAcres,
      benchmarkRevenueCentsPerAcre: benchmark,
      actualRevenueCentsPerAcre: spot * aphYield,
    });
  }
  const paymentCents = fsaNetPaymentCents(gross);
  return {
    ...summary,
    grossPaymentCents: gross,
    sequestrationCents: gross - paymentCents,
    paymentCents,
  };
}

/** Returns true when total debt exceeds a threshold fraction of total assets. */
export function isInsolvent(
  debtCents: number,
  assetsCents: number,
  thresholdBps: number = 2000,
): boolean {
  if (!Number.isFinite(debtCents) || debtCents < 0) {
    throw new RangeError('debt must be finite and non-negative');
  }
  if (!Number.isFinite(assetsCents) || assetsCents < 0) {
    throw new RangeError('assets must be finite and non-negative');
  }
  if (
    !Number.isFinite(thresholdBps) ||
    thresholdBps <= 0 ||
    thresholdBps > 10000
  ) {
    throw new RangeError('threshold bps must be in (0, 10000]');
  }
  return debtCents > Math.round((thresholdBps / 10000) * assetsCents);
}

// @lat: [[information-programs#Information, programs, and insurance#Insolvency and support]]
/** Liquidation priority for an asset type; lower number = liquidated first. */
export function liquidationPriority(assetType: string): number {
  const order: readonly [string, number][] = [
    ['cash', 1],
    ['equipment', 2],
    ['land', 3],
    ['livestock', 4],
    ['inventory', 5],
  ];
  for (const [type, pri] of order) {
    if (type === assetType) return pri;
  }
  return 99;
}

/** Computes remaining debt after partial recovery. */
export function debtDischarge(
  owedCents: number,
  recoveredCents: number,
): { remainingCents: number; dischargedCents: number } {
  if (!Number.isFinite(owedCents) || owedCents < 0) {
    throw new RangeError('owed must be finite and non-negative');
  }
  if (!Number.isFinite(recoveredCents) || recoveredCents < 0) {
    throw new RangeError('recovered must be finite and non-negative');
  }
  const discharged = Math.min(owedCents, recoveredCents);
  return {
    remainingCents: owedCents - discharged,
    dischargedCents: discharged,
  };
}

/** Structured recovery plan produced when a farm is insolvent. */
export interface InsolvencyRecovery {
  readonly insolvent: boolean;
  readonly liquidationOrder: readonly string[];
  readonly recoveredCents: number;
  readonly dischargedCents: number;
  readonly remainingDebtCents: number;
}

/**
 * Applies liquidation priority and partial debt discharge in one pass, so a
 * terminal settlement can consume the documented insolvency mechanics.
 */
export function insolvencyRecovery(input: {
  readonly debtCents: number;
  readonly assetsCents: number;
  readonly recoveriesCents: Readonly<Record<string, number>>;
  readonly thresholdBps?: number;
}): InsolvencyRecovery {
  const insolvent = isInsolvent(
    input.debtCents,
    input.assetsCents,
    input.thresholdBps,
  );
  const liquidationOrder = Object.keys(input.recoveriesCents).sort(
    (left, right) => liquidationPriority(left) - liquidationPriority(right),
  );
  let remainingDebtCents = input.debtCents;
  let recoveredCents = 0;
  for (const assetType of liquidationOrder) {
    const recovered = input.recoveriesCents[assetType] ?? 0;
    const outcome = debtDischarge(remainingDebtCents, recovered);
    recoveredCents += outcome.dischargedCents;
    remainingDebtCents = outcome.remainingCents;
  }
  return {
    insolvent,
    liquidationOrder,
    recoveredCents,
    dischargedCents: input.debtCents - remainingDebtCents,
    remainingDebtCents,
  };
}

/** Calculates the payment due under the applicable farm-support program. */
export function fsaPaymentCents(
  baseAcres: number,
  paymentRateCentsPerAcre: number,
  enrolled: boolean,
): number {
  return enrolled ? baseAcres * paymentRateCentsPerAcre : 0;
}
