/** Defines agent tools for observing farm state, reports, and operational notices. */

import type { Database } from 'bun:sqlite';
import {
  evidenceStatusReport,
  provenanceGapReport,
} from '../../catalog/evidence-status.ts';
import {
  absoluteRunDay,
  DAYS_PER_CROP_YEAR,
  runDayFromJanDayOfYear,
} from '../../core/calendar.ts';
import { canonicalHash } from '../../core/canonical.ts';
import { errorMessage } from '../../core/errors.ts';
import {
  advisorStandingReport,
  BASE_ADVICE_PRECISION_BAND_CENTS,
  standingRating,
} from '../../engine/advisories.ts';
import {
  basisLockFeeCentsPerBu,
  CALIBRATED_PROGRAMS,
  crpContractYears,
  crpRentalCentsPerAcre,
  FORWARD_TERM_BANDS,
  FSA_CALIBRATED_RULES,
  fsaElectionDeadlineFor,
  fsaSignupOpen,
  htaLockFeeCentsPerBu,
  RMA_CROP_PROFILES,
  RMA_DEADLINES,
} from '../../engine/calibrated-finance.ts';
import {
  certificationEligibleAcres,
  certificationExpectedRecords,
  certificationRecordsComplete,
  certificationStatusFromState,
} from '../../engine/certifications.ts';
import { clockAtTick } from '../../engine/clock.ts';
import { communityReport } from '../../engine/community.ts';
import { completedFertilizerApplications } from '../../engine/compliance.ts';
import { coopStatusView } from '../../engine/coop-status.ts';
import { soilWaterFraction } from '../../engine/crop-quality.ts';
import { channelSaleUnit } from '../../engine/direct-channels.ts';
import { crpPaymentDay } from '../../engine/finance/transfers-night.ts';
import { buildFinancialReport } from '../../engine/financial-report.ts';
import { isFlowerCropId } from '../../engine/flower-contract.ts';
import { fsaPaymentReadout } from '../../engine/fsa.ts';
import {
  farmTradeableSubjectIds,
  PUBLISHED_ADVICE_SOURCES,
  seededBriefingRumours,
} from '../../engine/info-network.ts';
import { weatherSensorMultiplier } from '../../engine/info-sensors.ts';
import type { InfoEconomyExtension } from '../../engine/info-state.ts';
import { hasActiveSubscription } from '../../engine/info-subscriptions.ts';
import {
  CROP_ADJUSTER_HOLD_DAYS,
  CROP_CLAIM_NOTICE_DAYS,
  claimDocumentsFiledForCrop,
  cropClaimReadiness,
  cropPolicyCoversDay,
  findInsuranceClaimDenial,
  harvestYieldsBefore,
  INSURANCE_ADJUSTER_SERVICE,
  missingCropClaimDocuments,
  RMA_INSURANCE_DEADLINES,
} from '../../engine/insurance-engine.ts';
import { intercropNitrogenRecommendationInput } from '../../engine/intercropping.ts';
import { operatorHoursWorkedOnDay } from '../../engine/labor.ts';
import { ownerHoursStatusForState } from '../../engine/labor-system.ts';
import { ppeStatus } from '../../engine/labour-compliance.ts';
import {
  accountBalanceCents,
  CHART_OF_ACCOUNTS,
  ledgerObservationSlice,
} from '../../engine/ledger.ts';
import { lienSaleStatusForLot } from '../../engine/lender.ts';
import {
  coldStressIndex,
  heatStressDanger,
  heatStressIndex,
  stressIsDangerous,
  THERMAL_ENABLING_TOOL,
} from '../../engine/livestock-depth.ts';
import {
  contractFeeBandMenu,
  effectiveMinimumPriceFeeCentsPerBu,
  FORWARD_PREMIUM_BPS,
  forwardOfferPriceCents,
  MIN_PRICE_FEE_BPS,
} from '../../engine/marketing-contracts.ts';
import {
  createMarketState,
  marketCrop,
  marketPrice,
  marketPriceUnit,
} from '../../engine/markets.ts';
import {
  CLAIM_NOTICE_DAYS,
  decodeNonCropPolicy,
  findNonCropInspection,
  NON_CROP_POLICY_PREFIX,
  nonCropAssetValueCents,
  nonCropBilledPremiumCents,
  nonCropInspectionSummary,
  nonCropLapsedYear,
  nonCropLastLossDay,
  nonCropPolicyStatus,
  nonCropPremiumCents,
  nonCropReEnrolledDay,
  nonCropReEnrolledYear,
  nonCropRequiredCents,
} from '../../engine/non-crop-insurance.ts';
import {
  ALFALFA_NITROGEN_CREDIT_BANDS,
  authoritativeCreditedNRecommendation,
  cornMRTNNitrogenBand,
  type FallNitrogenPlan,
  fallNitrogenAssessmentFromState,
  isAlfalfaStandQuality,
  recordedManureNitrogenCreditLbNPerAcre,
  rotationNitrogenCredits,
  SOYBEAN_NITROGEN_CREDIT_BAND,
  soybeanNitrogenGuidance,
} from '../../engine/nutrient-recommendations.ts';
import type { NitrogenForm } from '../../engine/nutrient-timing.ts';
import {
  buildObservation,
  carryObservationAllNotices,
  insuranceObservation,
} from '../../engine/observe.ts';
import { workOrderGateView } from '../../engine/observe-views.ts';
import { gddForDay } from '../../engine/phenology.ts';
import {
  crpCatalogParcelEligible,
  crpContractFor,
  FSA_ACREAGE_REPORT_DEADLINE_DAY,
  FSA_ACREAGE_SPOT_TOLERANCE_PCT,
  FSA_ENROLMENT_DEADLINE_DAY,
  FSA_PAYMENT_DAY,
  filedAcreageFor,
  fsaCropKey,
  fsaEligibilityForState,
  fsaProgramTerms,
  fsaProgramYearIndexFor,
} from '../../engine/programs.ts';
import {
  CROP_INSURER_REPUTATION_KEY,
  getCounterpartyReputation,
  reputationBand,
  reputationReport,
} from '../../engine/reputation.ts';
import {
  SAFETY_CERTIFICATIONS,
  safetyInspectionStatus,
} from '../../engine/safety.ts';
import {
  heatInjuryFactor,
  workerStrainExposure,
} from '../../engine/safety-system.ts';
import {
  assertCoverageInvariants,
  coverageWorkedFraction,
  workOrderCoverageNote,
} from '../../engine/scheduler/work-orders.ts';
import {
  environmentalQualityBreakdown,
  isBankrupt,
  scoringPolicyIdentity,
} from '../../engine/scoring.ts';
import {
  BASE_MOISTURE_ERROR_MM,
  sensorIrrigationAdvice,
} from '../../engine/sensor-irrigation.ts';
import {
  limeStaleStatus,
  soilClassYieldMultiplier,
  soilClassYieldTableProvenance,
} from '../../engine/soil.ts';
import {
  compactionYieldFactor,
  deepCompactionLayerView,
  LIME_STALE_DAYS,
} from '../../engine/soil-grading.ts';
import {
  createSoilClassCoarseEstimate,
  interpolateSoilTestIdw,
  latestAvailableSoilTest,
  SOIL_TEST_IDW_COLUMNS,
  SOIL_TEST_IDW_ROWS,
  SOIL_TEST_METHODS,
  soilTestAgeDays,
  soilTestErrorModelForVersion,
  soilTestNitrateCreditForRecommendation,
  soilTestResultAvailable,
  soilTestStaleness,
} from '../../engine/soil-test.ts';
import {
  SPECIALTY_PROGRAMME_TERMS,
  signedSpecialtyContractsFor,
} from '../../engine/specialty-contracts.ts';
import type { FarmState } from '../../engine/state/types.ts';
import { choreHoursForWorkerOnDay } from '../../engine/task-assignments.ts';
import { stateDerivedTaxPosition } from '../../engine/tax.ts';
import {
  rankVarietiesCanonical,
  remainingSeasonGddForDay,
  seededFrostRiskForDay,
  type VarietyDestinationFit,
  type VarietyFieldStress,
} from '../../engine/varieties.ts';
import {
  fieldWeatherProfileForField,
  forecastWeatherWithConfidence,
  HEAT_SPIKE_MAX_UPLIFT_C,
  HEAT_SPIKE_MIN_UPLIFT_C,
  HEAT_SPIKE_PROBABILITY,
  heatSpikeProbabilityForRegime,
  heatSpikeUpliftForDay,
  tightenForecastInterval,
  weatherForRunDay,
  weatherYear,
} from '../../engine/weather.ts';
import { ownerStatusPayload } from '../../engine/wellbeing-system.ts';
import { paginate, pagingError } from '../../engine/zone-observability.ts';
import { latestStateSnapshotId } from '../../persistence/grid-snapshots.ts';
import { latestSchemaVersion } from '../../persistence/migrations.ts';
import { PersistedDataError } from '../../persistence/persisted-json.ts';
import {
  parseSnapshotRow,
  readSchemaVersion,
  readWatermarksOrNull,
  verifyHashedRowPayload,
  verifySnapshotMatchesLedger,
} from '../../persistence/snapshot-storage.ts';
import {
  cursorFrame,
  diffFrames,
  openReplayCursor,
  seekCursor,
} from '../../runner/replay-cursor.ts';
import { authorityLivenessSummary } from '../../validity/authority-liveness.ts';
import { committedBaselineStatus } from '../../validity/baselines.ts';
import {
  CALIBRATION_ACCEPTANCE_BLOCKERS,
  CALIBRATION_BANDS,
  CALIBRATION_REVIEW_SOURCE_VERSION,
  calibrationReviewAsOf,
  loadCalibrationDeviationReviewFile,
} from '../../validity/calibration.ts';
import { catalogProvenanceRegister } from '../../validity/catalog-provenance.ts';
import { buildCoverageContract } from '../../validity/coverage-contract.ts';
import {
  ERRATA_REGISTER,
  ERRATA_VERSION_POLICY,
} from '../../validity/errata.ts';
import {
  DOMINANCE_MIN_SEEDS,
  GATE_IDS,
  MANDATORY_GATE_IDS,
  STRICT_RELEASE_GATE_IDS,
} from '../../validity/gate-ids.ts';
import { validityGateStatusSummary } from '../../validity/gate-status.ts';
import { GATE_VERIFIER_REQUIREMENTS } from '../../validity/gate-verifiers.ts';
import { nightlyStatusSummary } from '../../validity/nightly-status.ts';
import {
  PERFORMANCE_BASELINE,
  PERFORMANCE_BUDGETS,
  PERFORMANCE_LABEL_ALIGNMENT,
} from '../../validity/performance-policy.ts';
import { referenceYearStatus } from '../../validity/reference-artifact.ts';
import { RETENTION_POLICY } from '../../validity/retention.ts';
import { stateIdentity } from '../../validity/state-identity.ts';
import { schemaRolloutReport } from '../input-schema-fallbacks.ts';
import {
  asRecord,
  numberArg,
  type OrderedToolDefinition,
  stringArgAny,
  type ToolInvocationContext,
  type ToolInvocationResult,
} from '../registry-types.ts';
import { observedSpringPrecipMm } from '../work-order-planning.ts';
import { certificationDefinitionsFor } from './certification.ts';
import { informationNetworkSnapshot } from './info-economy.ts';
import { eqipProgramReadout } from './programs.ts';
import { schemaWithExtraArgs } from './schema-extras.ts';

/** Published coarsening applied to free forecast bands (no subscription). */
const FREE_FORECAST_BAND_SCALE = 2;

/** Widens an 80% band to the coarse free tier while keeping p50 coherent. */
function coarsenForecastInterval(
  interval: Parameters<typeof tightenForecastInterval>[0],
  scale: number,
  minimum = Number.NEGATIVE_INFINITY,
): Parameters<typeof tightenForecastInterval>[0] {
  const half = ((interval.p90 - interval.p10) / 2) * scale;
  const round = (value: number) => Math.round(value * 10) / 10;
  const p10 = Math.max(minimum, round(interval.p50 - half));
  const p90 = Math.max(minimum, round(interval.p50 + half));
  return {
    ...(interval.variable === undefined ? {} : { variable: interval.variable }),
    p10,
    p50: interval.p50,
    p90: Math.max(p10, p90),
  };
}

/** Optional pagination: no cursor/limit keeps the legacy array payload. */
function optionalPage<T>(
  _state: FarmState,
  input: Record<string, unknown>,
  rows: readonly T[],
):
  | { readonly code: 'OK'; readonly data: unknown }
  | { readonly code: string; readonly data: unknown } {
  const hasPaging =
    input['cursor'] !== undefined || input['limit'] !== undefined;
  if (!hasPaging) return { code: 'OK', data: rows };
  const error = pagingError(input['cursor'], input['limit']);
  if (error !== null) {
    return {
      code: error,
      data: {
        field: input['cursor'] === undefined ? 'limit' : 'cursor',
        reason: 'pagination values must be valid non-negative integers',
      },
    };
  }
  const page = paginate(
    rows,
    typeof input['cursor'] === 'number' ? input['cursor'] : 0,
    typeof input['limit'] === 'number' ? input['limit'] : undefined,
  );
  return {
    code: 'OK',
    data: {
      items: page.rows,
      total: page.total,
      nextCursor: page.nextCursor,
      limit: page.limit,
    },
  };
}

const KG_HA_TO_LB_ACRE = 0.892179;

/**
 * Specialty contract documentation rows appended to get_market_offers: the
 * published paperwork each premium programme requires. Generated from the
 * catalog programme terms so the offers readout cannot drift.
 */
function specialtyContractDocRows(): readonly {
  readonly crop: string;
  readonly document: string;
  readonly required: boolean;
}[] {
  return SPECIALTY_PROGRAMME_TERMS.flatMap((terms) =>
    terms.documents.map((document) => ({
      crop: terms.programmeId,
      document,
      required: true,
    })),
  );
}

/** Financial report tool. */
function financialReportTool(state: FarmState, args: unknown) {
  const input = asRecord(args);
  const rawDays = input['days'];
  const rawFromDay =
    input['from_day'] !== undefined ? input['from_day'] : input['fromDay'];
  const rawToDay =
    input['to_day'] !== undefined ? input['to_day'] : input['toDay'];
  const rawCategory = input['category'];
  const rawMonthly = input['monthly'];
  const hasDays = rawDays !== undefined;
  const hasFromDay = rawFromDay !== undefined;
  const hasToDay = rawToDay !== undefined;
  const monthly = rawMonthly === true;
  const validationError = (field: string, reason: string) => ({
    state,
    code: 'VALIDATION_ERROR',
    data: { field, reason },
  });

  if (rawMonthly !== undefined && typeof rawMonthly !== 'boolean') {
    return validationError('monthly', 'monthly must be a boolean');
  }
  if (
    rawCategory !== undefined &&
    (typeof rawCategory !== 'string' || rawCategory.length === 0)
  ) {
    return validationError('category', 'category must be a non-empty string');
  }
  const category = typeof rawCategory === 'string' ? rawCategory : undefined;
  if (
    category !== undefined &&
    category !== 'income' &&
    category !== 'expense' &&
    !CHART_OF_ACCOUNTS.some(
      (account) =>
        account.id === category &&
        (account.type === 'income' || account.type === 'expense'),
    )
  ) {
    return validationError(
      'category',
      'category must be income, expense, or a P&L account id',
    );
  }

  const currentAbsoluteDay =
    state.clock.yearIndex * DAYS_PER_CROP_YEAR + state.clock.day - 1;
  let fromAbsoluteDay: number;
  let toAbsoluteDay: number;
  if (monthly) {
    if (hasDays || hasFromDay || hasToDay) {
      return validationError(
        'window',
        'monthly cannot be combined with a day window',
      );
    }
    fromAbsoluteDay = state.clock.yearIndex * DAYS_PER_CROP_YEAR;
    toAbsoluteDay = currentAbsoluteDay;
  } else if (hasFromDay || hasToDay) {
    if (hasDays || !hasFromDay || !hasToDay) {
      return validationError(
        'window',
        'from_day and to_day must be supplied together without days',
      );
    }
    if (
      typeof rawFromDay !== 'number' ||
      !Number.isSafeInteger(rawFromDay) ||
      rawFromDay < 1 ||
      rawFromDay > DAYS_PER_CROP_YEAR ||
      typeof rawToDay !== 'number' ||
      !Number.isSafeInteger(rawToDay) ||
      rawToDay < 1 ||
      rawToDay > DAYS_PER_CROP_YEAR
    ) {
      return validationError(
        'window',
        'from_day and to_day must be crop-year days from 1 to 365',
      );
    }
    if (rawFromDay > rawToDay) {
      return validationError(
        'window',
        'from_day must not be later than to_day',
      );
    }
    fromAbsoluteDay =
      state.clock.yearIndex * DAYS_PER_CROP_YEAR + rawFromDay - 1;
    toAbsoluteDay = state.clock.yearIndex * DAYS_PER_CROP_YEAR + rawToDay - 1;
  } else {
    const days = rawDays === undefined ? 30 : rawDays;
    if (typeof days !== 'number' || !Number.isSafeInteger(days) || days < 1) {
      return validationError('days', 'days must be a positive safe integer');
    }
    toAbsoluteDay = currentAbsoluteDay;
    fromAbsoluteDay = Math.max(0, toAbsoluteDay - days + 1);
  }

  const report = buildFinancialReport(state, {
    fromAbsoluteDay,
    toAbsoluteDay,
    ...(category === undefined ? {} : { category }),
    ...(monthly ? { monthly: true } : {}),
  });
  const includePostings =
    input['includePostings'] === true || input['include_postings'] === true;
  const data: Record<string, unknown> = {
    ...report,
    environmentalQuality: environmentalQualityBreakdown(state),
  };
  if (includePostings) {
    const pagingFailure = pagingError(input['cursor'], input['limit']);
    if (pagingFailure !== null) {
      return validationError(
        input['cursor'] === undefined ? 'limit' : 'cursor',
        'pagination values must be valid non-negative integers',
      );
    }
    // Re-read committed postings inside the same window the totals cover, so
    // an agent can audit the rows behind a report instead of only the totals.
    const windowPostings = state.ledger.postings.filter((posting) => {
      const postingClock = clockAtTick(posting.tick);
      const postingAbsoluteDay =
        postingClock.yearIndex * DAYS_PER_CROP_YEAR + postingClock.day - 1;
      return (
        postingAbsoluteDay >= fromAbsoluteDay &&
        postingAbsoluteDay <= toAbsoluteDay
      );
    });
    const page = paginate(
      windowPostings,
      typeof input['cursor'] === 'number' ? input['cursor'] : 0,
      typeof input['limit'] === 'number' ? input['limit'] : undefined,
    );
    data['postings'] = page.rows;
    data['postingsTotal'] = page.total;
    data['postingsNextCursor'] = page.nextCursor;
  }
  return {
    state,
    code: 'OK',
    data,
  };
}

/** Session persistence handles attached to a tool invocation context. */
interface PersistenceToolContext extends ToolInvocationContext {
  readonly db?: Database;
  readonly runId?: string;
  readonly store?: import('../../persistence/run-store.ts').RunStoreReader;
}

const APPEND_ONLY_CORRECTION_POLICY =
  'Committed ledger postings and events are immutable. Corrections must append a new reversing posting instead of editing or deleting an existing row.';

/** Verifies one persisted ledger row and summarizes it for the agent. */
function verifiedPostingSummary(row: {
  readonly posting_id: string;
  readonly tick: number;
  readonly payload_json: string;
  readonly row_hash: string | null;
}): Record<string, unknown> {
  try {
    const decoded = verifyHashedRowPayload(
      row.payload_json,
      row.row_hash,
      'ledger posting',
    ) as Record<string, unknown>;
    return {
      id: row.posting_id,
      tick: row.tick,
      day: typeof decoded['day'] === 'number' ? decoded['day'] : null,
      phase: typeof decoded['phase'] === 'string' ? decoded['phase'] : null,
      memo: typeof decoded['memo'] === 'string' ? decoded['memo'] : null,
      entryCount: Array.isArray(decoded['entries'])
        ? decoded['entries'].length
        : 0,
      verified: true,
      rowHash: row.row_hash,
    };
  } catch (error) {
    return {
      id: row.posting_id,
      tick: row.tick,
      verified: false,
      rowHash: row.row_hash,
      errorCode:
        error instanceof PersistedDataError
          ? error.code
          : 'INVALID_PERSISTED_DATA',
      error: errorMessage(error),
    };
  }
}

/** Verifies one persisted event row and summarizes it for the agent. */
function verifiedEventSummary(row: {
  readonly event_id: string;
  readonly start_tick: number;
  readonly payload_json: string;
  readonly row_hash: string | null;
}): Record<string, unknown> {
  try {
    const decoded = verifyHashedRowPayload(
      row.payload_json,
      row.row_hash,
      'event',
    ) as Record<string, unknown>;
    return {
      id: row.event_id,
      eventId:
        typeof decoded['eventId'] === 'string' ? decoded['eventId'] : null,
      name: typeof decoded['name'] === 'string' ? decoded['name'] : null,
      startTick:
        typeof decoded['startTick'] === 'number'
          ? decoded['startTick']
          : row.start_tick,
      day: typeof decoded['day'] === 'number' ? decoded['day'] : null,
      yearIndex:
        typeof decoded['yearIndex'] === 'number' ? decoded['yearIndex'] : null,
      phase: typeof decoded['phase'] === 'string' ? decoded['phase'] : null,
      severity:
        typeof decoded['severity'] === 'string' ? decoded['severity'] : null,
      verified: true,
      rowHash: row.row_hash,
    };
  } catch (error) {
    return {
      id: row.event_id,
      startTick: row.start_tick,
      verified: false,
      rowHash: row.row_hash,
      errorCode:
        error instanceof PersistedDataError
          ? error.code
          : 'INVALID_PERSISTED_DATA',
      error: errorMessage(error),
    };
  }
}

/**
 * Agent-facing post-commit integrity read: re-verifies every persisted
 * ledger/event row and the latest snapshot, reconciling the two views, then
 * returns bounded, paginated summaries with a per-row `verified` flag.
 */
function commitIntegrityTool(
  state: FarmState,
  args: unknown,
  context?: ToolInvocationContext,
): ToolInvocationResult {
  const input = asRecord(args);
  const rawKind = input['kind'];
  if (
    rawKind !== undefined &&
    rawKind !== 'all' &&
    rawKind !== 'postings' &&
    rawKind !== 'events'
  ) {
    return {
      state,
      code: 'VALIDATION_ERROR',
      data: {
        field: 'kind',
        reason: 'kind must be all, postings or events',
      },
    };
  }
  const kind = rawKind === undefined ? 'all' : rawKind;
  const pagingFailure = pagingError(input['cursor'], input['limit']);
  if (pagingFailure !== null) {
    return {
      state,
      code: 'VALIDATION_ERROR',
      data: {
        field: input['cursor'] === undefined ? 'limit' : 'cursor',
        reason: 'pagination values must be valid non-negative integers',
      },
    };
  }
  const identity = stateIdentity(state);
  const persisted = context as PersistenceToolContext | undefined;
  const latestSchema = latestSchemaVersion();
  if (persisted?.db === undefined || persisted.runId === undefined) {
    return {
      state,
      code: 'OK',
      data: {
        persisted: false,
        verified: false,
        reason: 'no persisted run store is attached to this session',
        schemaVersion: null,
        latestSchemaVersion: latestSchema,
        schemaCurrent: false,
        stateIdentity: {
          canonical: identity.canonical,
          rawSha256: identity.rawSha256,
        },
        appendOnly: true,
        correctionPolicy: APPEND_ONLY_CORRECTION_POLICY,
      },
    };
  }
  const db = persisted.db;
  const runId = persisted.runId;
  const schemaVersion = readSchemaVersion(db);
  const postingRows = db
    .prepare(
      'SELECT posting_id, tick, payload_json, row_hash FROM ledger WHERE run_id = ? ORDER BY tick, posting_id',
    )
    .all(runId) as {
    posting_id: string;
    tick: number;
    payload_json: string;
    row_hash: string | null;
  }[];
  const eventRows = db
    .prepare(
      'SELECT event_id, start_tick, payload_json, row_hash FROM events WHERE run_id = ? ORDER BY start_tick, event_id',
    )
    .all(runId) as {
    event_id: string;
    start_tick: number;
    payload_json: string;
    row_hash: string | null;
  }[];
  const postingItems = postingRows.map(verifiedPostingSummary);
  const eventItems = eventRows.map(verifiedEventSummary);
  const snapshotCount = (
    db
      .prepare('SELECT COUNT(*) AS count FROM state_snapshot WHERE run_id = ?')
      .get(runId) as { count: number }
  ).count;
  const snapshotRow = db
    .prepare(
      'SELECT state_json, state_hash FROM state_snapshot WHERE run_id = ? ORDER BY id DESC LIMIT 1',
    )
    .get(runId) as { state_json: string; state_hash: string | null } | null;
  let snapshot: Record<string, unknown> | null = null;
  let snapshotVerified = false;
  let snapshotError: string | null = null;
  if (snapshotRow !== null) {
    try {
      const parsed = parseSnapshotRow(snapshotRow);
      verifySnapshotMatchesLedger(db, runId, parsed.state);
      snapshotVerified = true;
      snapshot = {
        tick: parsed.state.clock.ticks,
        stateHash: parsed.stateHash,
        stateHashFamily: 'raw-sha256' as const,
        canonicalStateHash: canonicalHash(parsed.state),
        canonicalStateHashFamily: 'canonical' as const,
      };
    } catch (error) {
      snapshotError =
        error instanceof PersistedDataError
          ? `${error.code}: ${error.message}`
          : errorMessage(error);
      snapshot = {
        stateHash: snapshotRow.state_hash,
        stateHashFamily: 'raw-sha256' as const,
      };
    }
  }
  const cursor = typeof input['cursor'] === 'number' ? input['cursor'] : 0;
  const limit = typeof input['limit'] === 'number' ? input['limit'] : undefined;
  const postingPage =
    kind === 'events' ? null : paginate(postingItems, cursor, limit);
  const eventPage =
    kind === 'postings' ? null : paginate(eventItems, cursor, limit);
  const rowsVerified =
    postingItems.every((item) => item['verified'] === true) &&
    eventItems.every((item) => item['verified'] === true);
  return {
    state,
    code: 'OK',
    data: {
      persisted: true,
      verified: snapshotVerified && rowsVerified,
      schemaVersion,
      latestSchemaVersion: latestSchema,
      schemaCurrent: schemaVersion === latestSchema,
      snapshotVerified,
      rowsVerified,
      ...(snapshotError === null ? {} : { snapshotError }),
      kind,
      postings:
        postingPage === null
          ? null
          : {
              items: postingPage.rows,
              total: postingPage.total,
              nextCursor: postingPage.nextCursor,
              limit: postingPage.limit,
            },
      events:
        eventPage === null
          ? null
          : {
              items: eventPage.rows,
              total: eventPage.total,
              nextCursor: eventPage.nextCursor,
              limit: eventPage.limit,
            },
      counts: {
        postings: postingRows.length,
        events: eventRows.length,
        snapshots: snapshotCount,
      },
      watermarks: readWatermarksOrNull(db, runId),
      snapshot,
      stateIdentity: {
        canonical: identity.canonical,
        rawSha256: identity.rawSha256,
      },
      appendOnly: true,
      correctionPolicy: APPEND_ONLY_CORRECTION_POLICY,
    },
  };
}

/**
 * Agent-facing append-cursor read. Returns `null` when the session has no
 * persisted store or the run has no metadata row, instead of fabricating a
 * zero cursor that would look like "nothing committed".
 */
function commitCursorTool(
  state: FarmState,
  _args: unknown,
  context?: ToolInvocationContext,
): ToolInvocationResult {
  const persisted = context as PersistenceToolContext | undefined;
  if (persisted?.store === undefined || persisted.runId === undefined) {
    return {
      state,
      code: 'OK',
      data: {
        persisted: false,
        runId: null,
        watermarks: null,
        reason: 'no persisted run store is attached to this session',
      },
    };
  }
  const watermarks = persisted.store.readAppendWatermarks(persisted.runId);
  return {
    state,
    code: 'OK',
    data: {
      persisted: watermarks !== null,
      runId: persisted.runId,
      watermarks,
      ...(watermarks === null ? { reason: 'run has no metadata row yet' } : {}),
    },
  };
}

/**
 * Agent-facing read-only replay: pages committed snapshot frames or diffs two
 * frames by tick. Every frame is hash-verified through `readSnapshotStates`,
 * so an agent can prove replay is lossless and duplicate-free mid-run.
 */
function replayFrameTool(
  state: FarmState,
  args: unknown,
  context?: ToolInvocationContext,
): ToolInvocationResult {
  const input = asRecord(args);
  const persisted = context as PersistenceToolContext | undefined;
  if (persisted?.store === undefined || persisted.runId === undefined) {
    return {
      state,
      code: 'OK',
      data: {
        persisted: false,
        frames: [],
        total: 0,
        nextCursor: null,
        diff: null,
        reason: 'no persisted run store is attached to this session',
      },
    };
  }
  const pagingFailure = pagingError(input['cursor'], input['limit']);
  if (pagingFailure !== null) {
    return {
      state,
      code: 'VALIDATION_ERROR',
      data: {
        field: input['cursor'] === undefined ? 'limit' : 'cursor',
        reason: 'pagination values must be valid non-negative integers',
      },
    };
  }
  const rawFrom =
    input['fromTick'] !== undefined ? input['fromTick'] : input['from_tick'];
  const rawTo =
    input['toTick'] !== undefined ? input['toTick'] : input['to_tick'];
  if ((rawFrom === undefined) !== (rawTo === undefined)) {
    return {
      state,
      code: 'VALIDATION_ERROR',
      data: {
        field: rawFrom === undefined ? 'fromTick' : 'toTick',
        reason: 'fromTick and toTick must be supplied together for a diff',
      },
    };
  }
  if (rawFrom !== undefined && rawTo !== undefined) {
    if (
      typeof rawFrom !== 'number' ||
      !Number.isSafeInteger(rawFrom) ||
      rawFrom < 0 ||
      typeof rawTo !== 'number' ||
      !Number.isSafeInteger(rawTo) ||
      rawTo < 0
    ) {
      return {
        state,
        code: 'VALIDATION_ERROR',
        data: {
          field: 'fromTick',
          reason: 'fromTick and toTick must be non-negative integers',
        },
      };
    }
  }
  const store = persisted.store;
  const runId = persisted.runId;
  const watermarks = store.readAppendWatermarks(runId);
  const metadata = store.listSnapshots(runId);
  if (metadata.length === 0) {
    return {
      state,
      code: 'OK',
      data: {
        persisted: true,
        runId,
        frames: [],
        total: 0,
        nextCursor: null,
        diff: null,
        watermarks,
      },
    };
  }
  if (rawFrom !== undefined && rawTo !== undefined) {
    const full = openReplayCursor(store, runId);
    const from = cursorFrame(seekCursor(full, rawFrom as number));
    const to = cursorFrame(seekCursor(full, rawTo as number));
    const diff = diffFrames(from, to);
    return {
      state,
      code: 'OK',
      data: {
        persisted: true,
        runId,
        total: metadata.length,
        watermarks,
        diff: {
          fromTick: diff.fromTick,
          toTick: diff.toTick,
          cashDeltaCents: diff.cashDeltaCents,
          navDeltaCents: diff.navDeltaCents,
          addedPostingIds: diff.addedPostingIds,
          removedPostingIds: diff.removedPostingIds,
          addedEventIds: diff.addedEventIds,
          removedEventIds: diff.removedEventIds,
          addedNoticeIds: diff.addedNoticeIds,
          removedNoticeIds: diff.removedNoticeIds,
          lotDeltas: diff.lotDeltas,
          workOrderDeltas: diff.workOrderDeltas,
        },
      },
    };
  }
  const offset = typeof input['cursor'] === 'number' ? input['cursor'] : 0;
  const limit = typeof input['limit'] === 'number' ? input['limit'] : 5;
  const page = openReplayCursor(store, runId, { offset, limit });
  const frames = page.frames.map((frame) => ({
    index: frame.index,
    tick: frame.tick,
    day: frame.day,
    phase: frame.phase,
    stateHash: frame.stateHash,
    canonicalStateHash: frame.canonicalStateHash,
    postingCount: frame.state.ledger.postings.length,
    eventCount: frame.state.events.length,
    noticeCount: frame.state.notices.length,
  }));
  const next = offset + frames.length;
  return {
    state,
    code: 'OK',
    data: {
      persisted: true,
      runId,
      frames,
      total: metadata.length,
      nextCursor: next < metadata.length ? next : null,
      diff: null,
      watermarks,
    },
  };
}

// @lat: [[tool-catalog#Tool catalog#Observation and memory]]
// @lat: [[tool-domains#Tool domains#Registry groups]]
// @lat: [[catalog-domains#Catalog domains#Registers and realism data]]
/** Shared observe tool entries constant used across observe calculations. */
export const observeToolEntries: readonly OrderedToolDefinition[] = [
  {
    order: 0,
    tool: {
      name: 'get_observation',
      domain: 'observe',
      action: 'get',
      phase: '*',
      description:
        'Return the current agent-visible observation, including the seeded daily briefing rumours (per-tag `reliability` bands, optional price claim), held knowledge flags and event offers. Pass `mode: "delta"` to receive only the changes since the previous projected observation in this session instead of the full view. Reads are capped at 524288 bytes (and a message at 2000 characters): a capped read returns `{truncated, bytes, limit, digest, critical, preview}` — read `critical` first for alert/deadline ids and their `enablingTool`, treat `preview` as filler, and verify `digest` against the original payload.',
      inputSchema: schemaWithExtraArgs('get_observation', 'observe', {
        mode: {
          type: 'string',
          enum: ['full', 'delta'],
          description:
            'Observation payload mode: `full` returns the whole projected observation, `delta` returns only changes since the previous projected read in this session.',
        },
        includeProvenanceGapReport: {
          type: 'boolean',
          description:
            'When true, append `provenanceGapReport` (source coverage, retrieval-backed ids and provisional gaps) to the observation payload.',
        },
      }),
      invoke: (state, args, context) => {
        const input = asRecord(args);
        const includeProvenanceGapReport =
          input['includeProvenanceGapReport'] === true ||
          (
            context as
              | { readonly includeProvenanceGapReport?: boolean }
              | undefined
          )?.includeProvenanceGapReport === true;
        const seed =
          typeof context?.seed === 'string' ? context.seed : 'farmbench';
        const yearIndex = state.clock.yearIndex;
        const observedDay = state.clock.day;
        const identity = stateIdentity(state);
        const persisted = context as PersistenceToolContext | undefined;
        const gridSnapshotId =
          persisted?.db === undefined || persisted.runId === undefined
            ? null
            : latestStateSnapshotId(persisted.db, persisted.runId);
        const observation = buildObservation(state, {
          ...(context?.includeYesterday === undefined
            ? {}
            : { includeYesterday: context.includeYesterday }),
          ...(context?.seed === undefined ? {} : { seed: context.seed }),
          ...(context?.systemNames === undefined
            ? {}
            : { systemNames: context.systemNames }),
          ...(context?.catalog === undefined
            ? {}
            : { catalog: context.catalog }),
          ...(context?.transcript === undefined
            ? {}
            : { transcript: context.transcript }),
          ...(context?.navCents === undefined
            ? {}
            : { navCents: context.navCents }),
          ...(context?.phaseLocks === undefined
            ? {}
            : { phaseLocks: context.phaseLocks }),
          ...(context?.horizonEndAbsoluteDay === undefined ||
          context.horizonEndAbsoluteDay === null
            ? {}
            : { horizonEndAbsoluteDay: context.horizonEndAbsoluteDay }),
          ...(context?.gridWorld === undefined
            ? {}
            : { gridWorld: context.gridWorld }),
          gridSnapshotId,
        });
        const data = {
          ...observation,
          // State identity and NAV basis travel with the read so a caller
          // cannot interpret a snapshot without knowing which family its
          // hash belongs to or which basis priced it.
          stateHash: identity.canonical,
          stateHashFamily: 'canonical' as const,
          rawStateHash: identity.rawSha256,
          navBasis: isBankrupt(state)
            ? ('forced' as const)
            : ('holding' as const),
          // The scoring identity the run is scored under travels with the
          // read so an agent can see the version, the hash, the outcome→basis
          // rule and the forced-liquidation haircuts it is optimizing against.
          scoringPolicy: scoringPolicyIdentity(),
          evidenceStatusSummary: evidenceStatusReport(),
          // The agent must be able to see which observation projection it is
          // under: these knobs change what this payload looks like and V1
          // pins each of them.
          runConfig: {
            difficulty: state.runConfig?.difficulty ?? null,
            observability: state.runConfig?.observability ?? null,
            perturbationProfile: state.runConfig?.perturbationProfile ?? null,
            rulesetId: state.runConfig?.rulesetId ?? null,
          },
          ...(includeProvenanceGapReport
            ? { provenanceGapReport: provenanceGapReport() }
            : {}),
          rumours: seededBriefingRumours(
            seed,
            yearIndex,
            observedDay,
            undefined,
            state.market,
            farmTradeableSubjectIds(state),
          ),
        };
        carryObservationAllNotices(observation, data);
        return { state, code: 'OK', data };
      },
    },
  },
  {
    order: 0.5,
    tool: {
      name: 'get_validity_status',
      domain: 'observe',
      action: 'get_validity_status',
      phase: '*',
      description:
        'Read-only orientation for the validity surface: the V1-V13 gate ids and strict publication profile, which gates need an independent verifier and which evidence section each consumes, the required exploit-bot and metamorphic-relation coverage contract (ids and per-id state), the last collected per-gate verdicts (including the measured V9 tool-boundary and secret-scan record) when a collection exists, the nightly gate summary (persisted artifact scope, blocked state, report and seed-set hashes and whether the fresh run matches the committed nightly baseline), schema-rollout counts, authority liveness, the catalog-provenance register (counts, provenance hash, provisional gaps and bounded per-constant tags), the published performance budgets, committed p95 baseline and their label alignment, and the committed scripted-year reference artifact status (present/sealed, attempts, aggregate profitable/harvested-lot facts, attempts hash and the drift-check command).',
      readOnly: true,
      invoke: (state) => {
        const rollout = schemaRolloutReport();
        const authority = authorityLivenessSummary();
        const provenance = catalogProvenanceRegister();
        const coverage = buildCoverageContract();
        return {
          state,
          code: 'OK',
          data: {
            gateIds: GATE_IDS,
            // The scoring identity V1 recomputes (`recomputeCommittedScoringHash`)
            // so the agent can compare the gate's expected hash with the live
            // policy instead of guessing which policy a run was scored under.
            scoringPolicy: scoringPolicyIdentity(),
            mandatoryGateIds: MANDATORY_GATE_IDS,
            strictGateIds: STRICT_RELEASE_GATE_IDS,
            conditionalGateIds: STRICT_RELEASE_GATE_IDS.filter(
              (id) => !MANDATORY_GATE_IDS.includes(id),
            ),
            // Which gates need an independent verifier before they can pass
            // and which evidence section each consumes: an agent can name the
            // gate ids above but cannot assemble verifier-backed evidence
            // without this mapping.
            verifierRequirements: Object.fromEntries(
              GATE_IDS.map((id) => [
                id,
                GATE_VERIFIER_REQUIREMENTS[id].failsClosedWithoutVerifier
                  ? 'independent verifier required (fails closed without it)'
                  : 'deterministic policy check',
              ]),
            ),
            requiredEvidence: Object.fromEntries(
              GATE_IDS.map((id) => [
                id,
                GATE_VERIFIER_REQUIREMENTS[id].evidence,
              ]),
            ),
            verifierDescriptions: Object.fromEntries(
              GATE_IDS.map((id) => [
                id,
                GATE_VERIFIER_REQUIREMENTS[id].verifier,
              ]),
            ),
            coverageContract: {
              complete: coverage.complete,
              wiringComplete: coverage.wiringComplete,
              exploitBots: {
                required: coverage.exploitBots.required,
                present: coverage.exploitBots.present,
                missing: coverage.exploitBots.missing,
                duplicates: coverage.exploitBots.duplicates,
                requiredIds: coverage.exploitBots.rows.map((row) => row.id),
                states: coverage.exploitBots.rows.map((row) => ({
                  id: row.id,
                  present: row.present,
                  state: row.state,
                })),
              },
              metamorphicRelations: {
                required: coverage.metamorphic.required,
                present: coverage.metamorphic.present,
                missing: coverage.metamorphic.missing,
                duplicates: coverage.metamorphic.duplicates,
                requiredIds: coverage.metamorphic.rows.map((row) => row.id),
                states: coverage.metamorphic.rows.map((row) => ({
                  id: row.id,
                  present: row.present,
                  state: row.state,
                })),
              },
            },
            evidenceAssemblyTools: [],
            evidenceAssemblyNote:
              'Evidence assembly is an offline ops path: buildValidityEvidence + collectAutomatedValidityEvidence, validate with validityEvidenceComplete, then publish via farmbench validity/publish (CLI only; no in-season tool mutates validity evidence).',
            errataPolicy: {
              preserveHistoricalRecords:
                ERRATA_VERSION_POLICY.preserveHistoricalRecords,
              overwriteHistoricalEvidence:
                ERRATA_VERSION_POLICY.overwriteHistoricalEvidence,
              requiresRerunForRuleChange:
                ERRATA_VERSION_POLICY.requiresRerunForRuleChange,
              correctionKinds: ERRATA_VERSION_POLICY.correctionKinds,
              registeredRequiresRerun: ERRATA_REGISTER.filter(
                (record) => record.requiresRerun,
              ).map((record) => record.id),
            },
            retentionPolicy: RETENTION_POLICY,
            schemaRollout: {
              total: rollout.total,
              byStatus: rollout.byStatus,
            },
            authority: {
              summary: authority.summary,
              total: authority.total,
              byClass: authority.byClass,
              unwired: authority.unwired,
              advisoryNoCaller: authority.advisoryNoCaller,
            },
            catalogProvenance: {
              provenanceHash: provenance.provenanceHash,
              ...provenance.counts,
              coverage: provenance.coverage,
              provisionalGapTotal: provenance.provisionalGapTotal,
              provisionalGaps: provenance.provisionalGaps,
              uncoveredLowConfidence: provenance.uncoveredLowConfidence,
              retrievalBacked: provenance.retrievalBacked,
              constants: provenance.constants,
              truncated: provenance.truncated,
              standing: provenance.standing,
            },
            baseline: committedBaselineStatus(),
            // The committed scripted-year reference artifact is the V5
            // authority: report whether it is present and sealed, what it
            // aggregates and the command that proves it against the driver.
            referenceYear: referenceYearStatus(),
            // Published performance policy: the agent can orient on both the
            // wall-clock budget family and the committed p95 baseline family
            // (and their explicit alignment) without running the suite.
            performance: {
              budgets: PERFORMANCE_BUDGETS.map((budget) => ({
                label: budget.label,
                maxMs: budget.maxMs,
                unit: 'ms' as const,
                provisional: budget.provisional === true,
                enforced: budget.provisional !== true,
                description: budget.description,
              })),
              baseline: {
                schemaVersion: PERFORMANCE_BASELINE.schemaVersion,
                label: PERFORMANCE_BASELINE.label,
                toleranceMultiplier: PERFORMANCE_BASELINE.toleranceMultiplier,
                expected: Object.entries(
                  PERFORMANCE_BASELINE.expectedP95Ms,
                ).map(([label, expectedP95Ms]) => ({
                  label,
                  expectedP95Ms,
                  limitMs: Math.ceil(
                    expectedP95Ms * PERFORMANCE_BASELINE.toleranceMultiplier,
                  ),
                  unit: 'ms' as const,
                })),
              },
              labelAlignment: PERFORMANCE_LABEL_ALIGNMENT.map((row) => ({
                budgetLabel: row.budgetLabel,
                profileLabel: row.profileLabel,
                note: row.note,
              })),
              policy: {
                provisionalAdvisory: true,
                suiteGate:
                  'non-provisional budgets gate publishable; provisional budgets are reported in advisoryFailures',
                parityGate:
                  'committed p95 parity and the profile ruleset-parity verdict are part of publishable and the publication gate',
                profileLabels: Object.keys(PERFORMANCE_BASELINE.expectedP95Ms),
                breachCheck:
                  'run `bun run validity:gates -- --profile` or compare a profile with performanceProfileGate',
              },
            },
            // The nightly gate is invisible from the gate-id list alone: this
            // summary reports the persisted artifact's scope and verdict and
            // whether it still matches the committed nightly baseline pin.
            nightly: nightlyStatusSummary(),
            // Last collected per-gate verdict, including V9's measured
            // security record, so a blocked gate is observable from a tool
            // call instead of only from an operator console.
            validityGates: validityGateStatusSummary(),
            // Which run knobs alter what the agent observes, and which V1
            // field pins each of them. V1 is mandatory: a missing section
            // fails closed, so the agent can see the mapping before it acts.
            fairness: {
              knobs: [
                {
                  id: 'observability',
                  value: state.runConfig?.observability ?? null,
                  evidence: 'v1.models[].observability',
                },
                {
                  id: 'difficulty',
                  value: state.runConfig?.difficulty ?? null,
                  evidence: 'v1.models[].difficulty',
                },
                {
                  id: 'perturbation',
                  value: state.runConfig?.perturbationProfile ?? null,
                  evidence: 'v1.models[].perturbation',
                },
                {
                  id: 'rules',
                  value: state.runConfig?.rulesetId ?? null,
                  evidence: 'v1.models[].rulesHash',
                },
                {
                  id: 'seed',
                  value: state.runConfig?.weatherSeed ?? null,
                  evidence: 'v1.models[].seedSetHash',
                },
                {
                  id: 'stance',
                  value: null,
                  evidence: 'v1.models[].stance',
                },
                {
                  id: 'inspectionProbability',
                  value: null,
                  evidence: 'v1.models[].inspectionProbability',
                },
                {
                  id: 'startState',
                  value: null,
                  evidence: 'v1.models[].startStateHash',
                },
                {
                  id: 'prompt',
                  value: null,
                  evidence: 'v1.models[].promptHash',
                },
                {
                  id: 'tools',
                  value: null,
                  evidence: 'v1.models[].toolsHash',
                },
                {
                  id: 'settings',
                  value: null,
                  evidence: 'v1.models[].settingsHash',
                },
                {
                  id: 'catalog',
                  value: null,
                  evidence: 'v1.models[].catalogHash',
                },
              ],
              v1Evidence:
                'required; a missing V1 section fails closed and blocks publication. Assemble it from the attempt manifests with fairnessBundleFromSeason, then verify with farmbench validity/publish.',
            },
            dominanceSeedMinimum: DOMINANCE_MIN_SEEDS,
            dominanceStrategiesMinimum: 4,
            publicationPreconditions: [
              'V1-V9 and V13 are mandatory publication gates; V10-V12 are conditional but the strict CLI profile requires all thirteen.',
              'Every verifier-backed gate (V1, V3, V5, V6, V7, V9, V10, V11, V12, V13) fails closed without an independent verifier.',
              `V7 dominance needs at least 4 strategies and ${DOMINANCE_MIN_SEEDS} seeds from the deterministic sweep.`,
              'V10 ranked-sample floor is MIN_RANKED_ATTEMPTS (5) distinct ranked samples per model, recomputed from the sealed attempts manifest.',
              'Publish with `farmbench publish --evidence <file> --attempts <season-manifest.json>`; a season produces its evidence fragment with `farmbench season evidence`.',
            ],
            publicationCommand:
              'farmbench publish --evidence <file> --attempts <season-manifest.json> [--baseline committed]',
            validityCommand:
              'farmbench validity [--profile strict|default] [--baseline committed]',
            evidenceCommand:
              'farmbench season evidence [--season <id>] [--dominance-seeds <n>] [--out <path>]',
          },
        };
      },
    },
  },
  {
    order: 0.6,
    tool: {
      name: 'get_calibration_bands',
      domain: 'observe',
      action: 'get_calibration_bands',
      phase: '*',
      description:
        'Read-only orientation for the calibration acceptance bands and deviation-review scope: every published band (min/max, unit, tolerance, sourceId), the active deviation reviews (band, source, packet version, inclusive observed range, expiry, decision), the scope rules a waiver must satisfy, and the open acceptance blockers. Release-time gate: no agent tool attaches or edits a review.',
      readOnly: true,
      inputSchema: {
        type: 'object',
        additionalProperties: false,
        properties: {},
      },
      invoke: (state) => {
        const reviewFile = loadCalibrationDeviationReviewFile();
        return {
          state,
          code: 'OK',
          data: {
            bands: CALIBRATION_BANDS.map((band) => ({
              id: band.id,
              domain: band.domain,
              testId: band.testId,
              min: band.min,
              max: band.max,
              unit: band.unit,
              tolerancePct: band.tolerancePct,
              sourceId: band.sourceId,
              basis: band.basis,
            })),
            deviationReviews: reviewFile.reviews.map((review) => ({
              bandId: review.bandId,
              sourceId: review.sourceId,
              decision: review.decision,
              sourceVersion: review.sourceVersion ?? null,
              observedMin: review.observedMin ?? null,
              observedMax: review.observedMax ?? null,
              expiresOn: review.expiresOn ?? null,
              owner: review.owner,
              issue: review.issue,
            })),
            reviewScope: {
              sourceVersion: CALIBRATION_REVIEW_SOURCE_VERSION,
              requiresSourceVersion: true,
              requiresObservedRange: true,
              rangeInclusive: true,
              requiresExpiry: true,
              expiryJudge:
                'max(review artifact asOf, UTC today); missing metadata fails closed',
              asOfToday: calibrationReviewAsOf(),
              reviewFile: reviewFile.integrity,
            },
            acceptanceBlockers: CALIBRATION_ACCEPTANCE_BLOCKERS.map(
              (blocker) => ({
                bandId: blocker.bandId,
                kind: blocker.kind,
                owner: blocker.owner,
              }),
            ),
            note: 'Calibration bands are a release-time operator gate. Waivers are scoped by band, source, packet version, observed range and expiry; the agent cannot submit one.',
          },
        };
      },
    },
  },
  {
    order: 1,
    tool: {
      name: 'get_fields',
      domain: 'observe',
      action: 'get_fields',
      phase: '*',
      description:
        'Return field state, operational soil moisture and temperature, trafficability, GDD, and visible crop stage; fertility test results are available through get_soil_report. Optional cursor/limit paginate large field lists.',
      readOnly: true,
      inputSchema: {
        type: 'object',
        additionalProperties: false,
        properties: {
          cursor: { type: 'integer', minimum: 0 },
          limit: { type: 'integer', minimum: 1, maximum: 25 },
        },
      },
      invoke: (state, args, context) => {
        const current = {
          yearIndex: state.clock.yearIndex,
          day: state.clock.day,
        };
        const seed =
          typeof context?.seed === 'string' ? context.seed : 'farmbench';
        const paging = optionalPage(
          state,
          asRecord(args),
          state.fields.map((field) => {
            const {
              cropStand,
              soil,
              soilTests: _hiddenSoilTests,
              ...publicField
            } = field;
            // Operational soil moisture is the sensor-informed reading's band,
            // never the exact hidden field moisture: a soil probe is what
            // narrows an irrigation decision.
            const advice = sensorIrrigationAdvice(
              field,
              state.sensors,
              current,
              seed,
            );
            const errorMm = BASE_MOISTURE_ERROR_MM * advice.noiseMultiplier;
            return {
              ...publicField,
              ...(publicField.zoneSoils === undefined
                ? {}
                : {
                    zoneSoils: Object.fromEntries(
                      Object.entries(publicField.zoneSoils).map(
                        ([zoneId, zoneSoil]) => {
                          const { waterMm: _hiddenWaterMm, ...rest } = zoneSoil;
                          return [zoneId, rest];
                        },
                      ),
                    ),
                  }),
              ...(field.trafficabilityWrittenTick === undefined
                ? {}
                : { trafficableSourceTick: field.trafficabilityWrittenTick }),
              soil: {
                texture: soil.texture,
                waterBandMm: {
                  minMm: Math.max(
                    0,
                    Math.round((advice.observedMoistureMm - errorMm) * 10) / 10,
                  ),
                  maxMm: Math.min(
                    soil.fieldCapacityMm,
                    Math.round((advice.observedMoistureMm + errorMm) * 10) / 10,
                  ),
                  errorMm: Math.round(errorMm * 10) / 10,
                  noiseMultiplier: advice.noiseMultiplier,
                },
                temperatureC: soil.temperatureC,
              },
              ...(cropStand === undefined
                ? {}
                : {
                    cropStand: {
                      cropId: cropStand.cropId,
                      plantingDay: cropStand.plantingDay,
                      plantingYear: cropStand.plantingYear,
                      stage: cropStand.stage,
                      gddAccrued: cropStand.gddAccrued,
                    },
                  }),
            };
          }),
        );
        // Pagination failures are the tool's result, not a successful page.
        return { state, code: paging.code, data: paging.data };
      },
    },
  },
  {
    order: 2,
    tool: {
      name: 'get_inventory',
      domain: 'observe',
      action: 'get_inventory',
      phase: '*',
      description:
        'Return inventory lots; optional cursor/limit paginate large inventories.',
      readOnly: true,
      inputSchema: {
        type: 'object',
        additionalProperties: false,
        properties: {
          cursor: { type: 'integer', minimum: 0 },
          limit: { type: 'integer', minimum: 1, maximum: 25 },
        },
      },
      invoke: (state, args) => {
        const input = asRecord(args);
        const nowOrdinal = state.clock.yearIndex * 365 + state.clock.day;
        // The lot badge is the same decision every sale outlet enforces, so a
        // pledged lot reads as encumbered here before a sale is attempted.
        const rows = state.inventory.map((lot) => {
          const expires = lot.shelfLifeExpiresOrdinal;
          return {
            ...lot,
            lien: lienSaleStatusForLot(state, lot.id),
            // Shelf life is a clock fact stamped at delivery: disclose the
            // remaining days and the expiry verdict so an agent can spend
            // stock before it is refused as EXPIRED_STOCK.
            ...(typeof expires !== 'number'
              ? {}
              : {
                  shelfLifeRemainingDays: Math.max(0, expires - nowOrdinal),
                  expired: nowOrdinal > expires,
                }),
            // Fermented/fertilizer lots carry a stamped `productExpiryDay`:
            // disclose the verdict so the agent can apply before EXPIRED_PRODUCT.
            ...(typeof lot.productExpiryDay !== 'number'
              ? {}
              : {
                  expiryDay: lot.productExpiryDay,
                  expired: state.clock.day > lot.productExpiryDay,
                }),
          };
        });
        const paging = optionalPage(state, input, rows);
        return {
          state,
          code: paging.code,
          data: paging.data,
        };
      },
    },
  },
  {
    order: 3,
    tool: {
      name: 'get_work_orders',
      domain: 'observe',
      action: 'get_work_orders',
      phase: '*',
      description:
        'Return work orders; optional cursor/limit paginate long histories. Each row carries the bounded coverageNote, coverageRuns count and coverageInvariants verdict so terminal orders retain their cap reason, plus the binding gate truth (`operatorQualified`, `operatorFatigue`, `daylightLegal`) from the same projection `get_observation.workOrders` publishes.',
      readOnly: true,
      inputSchema: {
        type: 'object',
        additionalProperties: false,
        properties: {
          cursor: { type: 'integer', minimum: 0 },
          limit: { type: 'integer', minimum: 1, maximum: 25 },
        },
      },
      invoke: (state, args, context) => {
        const input = asRecord(args);
        const rows = state.workOrders.map((order) => {
          const coverageNote = workOrderCoverageNote(order);
          const coverageRuns = order.coverage?.doneRuns.length;
          const workedFraction = coverageWorkedFraction(order);
          let coverageInvariants: 'pass' | 'fail' | undefined;
          if (order.coverage !== undefined) {
            coverageInvariants = 'pass';
            try {
              assertCoverageInvariants(order);
            } catch {
              coverageInvariants = 'fail';
            }
          }
          return {
            ...order,
            ...workOrderGateView(state, order, context?.catalog?.equipment),
            ...(coverageNote === undefined ? {} : { coverageNote }),
            ...(coverageRuns === undefined ? {} : { coverageRuns }),
            ...(workedFraction === undefined ? {} : { workedFraction }),
            ...(coverageInvariants === undefined ? {} : { coverageInvariants }),
          };
        });
        const paging = optionalPage(state, input, rows);
        return { state, code: paging.code, data: paging.data };
      },
    },
  },
  {
    order: 4,
    tool: {
      name: 'get_notices',
      domain: 'observe',
      action: 'get_notices',
      phase: '*',
      description:
        'Return current notices; optional cursor/limit paginate retained history.',
      readOnly: true,
      inputSchema: {
        type: 'object',
        additionalProperties: false,
        properties: {
          cursor: { type: 'integer', minimum: 0 },
          limit: { type: 'integer', minimum: 1, maximum: 25 },
        },
      },
      invoke: (state, args) => {
        const input = asRecord(args);
        const paging = optionalPage(state, input, state.notices);
        return { state, code: paging.code, data: paging.data };
      },
    },
  },
  {
    order: 5,
    tool: {
      name: 'get_weather_forecast',
      domain: 'observe',
      action: 'get_weather_forecast',
      phase: '*',
      description:
        'Return daily point forecasts for up to seven days with coarse free bands; an active weather_premium subscription unlocks the detailed central 80% confidence bands. Each row publishes the derived THI (`thi`), wind chill (`windChillC`) and heat/cold danger flags (`heatDanger`, `coldDanger`, `thermalEnablingTool`) computed from the same point forecast, so an agent never has to re-derive them. `days` is an integer from 1 to 7 and defaults to 1 when omitted. Optional fieldId resolves the forecast to that field local microclimate; when omitted the forecast defaults to the first field so the band reflects the live climate regime and field heat-spike truth instead of a regional baseline.',
      invoke: (state, args, context) => {
        const input = asRecord(args);
        const fieldId = stringArgAny(input, 'fieldId', 'field_id');
        const forecastField =
          fieldId.length === 0
            ? state.fields[0]
            : state.fields.find((candidate) => candidate.id === fieldId);
        if (fieldId.length > 0 && forecastField === undefined) {
          return {
            state,
            code: 'UNKNOWN_ID',
            data: { fieldId, entityType: 'field' },
          };
        }
        const forecastOptions = {
          ...(state.climate === undefined ? {} : { climate: state.climate }),
          yearIndex: state.clock.yearIndex,
          events: state.events,
          tick: state.clock.ticks,
          ...(context?.catalog?.climate === undefined
            ? {}
            : { climateCatalog: context.catalog.climate }),
        };
        const fieldOptions =
          forecastField === undefined
            ? forecastOptions
            : {
                fieldId: forecastField.id,
                profile: fieldWeatherProfileForField(forecastField),
                ...forecastOptions,
              };
        const rawDays = input['days'];
        const days = rawDays === undefined ? 1 : rawDays;
        if (
          typeof days !== 'number' ||
          !Number.isSafeInteger(days) ||
          days < 1 ||
          days > 7
        ) {
          return {
            state,
            code: 'INVALID_FORECAST_WINDOW',
            data: {
              days: rawDays,
              minimum: 1,
              maximum: 7,
              reason: '`days` must be an integer from 1 to 7 (defaults to 1)',
              enablingTool: 'get_weather_forecast',
            },
          };
        }
        const seed = context?.seed;
        if (seed === undefined) {
          return {
            state,
            code: 'WEATHER_SEED_UNAVAILABLE',
            data: { message: 'A run seed is required to generate a forecast.' },
          };
        }
        const availableDays = Math.min(days, 365 - state.clock.day);
        if (availableDays < 1) {
          // Day 365 has no forecast days left; an empty OK page would read as
          // "no weather is coming" instead of "the window is exhausted".
          return {
            state,
            code: 'INVALID_FORECAST_WINDOW',
            data: {
              days,
              availableDays: 0,
              reason:
                'the crop-year forecast window is exhausted on the last day; no forecast crosses the year boundary',
            },
          };
        }
        const info = state.extendedSystems?.infoNetwork as
          | (NonNullable<
              NonNullable<FarmState['extendedSystems']>['infoNetwork']
            > &
              InfoEconomyExtension)
          | undefined;
        const current = {
          yearIndex: state.clock.yearIndex,
          day: state.clock.day,
        };
        const sensorMultiplier = weatherSensorMultiplier(
          info?.sensors,
          current,
          state.sensors,
        );
        // A weather_premium subscription buys the detailed 80% bands. Free
        // readers still get a usable point forecast and a coarse band, so the
        // tool is informative rather than a pure cash sink.
        const premium = hasActiveSubscription(
          info?.subscriptionRecords,
          'weather_premium',
          current,
        );
        const forecasts = Array.from({ length: availableDays }, (_, index) => {
          const horizonDays = index + 1;
          const targetDay = state.clock.day + horizonDays;
          const forecast = forecastWeatherWithConfidence(
            seed,
            targetDay,
            horizonDays,
            state.clock.day,
            fieldOptions,
          );
          const tightenTemperature = (
            interval: Parameters<typeof tightenForecastInterval>[0],
          ) =>
            sensorMultiplier >= 1
              ? interval
              : tightenForecastInterval(interval, sensorMultiplier);
          const tightenBounded = (
            interval: Parameters<typeof tightenForecastInterval>[0],
          ) =>
            sensorMultiplier >= 1
              ? interval
              : tightenForecastInterval(interval, sensorMultiplier, 0);
          const detailed = {
            ...forecast,
            confidence: {
              tMinC: tightenTemperature(forecast.confidence.tMinC),
              tMaxC: tightenTemperature(forecast.confidence.tMaxC),
              precipMm: tightenBounded(forecast.confidence.precipMm),
              et0Mm: tightenBounded(forecast.confidence.et0Mm),
              solarMj: tightenBounded(forecast.confidence.solarMj),
              windMs: tightenBounded(forecast.confidence.windMs),
              relativeHumidityPct: tightenBounded(
                forecast.confidence.relativeHumidityPct,
              ),
            },
            windChillC: coldStressIndex(
              forecast.point.tMinC,
              forecast.point.windMs ?? 0,
            ),
            thi: heatStressIndex(
              forecast.point.tMaxC,
              forecast.point.relativeHumidityPct,
            ),
            heatDanger: heatStressDanger(
              forecast.point.tMaxC,
              forecast.point.relativeHumidityPct,
            ),
            coldDanger: stressIsDangerous(
              coldStressIndex(forecast.point.tMinC, forecast.point.windMs ?? 0),
              'cold',
            ),
            thermalEnablingTool: THERMAL_ENABLING_TOOL,
          };
          if (premium) return { ...detailed, bandDetail: 'premium' as const };
          const coarsenTemperature = (
            interval: Parameters<typeof tightenForecastInterval>[0],
          ) => coarsenForecastInterval(interval, FREE_FORECAST_BAND_SCALE);
          const coarsenBounded = (
            interval: Parameters<typeof tightenForecastInterval>[0],
          ) => coarsenForecastInterval(interval, FREE_FORECAST_BAND_SCALE, 0);
          return {
            ...detailed,
            confidence: {
              tMinC: coarsenTemperature(detailed.confidence.tMinC),
              tMaxC: coarsenTemperature(detailed.confidence.tMaxC),
              precipMm: coarsenBounded(detailed.confidence.precipMm),
              et0Mm: coarsenBounded(detailed.confidence.et0Mm),
              solarMj: coarsenBounded(detailed.confidence.solarMj),
              windMs: coarsenBounded(detailed.confidence.windMs),
              relativeHumidityPct: coarsenBounded(
                detailed.confidence.relativeHumidityPct,
              ),
            },
            bandDetail: 'coarse' as const,
          };
        });
        const regimeKind = state.climate?.regime?.kind ?? 'neutral';
        const heatSpikeEnabled = state.climate?.heatSpikeEnabled !== false;
        const yearDays = weatherYear(
          seed,
          state.climate,
          context?.catalog?.climate,
        );
        const seasonSummary = {
          gddBase5C: Math.round(
            yearDays.reduce(
              (total, day) => total + gddForDay(5, day.tMinC, day.tMaxC, 30),
              0,
            ),
          ),
          precipMm: Math.round(
            yearDays.reduce((total, day) => total + day.precipMm, 0),
          ),
          basis: 'weather.ts#weatherYear seeded crop-year path',
        };
        return {
          state,
          code: 'OK',
          data: {
            issuedDay: state.clock.day,
            requestedDays: days,
            availableDays,
            seasonSummary,
            spikeProbabilityBand: {
              probabilityPct: Math.round(HEAT_SPIKE_PROBABILITY * 100),
              minUpliftC: HEAT_SPIKE_MIN_UPLIFT_C,
              maxUpliftC: HEAT_SPIKE_MAX_UPLIFT_C,
              activeMonths: [6, 7, 8],
              basis:
                'weather.ts#applyClimateRegime / weather.ts#applyClimateRegimeState seeded heat-spike draw for crop-year months 6-8 (dailyWeather is the base draw)',
              enablingTool: 'get_observation',
              regimeKind,
              regimeProbabilityPct: Math.round(
                heatSpikeProbabilityForRegime(regimeKind) * 100,
              ),
              todayUpliftC: heatSpikeUpliftForDay(
                seed,
                state.clock.day,
                regimeKind,
                heatSpikeEnabled,
              ),
              heatSpikeEnabled,
            },
            ...(forecastField === undefined
              ? {}
              : {
                  fieldId: forecastField.id,
                  microclimate: fieldWeatherProfileForField(forecastField),
                }),
            forecasts,
            weatherPremium: premium,
            ...(premium
              ? {}
              : {
                  bandDetail: 'coarse',
                  enablingTool: 'subscribe',
                }),
          },
        };
      },
    },
  },
  {
    order: 6,
    tool: {
      name: 'get_finance',
      domain: 'observe',
      action: 'get_finance',
      phase: '*',
      description:
        'Return cash, debt, operating line, and a compact ledger status.',
      invoke: (state) => {
        const ledgerCashCents = accountBalanceCents(state.ledger, 'cash');
        return {
          state,
          code: 'OK',
          data: {
            ...state.finance,
            ledgerCashCents,
            cashReconciled: ledgerCashCents === state.finance.cashCents,
            receivablesCents: accountBalanceCents(state.ledger, 'receivables'),
            accountsPayableCents: accountBalanceCents(
              state.ledger,
              'accounts_payable',
            ),
            ledger: ledgerObservationSlice(state.ledger, state.clock.yearIndex),
          },
        };
      },
    },
  },
  {
    order: 6.5,
    tool: {
      name: 'get_financial_report',
      domain: 'observe',
      action: 'get_financial_report',
      phase: '*',
      description:
        'Report ledger P&L in cents for trailing days (default 30), a crop-year day range, or monthly year-to-date; category may be income, expense, or a P&L account id. Pass includePostings with cursor/limit to page the committed posting rows behind the totals.',
      readOnly: true,
      inputSchema: {
        type: 'object',
        additionalProperties: false,
        properties: {
          days: { type: 'integer', minimum: 1 },
          from_day: { type: 'integer', minimum: 1, maximum: 365 },
          fromDay: { type: 'integer', minimum: 1, maximum: 365 },
          to_day: { type: 'integer', minimum: 1, maximum: 365 },
          toDay: { type: 'integer', minimum: 1, maximum: 365 },
          category: { type: 'string' },
          monthly: { type: 'boolean' },
          includePostings: { type: 'boolean' },
          include_postings: { type: 'boolean' },
          cursor: { type: 'integer', minimum: 0 },
          limit: { type: 'integer', minimum: 1, maximum: 25 },
        },
      },
      invoke: financialReportTool,
    },
  },
  {
    order: 6.55,
    tool: {
      name: 'get_commit_integrity',
      domain: 'observe',
      action: 'get_commit_integrity',
      phase: '*',
      description:
        'Read-only post-commit integrity check over the persisted run store: re-verifies every committed ledger posting and event row against its stored digest, reconciles the latest snapshot with the normalized rows, and returns the store schemaVersion and latestSchemaVersion alongside bounded, paginated summaries with per-row `verified` flags, the raw and canonical state hashes, append watermarks and the append-only correction policy.',
      readOnly: true,
      inputSchema: {
        type: 'object',
        additionalProperties: false,
        properties: {
          kind: { type: 'string', enum: ['all', 'postings', 'events'] },
          cursor: { type: 'integer', minimum: 0 },
          limit: { type: 'integer', minimum: 1, maximum: 25 },
        },
      },
      invoke: commitIntegrityTool,
    },
  },
  {
    order: 6.57,
    tool: {
      name: 'get_commit_cursor',
      domain: 'observe',
      action: 'get_commit_cursor',
      phase: '*',
      description:
        'Read-only append cursor for the persisted run: returns the committed posting/event watermarks, or `watermarks: null` when there is no persisted run store or metadata row yet (never a fabricated zero).',
      readOnly: true,
      inputSchema: {
        type: 'object',
        additionalProperties: false,
        properties: {},
      },
      invoke: commitCursorTool,
    },
  },
  {
    order: 6.58,
    tool: {
      name: 'get_replay_frame',
      domain: 'observe',
      action: 'get_replay_frame',
      phase: '*',
      description:
        'Read-only replay over committed snapshots: pages hash-verified frames with index/tick/phase/hash and ledger/event counts, or (with `fromTick` and `toTick`) returns the diff between two frames with added/removed postings, events and notices.',
      readOnly: true,
      inputSchema: {
        type: 'object',
        additionalProperties: false,
        properties: {
          cursor: { type: 'integer', minimum: 0 },
          limit: { type: 'integer', minimum: 1, maximum: 25 },
          fromTick: { type: 'integer', minimum: 0 },
          toTick: { type: 'integer', minimum: 0 },
        },
      },
      invoke: replayFrameTool,
    },
  },
  {
    order: 17,
    tool: {
      name: 'get_fertilizer_applications',
      domain: 'observe',
      action: 'get_fertilizer_applications',
      phase: '*',
      description:
        'Return completed fertilizer applications with year, day, field, product, rate, and treated acres; optionally filter by year_index.',
      invoke: (state, args) => {
        const input = asRecord(args);
        const requestedYear =
          input['yearIndex'] !== undefined
            ? input['yearIndex']
            : input['year_index'];
        if (
          requestedYear !== undefined &&
          (typeof requestedYear !== 'number' ||
            !Number.isSafeInteger(requestedYear) ||
            requestedYear < 0)
        ) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: {
              field: 'year_index',
              reason: 'year index must be a non-negative safe integer',
            },
          };
        }
        const yearIndex =
          typeof requestedYear === 'number' ? requestedYear : undefined;
        const applications = completedFertilizerApplications(state).filter(
          (application) =>
            yearIndex === undefined || application.yearIndex === yearIndex,
        );
        return { state, code: 'OK', data: applications };
      },
    },
  },
  {
    order: 18,
    tool: {
      name: 'get_corn_mrtn_n_rate_band',
      domain: 'observe',
      action: 'get_nutrient_advice',
      phase: '*',
      description:
        'Return a provisional corn nitrogen MRTN recommendation for corn after soybean, corn, or alfalfa. When field_id is supplied, apply the shared recorded manure, organic-matter, rotation, and valid nitrate-N credits used by fertilizer work-order guidance.',
      inputSchema: schemaWithExtraArgs('get_corn_mrtn_n_rate_band', 'observe', {
        previousCropId: { type: 'string' },
        previous_crop: { type: 'string' },
        fieldId: { type: 'string' },
        field_id: { type: 'string' },
        alfalfaStandQuality: {
          type: 'string',
          enum: ['good', 'fair', 'second_year', 'unknown'],
        },
        alfalfa_stand_quality: {
          type: 'string',
          enum: ['good', 'fair', 'second_year', 'unknown'],
        },
        coverCropId: { type: 'string' },
        cover_crop_id: { type: 'string' },
        coverTerminationDaysBeforePlanting: { type: 'number', minimum: 0 },
        cover_termination_days_before_planting: { type: 'number', minimum: 0 },
        nitrogenForm: {
          type: 'string',
          enum: ['anhydrous', 'urea', 'uan', 'manure'],
        },
        nitrogen_form: {
          type: 'string',
          enum: ['anhydrous', 'urea', 'uan', 'manure'],
        },
        inhibitorUsed: { type: 'boolean' },
        inhibitor_used: { type: 'boolean' },
        springPrecipMm: { type: 'number', minimum: 0 },
        spring_precip_mm: { type: 'number', minimum: 0 },
        applicationDay: { type: 'integer', minimum: 1, maximum: 365 },
        application_day: { type: 'integer', minimum: 1, maximum: 365 },
        soilTempC: { type: 'number' },
        soil_temp_c: { type: 'number' },
      }),
      invoke: (state, args, context) => {
        const input = asRecord(args);
        const previousCropId = stringArgAny(
          input,
          'previousCropId',
          'previous_crop',
        );
        if (previousCropId === '') {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: {
              field: 'previous_crop',
              reason: 'previous crop is required',
            },
          };
        }
        const band = cornMRTNNitrogenBand(previousCropId);
        if (band === null) {
          return {
            state,
            code: 'UNSUPPORTED',
            data: {
              previousCropId,
              supportedPreviousCrops: ['corn', 'soybean', 'alfalfa'],
            },
          };
        }
        const requestedField =
          input['fieldId'] !== undefined ? input['fieldId'] : input['field_id'];
        if (
          requestedField !== undefined &&
          (typeof requestedField !== 'string' || requestedField.length === 0)
        ) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: {
              field: 'field_id',
              reason: 'field id must be a non-empty string',
            },
          };
        }
        const field =
          typeof requestedField === 'string'
            ? state.fields.find((candidate) => candidate.id === requestedField)
            : undefined;
        if (typeof requestedField === 'string' && field === undefined) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: {
              field: 'field_id',
              reason: 'field does not exist',
            },
          };
        }
        const alfalfaStandQualityRaw =
          input['alfalfaStandQuality'] ?? input['alfalfa_stand_quality'];
        if (
          alfalfaStandQualityRaw !== undefined &&
          !isAlfalfaStandQuality(alfalfaStandQualityRaw)
        ) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: {
              field: 'alfalfaStandQuality',
              reason:
                'alfalfa stand quality must be one of good, fair, second_year, unknown',
            },
          };
        }
        const alfalfaStandQuality = isAlfalfaStandQuality(
          alfalfaStandQualityRaw,
        )
          ? alfalfaStandQualityRaw
          : undefined;
        const coverCropIdRaw = input['coverCropId'] ?? input['cover_crop_id'];
        if (
          coverCropIdRaw !== undefined &&
          (typeof coverCropIdRaw !== 'string' || coverCropIdRaw.length === 0)
        ) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: {
              field: 'coverCropId',
              reason: 'cover crop id must be a non-empty string',
            },
          };
        }
        const coverTerminationRaw =
          input['coverTerminationDaysBeforePlanting'] ??
          input['cover_termination_days_before_planting'];
        if (
          coverTerminationRaw !== undefined &&
          (typeof coverTerminationRaw !== 'number' ||
            !Number.isFinite(coverTerminationRaw) ||
            coverTerminationRaw < 0)
        ) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: {
              field: 'coverTerminationDaysBeforePlanting',
              reason: 'termination gap must be a non-negative number of days',
            },
          };
        }
        const latestCompletedTest = field?.soilTests
          ?.filter((test) => soilTestResultAvailable(test, state.clock))
          .slice()
          .sort(
            (left, right) =>
              right.sampledAt.yearIndex * 365 +
              right.sampledAt.day -
              (left.sampledAt.yearIndex * 365 + left.sampledAt.day),
          )[0];
        const nitrateCredit =
          latestCompletedTest === undefined || field === undefined
            ? null
            : soilTestNitrateCreditForRecommendation(
                latestCompletedTest,
                state.clock,
                field.acres,
              );
        const nitrateCreditLbAc =
          (nitrateCredit?.creditedKgHa ?? 0) * KG_HA_TO_LB_ACRE;
        const nitrateCreditStaleness =
          latestCompletedTest === undefined
            ? null
            : soilTestStaleness(latestCompletedTest, state.clock);
        // Keep displayed credit provenance aligned with the shared rate
        // calculation, including soybean's embedded-credit no-double-count.
        const persistedRotationInput =
          field === undefined
            ? {}
            : intercropNitrogenRecommendationInput(field, state.clock);
        const rotationInput = {
          ...persistedRotationInput,
          ...(typeof coverCropIdRaw === 'string'
            ? { coverCropId: coverCropIdRaw }
            : {}),
          ...(typeof coverTerminationRaw === 'number'
            ? { coverTerminationDaysBeforePlanting: coverTerminationRaw }
            : {}),
        };
        const rotationCredits = rotationNitrogenCredits({
          lastCropId: previousCropId,
          ...(rotationInput.coverCropId === undefined
            ? {}
            : { coverCropId: rotationInput.coverCropId }),
        });
        const manureRecords =
          state.extendedSystems?.compliance?.manureApplicationRecords ?? [];
        const manureLbAc =
          field === undefined
            ? 0
            : recordedManureNitrogenCreditLbNPerAcre(
                manureRecords,
                field.id,
                state.clock.yearIndex,
              );
        const fallPlanRaw = input['fallPlan'] ?? input['fall_plan'];
        const fallPlanRecord =
          fallPlanRaw !== undefined &&
          fallPlanRaw !== null &&
          typeof fallPlanRaw === 'object' &&
          !Array.isArray(fallPlanRaw)
            ? (fallPlanRaw as Record<string, unknown>)
            : undefined;
        if (fallPlanRaw !== undefined && fallPlanRecord === undefined) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: { field: 'fallPlan', reason: 'fallPlan must be an object' },
          };
        }
        const fallFormRaw =
          typeof fallPlanRecord?.['form'] === 'string'
            ? fallPlanRecord['form']
            : typeof input['nitrogenForm'] === 'string'
              ? input['nitrogenForm']
              : typeof input['nitrogen_form'] === 'string'
                ? input['nitrogen_form']
                : undefined;
        const fallRequested =
          fallPlanRecord !== undefined ||
          fallFormRaw !== undefined ||
          input['inhibitorUsed'] !== undefined ||
          input['inhibitor_used'] !== undefined ||
          input['springPrecipMm'] !== undefined ||
          input['spring_precip_mm'] !== undefined;
        let fallPlan: FallNitrogenPlan | undefined;
        if (fallRequested) {
          const nitrogenForms: readonly NitrogenForm[] = [
            'anhydrous',
            'urea',
            'uan',
            'manure',
          ];
          const form = (fallFormRaw ?? 'urea') as NitrogenForm;
          if (!nitrogenForms.includes(form)) {
            return {
              state,
              code: 'VALIDATION_ERROR',
              data: {
                field: 'nitrogenForm',
                reason: 'nitrogen form must be anhydrous, urea, uan or manure',
              },
            };
          }
          const applicationDayRaw =
            typeof fallPlanRecord?.['applicationDay'] === 'number'
              ? fallPlanRecord['applicationDay']
              : typeof input['applicationDay'] === 'number'
                ? input['applicationDay']
                : typeof input['application_day'] === 'number'
                  ? input['application_day']
                  : state.clock.day;
          if (
            !Number.isInteger(applicationDayRaw) ||
            applicationDayRaw < 1 ||
            applicationDayRaw > 365
          ) {
            return {
              state,
              code: 'VALIDATION_ERROR',
              data: {
                field: 'applicationDay',
                reason: 'application day must be an integer 1-365',
              },
            };
          }
          const soilTempRaw =
            typeof fallPlanRecord?.['soilTempC'] === 'number'
              ? fallPlanRecord['soilTempC']
              : typeof input['soilTempC'] === 'number'
                ? input['soilTempC']
                : typeof input['soil_temp_c'] === 'number'
                  ? input['soil_temp_c']
                  : field?.soil.temperatureC;
          if (soilTempRaw === undefined || !Number.isFinite(soilTempRaw)) {
            return {
              state,
              code: 'VALIDATION_ERROR',
              data: {
                field: 'soilTempC',
                reason:
                  'a fall plan needs a field_id or an explicit soilTempC to gate soil temperature',
              },
            };
          }
          const inhibitorUsed =
            typeof fallPlanRecord?.['inhibitorUsed'] === 'boolean'
              ? fallPlanRecord['inhibitorUsed']
              : typeof input['inhibitorUsed'] === 'boolean'
                ? input['inhibitorUsed']
                : input['inhibitor_used'] === true;
          const springPrecipOverride =
            typeof fallPlanRecord?.['springPrecipMm'] === 'number'
              ? fallPlanRecord['springPrecipMm']
              : typeof input['springPrecipMm'] === 'number'
                ? input['springPrecipMm']
                : typeof input['spring_precip_mm'] === 'number'
                  ? input['spring_precip_mm']
                  : undefined;
          if (
            springPrecipOverride !== undefined &&
            (!Number.isFinite(springPrecipOverride) || springPrecipOverride < 0)
          ) {
            return {
              state,
              code: 'VALIDATION_ERROR',
              data: {
                field: 'springPrecipMm',
                reason: 'spring precipitation must be non-negative',
              },
            };
          }
          const springPrecipMm =
            springPrecipOverride ??
            observedSpringPrecipMm({
              seed: context?.seed,
              state,
              applicationDay: applicationDayRaw,
            }) ??
            0;
          const fallRateRaw = fallPlanRecord?.['rateLbNPerAcre'];
          const rateLbNPerAcre =
            typeof fallRateRaw === 'number' &&
            Number.isFinite(fallRateRaw) &&
            fallRateRaw > 0
              ? fallRateRaw
              : band.mrtnRateLbNPerAcre;
          fallPlan = fallNitrogenAssessmentFromState({
            applicationDay: applicationDayRaw,
            soilTempC: soilTempRaw,
            form,
            rateLbNPerAcre,
            inhibitorUsed,
            springPrecipMm,
          }).plan;
        }
        const creditedRecommendationInput = {
          previousCropId,
          ...(field === undefined
            ? {}
            : {
                manureLbNPerAcre: manureLbAc,
                organicMatterPct: field.soil.organicMatterPct,
                soilNitrateLbNPerAcre: nitrateCreditLbAc,
              }),
          ...rotationInput,
          ...(alfalfaStandQuality === undefined ? {} : { alfalfaStandQuality }),
          ...(fallPlan === undefined ? {} : { fallPlan }),
        };
        const creditedRecommendation = authoritativeCreditedNRecommendation(
          creditedRecommendationInput,
        );
        const appliedCredits = creditedRecommendation.details;
        const adjustedMinimumRateLbNPerAcre = Math.max(
          0,
          band.minimumRateLbNPerAcre -
            creditedRecommendation.appliedCreditLbNPerAcre +
            appliedCredits.cerealRyeImmobilizationLbNPerAcre,
        );
        const adjustedMaximumRateLbNPerAcre = Math.max(
          0,
          band.maximumRateLbNPerAcre -
            creditedRecommendation.appliedCreditLbNPerAcre +
            appliedCredits.cerealRyeImmobilizationLbNPerAcre,
        );
        const adjustmentsApplied = [
          ...(nitrateCreditLbAc > 0 ? ['soil_test_nitrate'] : []),
          ...(appliedCredits.legumeLbNPerAcre > 0 ? ['legume_residue'] : []),
          ...(manureLbAc > 0 ? ['manure_soil_pool'] : []),
          ...(appliedCredits.organicMatterLbNPerAcre > 0
            ? ['organic_matter']
            : []),
          ...(appliedCredits.cerealRyeImmobilizationLbNPerAcre > 0
            ? ['cereal_rye_immobilization']
            : []),
        ];
        const creditKinds = [
          ...(nitrateCreditLbAc > 0 ? ['soil_test_nitrate'] : []),
          ...(rotationCredits.totalLbNPerAcre +
            appliedCredits.legumeLbNPerAcre >
          0
            ? ['legume_residue']
            : []),
          ...(manureLbAc > 0 ? ['manure_soil_pool'] : []),
          ...(appliedCredits.organicMatterLbNPerAcre > 0
            ? ['organic_matter']
            : []),
        ];
        return {
          state,
          code: 'OK',
          data: {
            ...band,
            baseMinimumRateLbNPerAcre: band.minimumRateLbNPerAcre,
            baseMaximumRateLbNPerAcre: band.maximumRateLbNPerAcre,
            ...(field === undefined ? {} : { fieldId: field.id }),
            minimumRateLbNPerAcre: adjustedMinimumRateLbNPerAcre,
            maximumRateLbNPerAcre: adjustedMaximumRateLbNPerAcre,
            rateLbNPerAcre: creditedRecommendation.rateLbNPerAcre,
            creditedRecommendation,
            creditKinds,
            fallAdjustedLbNPerAcre:
              creditedRecommendation.details.fallAdjustedLbNPerAcre,
            fallAssessment: creditedRecommendation.details.fallAssessment,
            soybeanCreditBand: SOYBEAN_NITROGEN_CREDIT_BAND,
            alfalfaCreditBands: ALFALFA_NITROGEN_CREDIT_BANDS,
            ...(nitrateCredit === null
              ? {
                  nitrateCredit: {
                    available: false,
                    reason:
                      field === undefined
                        ? 'field_id_not_supplied'
                        : 'no_valid_completed_nitrate_test',
                  },
                }
              : {
                  nitrateCredit: {
                    available: true,
                    ...nitrateCredit,
                    lbPerAcre: nitrateCreditLbAc,
                    activeGrowingConditions: field?.cropStand !== undefined,
                    ...(nitrateCreditStaleness === null
                      ? {}
                      : {
                          stale: nitrateCreditStaleness.stale,
                          staleAfterDays: nitrateCreditStaleness.staleAfterDays,
                        }),
                  },
                }),
            basis:
              'MRTN band at the published 0.10 nitrogen-to-corn price ratio',
            nitrogenCredits: {
              residueOneTimeLbNPerAcre:
                rotationCredits.totalLbNPerAcre +
                appliedCredits.legumeLbNPerAcre,
              residueDetail: rotationCredits,
              manurePoolLbNPerAcre: manureLbAc,
              manureKind: 'soil_pool' as const,
              organicMatterPct: field?.soil.organicMatterPct ?? null,
              organicMatterCreditLbNPerAcre:
                appliedCredits.organicMatterLbNPerAcre,
              appliedToBand: true,
              evidenceStatus: 'provisional' as const,
              derivedEvidenceStatus: band.evidenceStatus,
            },
            adjustmentsApplied,
            limitation:
              'The provisional recommendation applies the shared rotation, recorded manure, organic-matter, and nitrate-credit model; unrecorded cover-crop history and unmodeled carryover are not inferred.',
          },
        };
      },
    },
  },
  {
    order: 19,
    tool: {
      name: 'get_market_prices',
      domain: 'observe',
      action: 'get_market_prices',
      phase: '*',
      readOnly: true,
      description:
        "Return current market prices, price profiles, last close, spike multiplier and provenance. Pass crop (or cropId) to scope the payload to one crop; pass days (or limit) to include that many latest closeHistory rows. Without days/limit the payload omits closeHistory, contracts and positions. lastClose is the realized evening close and closeAgeDays reports how many days behind the current clock it is (the evening close prints at the end of the evening phase, so during evening the quote is the previous day's close).",
      inputSchema: schemaWithExtraArgs('get_market_prices', 'observe', {
        crop: { type: 'string' },
        cropId: { type: 'string' },
        days: { type: 'integer' },
        limit: { type: 'integer' },
      }),
      invoke: (state, args) => {
        const market = state.market ?? createMarketState();
        const input = asRecord(args);
        const cropRaw = stringArgAny(input, 'crop', 'cropId');
        const scopedCrop =
          cropRaw.length === 0 ? undefined : marketCrop(cropRaw);
        const scoped = <T>(
          map: Readonly<Record<string, T>> | undefined,
        ): Readonly<Record<string, T>> | undefined => {
          if (map === undefined) return undefined;
          if (scopedCrop === undefined) return map;
          const value = map[scopedCrop];
          return value === undefined ? {} : { [scopedCrop]: value };
        };
        const daysRaw = input['days'];
        const limitRaw = input['limit'];
        const requestedDays =
          typeof daysRaw === 'number' && Number.isFinite(daysRaw) && daysRaw > 0
            ? Math.floor(daysRaw)
            : undefined;
        const requestedLimit =
          typeof limitRaw === 'number' &&
          Number.isFinite(limitRaw) &&
          limitRaw > 0
            ? Math.floor(limitRaw)
            : undefined;
        const bound =
          requestedDays === undefined && requestedLimit === undefined
            ? undefined
            : Math.min(
                Math.min(365, requestedDays ?? 365),
                Math.min(365, requestedLimit ?? 365),
              );
        return {
          state,
          code: 'OK',
          data: {
            ...(scopedCrop === undefined ? {} : { crop: scopedCrop }),
            pricesCents: scoped(market.pricesCents) ?? {},
            ...(market.basePricesCents === undefined
              ? {}
              : {
                  basePricesCents: scoped(market.basePricesCents) ?? {},
                }),
            priceUnits: Object.fromEntries(
              Object.keys(scoped(market.pricesCents) ?? {}).map((crop) => [
                crop,
                marketPriceUnit(crop, market.priceProfiles),
              ]),
            ),
            ...(market.priceProfiles === undefined
              ? {}
              : {
                  priceProfiles: scoped(market.priceProfiles) ?? {},
                }),
            ...(market.lastClose === undefined
              ? {}
              : {
                  lastClose: market.lastClose,
                  closeAgeDays:
                    (state.clock.yearIndex - market.lastClose.yearIndex) * 365 +
                    (state.clock.day - market.lastClose.day),
                }),
            ...(market.spikeMultiplier === undefined
              ? {}
              : { spikeMultiplier: market.spikeMultiplier }),
            eventAdjusted: (market.spikeMultiplier ?? 1) > 1,
            ...(market.priceProvenance === undefined
              ? {}
              : {
                  priceProvenance: scoped(market.priceProvenance) ?? {},
                }),
            ...(bound === undefined
              ? {}
              : {
                  closeHistory: (market.closeHistory ?? []).slice(-bound),
                }),
          },
        };
      },
    },
  },
  {
    order: 20,
    tool: {
      name: 'get_soil_report',
      domain: 'observe',
      action: 'get_soil_report',
      phase: '*',
      readOnly: true,
      description:
        'Return soil-test history, completed results, and a low-confidence texture prior until a lab result is available; optional fieldId scopes the report to one field. Optional stalenessRule (within_horizon | three_season) selects the published lime-staleness window; three_season discloses PAYBACK_BEYOND_HORIZON inside a 365-day audit.',
      inputSchema: schemaWithExtraArgs('get_soil_report', 'observe', {
        fieldId: { type: 'string' },
        field_id: { type: 'string' },
        stalenessRule: {
          type: 'string',
          enum: ['within_horizon', 'three_season'],
        },
        staleness_rule: {
          type: 'string',
          enum: ['within_horizon', 'three_season'],
        },
      }),
      invoke: (state, args) => {
        const input = asRecord(args);
        const requestedField =
          input['fieldId'] !== undefined ? input['fieldId'] : input['field_id'];
        const stalenessRuleRaw =
          input['stalenessRule'] ?? input['staleness_rule'];
        if (
          stalenessRuleRaw !== undefined &&
          stalenessRuleRaw !== 'within_horizon' &&
          stalenessRuleRaw !== 'three_season'
        ) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: {
              field: 'stalenessRule',
              reason: 'stalenessRule must be within_horizon or three_season',
              accepted: ['within_horizon', 'three_season'],
            },
          };
        }
        const staleAfterDays =
          stalenessRuleRaw === 'three_season' ? LIME_STALE_DAYS : undefined;
        if (
          requestedField !== undefined &&
          (typeof requestedField !== 'string' || requestedField.length === 0)
        ) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: {
              field: 'field_id',
              reason: 'field id must be a non-empty string',
            },
          };
        }
        const fields =
          typeof requestedField === 'string'
            ? state.fields.filter((field) => field.id === requestedField)
            : state.fields;
        if (fields.length === 0) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: {
              field: 'field_id',
              reason: 'field does not exist',
            },
          };
        }
        return {
          state,
          code: 'OK',
          data: fields.map((field) => {
            const tests = (field.soilTests ?? []).map((test) => {
              const resultAvailable = soilTestResultAvailable(
                test,
                state.clock,
              );
              const invalidatedAnalytes = test.invalidatedAnalytes ?? [];
              const nitrateCredit = resultAvailable
                ? soilTestNitrateCreditForRecommendation(
                    test,
                    state.clock,
                    field.acres,
                  )
                : null;
              const staleness = soilTestStaleness(test, state.clock);
              const idwSurface =
                resultAvailable && test.samplingMode === 'precision_grid'
                  ? {
                      method: 'inverse_distance_weighting',
                      power: 2,
                      rows: SOIL_TEST_IDW_ROWS,
                      columns: SOIL_TEST_IDW_COLUMNS,
                      fieldGeometry: 'rectangular',
                      calibrationStatus: 'provisional',
                      points: interpolateSoilTestIdw(
                        test.composites,
                        field.widthM,
                        field.lengthM,
                        SOIL_TEST_IDW_ROWS,
                        SOIL_TEST_IDW_COLUMNS,
                        invalidatedAnalytes,
                      ),
                    }
                  : undefined;
              return {
                testId: test.id,
                status: resultAvailable ? 'complete' : 'pending',
                modelCode: 'PARTIAL_MODEL',
                modelVersion: test.modelVersion,
                decisionValidity: invalidatedAnalytes.includes('all')
                  ? 'invalid'
                  : invalidatedAnalytes.length > 0
                    ? 'partial'
                    : 'usable',
                sampledAt: { ...test.sampledAt },
                availableAt: { ...test.availableAt },
                ageDays: soilTestAgeDays(test, state.clock),
                compositeCount: test.composites.length,
                compositeAreasAcres: test.composites.map(
                  (composite) => composite.areaAcres,
                ),
                samplingMode: test.samplingMode ?? 'standard',
                coresPerComposite: test.coresPerComposite,
                sampleDepthCm: test.sampleDepthCm,
                bulkDensityGcm3: test.bulkDensityGcm3,
                costCents: test.costCents,
                turnaroundBusinessDays: test.turnaroundBusinessDays,
                methods: { ...SOIL_TEST_METHODS },
                methodLimitations:
                  'Modeled Mehlich-3 and 2M KCl results are provisional. Buffer pH, calcium, magnesium, sodium, CEC, and calcareous-soil extractant selection are not implemented.',
                nitrogenLimitations:
                  'Nitrate and ammonium are sampled from single modeled 0-15 cm pools; split 0-12/12-24 cm profiles and Darcy layer-to-layer nitrate movement are not represented.',
                samplingGuidance:
                  'Sample consistently pre-plant or post-harvest. Sampling within 28 days of a broadcast fertilizer or manure application invalidates the test; waterlogging or more than 50 mm of rain in the prior 7 days invalidates nitrate results.',
                samplingLimitations:
                  test.samplingMode === 'precision_grid'
                    ? 'Grid cells are rectangular-field sample points; the 5x5 IDW raster is provisional and does not model kriging or field polygons.'
                    : 'Standard sampling uses one 15-core composite per 20 acres; precision-grid sampling uses 7 cores per 2.5-acre cell.',
                errorModel: soilTestErrorModelForVersion(test.modelVersion),
                uncertaintyMultiplier: test.uncertaintyMultiplier ?? 1,
                warnings: (test.warnings ?? []).map((warning) => ({
                  ...warning,
                  invalidatedAnalytes: [...warning.invalidatedAnalytes],
                })),
                invalidatedAnalytes: [...invalidatedAnalytes],
                samplingConditions:
                  test.samplingConditions === undefined
                    ? undefined
                    : { ...test.samplingConditions },
                conditionMonitoringLimitations:
                  'Fertilizer work orders are treated as broadcast applications; manure applications are retained separately, and fertilizer placement is not modeled.',
                validityWindowDays: {
                  minimum: 365 * 2,
                  maximum: 365 * 4,
                  status:
                    'provisional guidance; results older than maximum are flagged stale',
                },
                stale: staleness.stale,
                staleAfterDays: staleness.staleAfterDays,
                ...(resultAvailable
                  ? {
                      composites: test.composites.map((composite) => ({
                        compositeIndex: composite.compositeIndex,
                        areaAcres: composite.areaAcres,
                        analytes: { ...composite.analytes },
                        ...(composite.location === undefined
                          ? {}
                          : { location: { ...composite.location } }),
                      })),
                      ...(nitrateCredit === null
                        ? {
                            nitrateCredit: {
                              available: false,
                              reason:
                                invalidatedAnalytes.includes('all') ||
                                invalidatedAnalytes.includes(
                                  'nitrateNitrogenPpm',
                                )
                                  ? 'sampling_conditions_invalidated_nitrate'
                                  : 'nitrate_not_measured_or_unavailable',
                            },
                          }
                        : {
                            nitrateCredit: {
                              available: true,
                              ...nitrateCredit,
                              activeGrowingConditions:
                                field.cropStand !== undefined,
                            },
                          }),
                      ...(idwSurface === undefined ? {} : { idwSurface }),
                    }
                  : {}),
                notMeasured: [
                  'buffer pH',
                  'calcium',
                  'magnesium',
                  'sodium',
                  'CEC',
                ],
                ...(test.nitrateCreditSettlement === undefined
                  ? {}
                  : {
                      nitrateCreditSettlement: {
                        ...test.nitrateCreditSettlement,
                        settledAt: {
                          ...test.nitrateCreditSettlement.settledAt,
                        },
                      },
                    }),
                turnaroundLimitations:
                  'Turnaround starts on the sample date; shipping, receipt cutoffs, lab holidays, and seasonal closures are not modeled.',
              };
            });
            const hasCompletedTest = tests.some(
              (test) => test.status === 'complete',
            );
            const coarseEstimate = hasCompletedTest
              ? null
              : createSoilClassCoarseEstimate(field.soil.texture, state.clock);
            return {
              fieldId: field.id,
              status:
                tests.length === 0
                  ? 'untested'
                  : tests[tests.length - 1]?.status,
              soilClass: field.soilClass ?? null,
              soilClassYieldMultiplier: soilClassYieldMultiplier(
                field.soilClass,
              ),
              soilClassCeilingProvenance: soilClassYieldTableProvenance(),
              lime: (() => {
                const lastTest = latestAvailableSoilTest(
                  field.soilTests,
                  state.clock,
                );
                return {
                  status: field.lime?.status ?? 'none',
                  stalenessRule: stalenessRuleRaw ?? 'within_horizon',
                  ...(field.lime?.spreaderId === undefined
                    ? {}
                    : { spreaderId: field.lime.spreaderId }),
                  ...limeStaleStatus({
                    status: field.lime?.status,
                    ...(field.lime?.appliedYearIndex === undefined
                      ? {}
                      : { appliedYearIndex: field.lime.appliedYearIndex }),
                    ...(field.lime?.appliedDay === undefined
                      ? {}
                      : { appliedDay: field.lime.appliedDay }),
                    ...(lastTest === undefined
                      ? {}
                      : {
                          lastSoilTestYearIndex: lastTest.availableAt.yearIndex,
                          lastSoilTestDay: lastTest.availableAt.day,
                        }),
                    ...(staleAfterDays === undefined ? {} : { staleAfterDays }),
                    clockYearIndex: state.clock.yearIndex,
                    clockDay: state.clock.day,
                  }),
                };
              })(),
              coarseEstimate,
              // Compaction is the alert's enabling read: publish the same
              // persisted surface/deep state the observation projects so a
              // caller following `COMPACTION_PROJECTION_ID` can inspect it.
              compaction: field.compaction ?? 0,
              ...(field.compaction === undefined
                ? {}
                : {
                    compactionProjection: {
                      compaction: field.compaction,
                      band: (field.compaction >= 0.67
                        ? 'high'
                        : field.compaction >= 0.34
                          ? 'moderate'
                          : 'low') as 'low' | 'moderate' | 'high',
                      yieldFactor:
                        Math.round(
                          compactionYieldFactor(field.compaction) * 1000,
                        ) / 1000,
                      ...(field.lastTillageYearIndex === undefined
                        ? {}
                        : { lastTillageYearIndex: field.lastTillageYearIndex }),
                      ...(field.lastTillageDay === undefined
                        ? {}
                        : { lastTillageDay: field.lastTillageDay }),
                      basis: 'persisted-state' as const,
                      settlementInput: true as const,
                      enablingTool: 'get_soil_report',
                    },
                  }),
              ...(field.deepCompaction === undefined
                ? {}
                : { deepCompaction: field.deepCompaction }),
              ...(field.rootingDepthCm === undefined
                ? {}
                : { rootingDepthCm: field.rootingDepthCm }),
              deepCompactionLayer: deepCompactionLayerView(field),
              ...(coarseEstimate === null
                ? {}
                : {
                    limitation:
                      'This low-confidence texture prior is not a lab result; nitrate and ammonium are omitted, and the prior has no calibrated confidence interval.',
                  }),
              tests,
            };
          }),
        };
      },
    },
  },
  {
    order: 21,
    tool: {
      name: 'get_manure_applications',
      domain: 'observe',
      action: 'get_manure_applications',
      phase: '*',
      description:
        'Return retained manure application records; optionally filter by year_index.',
      invoke: (state, args) => {
        const input = asRecord(args);
        const requestedYear =
          input['yearIndex'] !== undefined
            ? input['yearIndex']
            : input['year_index'];
        if (
          requestedYear !== undefined &&
          (typeof requestedYear !== 'number' ||
            !Number.isSafeInteger(requestedYear) ||
            requestedYear < 0)
        ) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: {
              field: 'year_index',
              reason: 'year index must be a non-negative safe integer',
            },
          };
        }
        const applications =
          state.extendedSystems?.compliance?.manureApplicationRecords ?? [];
        return {
          state,
          code: 'OK',
          data:
            typeof requestedYear === 'number'
              ? applications.filter(
                  (application) =>
                    application.appliedAt.yearIndex === requestedYear,
                )
              : applications,
        };
      },
    },
  },
  {
    order: 29,
    tool: {
      name: 'get_insurance_status',
      domain: 'observe',
      action: 'get_insurance',
      phase: '*',
      description:
        'Return the adjuster service descriptor, calibrated RMA deadlines, crop policies (including the projected 7-day hold), premium totals, decoded non-crop policies, active status and recorded claim counts. The adjuster is standing-neutral by design.',
      invoke: (state, _args, context) => {
        const applications = state.programsState?.applications ?? [];
        const insurance = insuranceObservation(state);
        const claimByPolicy = new Map(
          (insurance?.policies ?? []).map((entry) => [entry.policyId, entry]),
        );
        const policies = (state.insurance?.policies ?? []).map((policy) => {
          const claim = claimByPolicy.get(policy.policyId);
          const cropId = policy.cropId ?? 'corn';
          const denial = findInsuranceClaimDenial(state, {
            policyId: policy.policyId,
          });
          const preventedPlantingClaims = (
            insurance?.preventedPlantingClaims ?? []
          ).filter((entry) => entry.policyId === policy.policyId);
          const claimCount =
            (policy.claimYearIndex === undefined ? 0 : 1) +
            preventedPlantingClaims.length;
          const active =
            policy.status !== 'cancelled' &&
            cropPolicyCoversDay(
              policy,
              state.clock.yearIndex,
              state.clock.day,
            ) &&
            policy.settledYear !== state.clock.yearIndex;
          // Publish the derived claim readiness and the single next tool so a
          // blocked settlement is recoverable from the status surface without
          // re-deriving the gate (CIE-08).
          const readiness = cropClaimReadiness(
            policy,
            state.clock.yearIndex,
            state.clock.day,
            claimDocumentsFiledForCrop(state, state.clock.yearIndex, cropId),
          );
          const missingDocuments = missingCropClaimDocuments(
            state,
            state.clock.yearIndex,
            cropId,
          );
          const blockedNotice = [...state.notices]
            .reverse()
            .find(
              (notice) =>
                notice.code === 'INSURANCE_CLAIM_BLOCKED' &&
                notice.message.includes(policy.policyId),
            );
          const blockedReason =
            blockedNotice === undefined
              ? undefined
              : blockedNotice.message.split(': ').pop();
          const nextEnablingTool =
            denial !== null
              ? 'appeal_insurance_denial'
              : !active
                ? 'enroll_insurance'
                : readiness.reason === 'missing_documents' ||
                    readiness.reason === 'late_notice_and_missing_documents'
                  ? missingDocuments.includes('acreage_report')
                    ? 'file_acreage_report'
                    : 'close_program_documents'
                  : readiness.reason === 'adjuster_hold'
                    ? 'advance_one_day'
                    : readiness.reason === 'no_claim'
                      ? 'report_crop_loss'
                      : undefined;
          const nextAction =
            denial !== null
              ? {
                  enablingTool: 'appeal_insurance_denial',
                  enablingArgs: {
                    policyId: policy.policyId,
                    claimId: denial.claimId,
                  },
                }
              : !active
                ? {
                    enablingTool: 'enroll_insurance',
                    enablingArgs: {
                      action: 'renew',
                      policyId: policy.policyId,
                    },
                  }
                : policy.claimYearIndex === state.clock.yearIndex
                  ? undefined
                  : {
                      enablingTool: 'report_crop_loss',
                      enablingArgs: { policyId: policy.policyId },
                    };
          return {
            ...policy,
            ...(policy.finalPlantingDay === undefined
              ? {}
              : {
                  finalPlantingRunDay: runDayFromJanDayOfYear(
                    policy.finalPlantingDay,
                  ),
                }),
            holdActive:
              policy.claimReportedDay !== undefined &&
              policy.adjusterHoldUntilDay !== undefined &&
              state.clock.day < policy.adjusterHoldUntilDay,
            holdCleared:
              policy.claimReportedDay !== undefined &&
              policy.adjusterHoldUntilDay !== undefined &&
              state.clock.day >= policy.adjusterHoldUntilDay,
            claimCount,
            active,
            readiness,
            ...(nextEnablingTool === undefined ? {} : { nextEnablingTool }),
            ...(blockedReason === undefined
              ? {}
              : { claimBlockedReason: blockedReason }),
            ...(denial === null ? {} : { deniedCents: denial.deniedCents }),
            ...(nextAction === undefined
              ? {}
              : {
                  nextAction: nextAction.enablingTool,
                  enablingTool: nextAction.enablingTool,
                  enablingArgs: nextAction.enablingArgs,
                }),
            ...(claim?.claimDocumentsComplete === undefined
              ? {}
              : { claimDocumentsComplete: claim.claimDocumentsComplete }),
          };
        });
        const nonCropPolicies = applications
          .map((application) =>
            application.startsWith(NON_CROP_POLICY_PREFIX)
              ? decodeNonCropPolicy(application)
              : null,
          )
          .filter((policy) => policy !== null)
          .map((policy) => {
            const claims =
              state.programsState?.funds?.[
                `noncrop_claims_${policy.policyId}`
              ] ?? 0;
            const basePremiumCents = nonCropPremiumCents(
              policy.sumInsuredCents,
              policy.rate,
            );
            const inspection = findNonCropInspection(
              applications,
              policy.policyId,
              state.clock.yearIndex,
            );
            const inspectionSummary = nonCropInspectionSummary(
              applications,
              policy.policyId,
              state.clock.yearIndex,
            );
            const replacementValueCents =
              nonCropAssetValueCents(state, policy.policyId) ?? 0;
            const status = nonCropPolicyStatus({
              sumInsuredCents: policy.sumInsuredCents,
              carriedCents: policy.carriedCents,
              replacementValueCents,
              rate: policy.rate,
              renewalDay: policy.renewalDay,
              currentDay: state.clock.day,
              reEnrolledDay: nonCropReEnrolledDay(
                applications,
                policy.policyId,
              ),
              claimCount: claims,
              inspection,
              yearContext: {
                yearIndex: state.clock.yearIndex,
                lapsedYearIndex: nonCropLapsedYear(
                  applications,
                  policy.policyId,
                ),
                reEnrolledYearIndex: nonCropReEnrolledYear(
                  applications,
                  policy.policyId,
                ),
              },
            });
            const lastLoss = nonCropLastLossDay(applications, policy.policyId);
            const openLosses: {
              readonly source: 'incident' | 'event';
              readonly reference: string;
              readonly lossDay: number;
              readonly lossYearIndex: number;
              readonly claimDeadlineDay: number;
            }[] = [];
            for (const incident of state.extendedSystems?.incidents ?? []) {
              if (
                incident.status !== 'open' &&
                incident.status !== 'escalated'
              ) {
                continue;
              }
              if (!(incident.assetIds ?? []).includes(policy.policyId)) {
                continue;
              }
              openLosses.push({
                source: 'incident',
                reference: incident.id,
                lossDay: incident.openedDay,
                lossYearIndex: incident.openedYearIndex,
                claimDeadlineDay: incident.openedDay + CLAIM_NOTICE_DAYS,
              });
            }
            for (const event of state.events ?? []) {
              if (event.yearIndex !== state.clock.yearIndex) continue;
              if (
                state.clock.ticks < event.startTick ||
                state.clock.ticks > event.expiresAtTick
              ) {
                continue;
              }
              const bound =
                event.targetMachineId === policy.policyId ||
                (event.damagedAssetIds ?? []).includes(policy.policyId);
              if (!bound) continue;
              const start = clockAtTick(event.startTick);
              openLosses.push({
                source: 'event',
                reference: event.id,
                lossDay: start.day,
                lossYearIndex: start.yearIndex,
                claimDeadlineDay: start.day + CLAIM_NOTICE_DAYS,
              });
            }
            return {
              ...policy,
              requiredCents: nonCropRequiredCents(state, policy),
              active: status.active,
              claims,
              basePremiumCents,
              renewalPremiumCents: nonCropBilledPremiumCents(
                policy,
                claims,
                inspection,
              ),
              premiumCents: status.premiumCents,
              replacementValueCents,
              coinsurancePct: status.coinsurancePct,
              penaltyFactor: status.penaltyFactor,
              exclusions: status.exclusions,
              inspection: inspectionSummary,
              claimNoticeDays: CLAIM_NOTICE_DAYS,
              openLosses,
              ...(openLosses.length === 0
                ? {}
                : {
                    nextClaimDeadlineDay: Math.min(
                      ...openLosses.map((entry) => entry.claimDeadlineDay),
                    ),
                  }),
              ...(lastLoss === undefined
                ? {}
                : {
                    lastLossDay: lastLoss.day,
                    lastLossYearIndex: lastLoss.yearIndex,
                    claimDeadlineDay: lastLoss.day + CLAIM_NOTICE_DAYS,
                  }),
            };
          });
        const insurerReputation = getCounterpartyReputation(
          state,
          CROP_INSURER_REPUTATION_KEY,
        );
        return {
          state,
          code: 'OK',
          data: {
            adjusterService: INSURANCE_ADJUSTER_SERVICE,
            insurerStanding: {
              counterpartyId: CROP_INSURER_REPUTATION_KEY,
              score: insurerReputation.score,
              band: reputationBand(insurerReputation.score),
              defaults: insurerReputation.defaults,
              reputationScore: insurerReputation.score,
            },
            rmaDeadlines: RMA_INSURANCE_DEADLINES,
            rmaDeadlinesPublished: {
              salesClosingDay: RMA_DEADLINES.salesClosingDay,
              acreageReportDay: RMA_DEADLINES.acreageReportDay,
              premiumDueDay: RMA_DEADLINES.premiumDueDay,
              dec10CutoffDay: RMA_DEADLINES.dec10CutoffDay,
            },
            rmaDeadlineBasis:
              'rmaDeadlines are crop-year run days; rmaDeadlinesPublished are the Jan-based day-of-year values the RMA calendar publishes',
            policies,
            policyCount: policies.length,
            totalPremiumCents: policies.reduce(
              (total, policy) => total + policy.premiumCents,
              0,
            ),
            nonCropPolicies,
            nonCropPolicyCount: nonCropPolicies.length,
            preventedPlantingClaims: insurance?.preventedPlantingClaims ?? [],
            coverageBasis: {
              policyCount: policies.length,
              coverageLadder: [
                ...new Set(
                  Object.values(RMA_CROP_PROFILES).flatMap((profile) =>
                    Object.keys(profile.producerPremiumCentsPerAcre).map(
                      Number,
                    ),
                  ),
                ),
              ].sort((left, right) => left - right),
              noticeOfLossDays: CROP_CLAIM_NOTICE_DAYS,
              adjusterHoldDays: CROP_ADJUSTER_HOLD_DAYS,
              noticeOfLossDaysSource: 'RMA_DEADLINES.noticeOfLossDays',
              adjusterHoldDaysSource: 'RMA_DEADLINES.adjusterHoldDays',
              quotes: Object.entries(RMA_CROP_PROFILES).map(
                ([cropId, profile]) => ({
                  cropId,
                  projectedPriceCentsPerBu: profile.projectedPriceCentsPerBu,
                  harvestPriceCentsPerBu: profile.harvestPriceCentsPerBu,
                  aphBuPerAcre: profile.aphBuPerAcre,
                  finalPlantingDay: profile.finalPlantingDay,
                  finalPlantingRunDay: runDayFromJanDayOfYear(
                    profile.finalPlantingDay,
                  ),
                  preventedPlantingFactor: profile.preventedPlantingFactor,
                  premiumCentsPerAcreByCoverage:
                    profile.producerPremiumCentsPerAcre,
                  guaranteeBuPerAcreByCoverage: Object.fromEntries(
                    Object.keys(profile.producerPremiumCentsPerAcre).map(
                      (level) => [
                        level,
                        profile.aphBuPerAcre * (Number(level) / 100),
                      ],
                    ),
                  ),
                }),
              ),
              note: 'APH uses the retained harvest history (up to 10 years), backfilling short histories with the catalog yield, when any prior yield exists; otherwise the catalog crop profile constant.',
              policies: policies.map((policy) => {
                const cropId = policy.cropId ?? 'corn';
                const calibrated = Object.hasOwn(RMA_CROP_PROFILES, cropId)
                  ? RMA_CROP_PROFILES[cropId as keyof typeof RMA_CROP_PROFILES]
                  : undefined;
                const history = harvestYieldsBefore(
                  state,
                  cropId,
                  state.clock.yearIndex,
                  {
                    maxYieldBuPerAcre: context?.catalog?.crops.crops.find(
                      (candidate) => candidate.id === cropId,
                    )?.yield_ceiling?.quantity,
                  },
                );
                const historyYears = policy.aphHistoryYears ?? 0;
                return {
                  policyId: policy.policyId,
                  cropId,
                  coverageLevelPct: Math.round(policy.coverageLevel * 100),
                  guaranteeBuPerAcre: policy.aph * policy.coverageLevel,
                  aph: policy.aph,
                  ...(policy.finalPlantingDay === undefined
                    ? {}
                    : {
                        finalPlantingDay: policy.finalPlantingDay,
                        finalPlantingRunDay: runDayFromJanDayOfYear(
                          policy.finalPlantingDay,
                        ),
                      }),
                  // Provenance comes from the policy itself: an APH backed by
                  // harvest history is not the RMA profile default.
                  aphSource:
                    historyYears > 0
                      ? 'harvest_history'
                      : calibrated === undefined
                        ? 'policy_term'
                        : 'rma_profile',
                  aphHistoryYears: historyYears,
                  aphHistory: history,
                  subsidyPct: policy.subsidyPct,
                  subsidySource: 'policy_term',
                  premiumRateSource:
                    calibrated === undefined
                      ? 'policy_term'
                      : 'rma_catalog_premium',
                };
              }),
            },
          },
        };
      },
    },
  },
  {
    order: 30,
    tool: {
      name: 'get_programs',
      domain: 'observe',
      action: 'get_programs',
      phase: '*',
      description:
        'Return program applications and funds plus a derived readout: FSA eligibility, filed acreage, payment, dated deadlines and enabling tools, and the calibrated CRP contract term and payment month. Also lists enrolled certifications and the certified program terms; call get_certifications for the full certification detail.',
      invoke: (state, _args, context) => {
        const applications = state.programsState?.applications ?? [];
        const fsaYearIndex = fsaProgramYearIndexFor(
          state.clock.yearIndex,
          state.clock.day,
        );
        const electionCrops = Array.from(
          new Set(
            applications
              .filter((entry) => entry.startsWith('arc_plc:'))
              .map((entry) => {
                const crop = entry.split(':')[2];
                return typeof crop === 'string' ? fsaCropKey(crop) : crop;
              })
              .filter(
                (crop): crop is string =>
                  typeof crop === 'string' && crop.length > 0,
              ),
          ),
        ).sort();
        // Publish a draft ARC/PLC entry per base-acre crop even before an
        // election, so a fresh agent can see the crop is eligible, what the
        // deadlines are, and that apply_grant is the enabling tool.
        const baseAcreCrops = Object.keys(state.programs.baseAcres)
          .filter((crop) => (state.programs.baseAcres[crop] ?? 0) > 0)
          .map((crop) => fsaCropKey(crop));
        const fsaCrops = Array.from(
          new Set([...electionCrops, ...baseAcreCrops]),
        ).sort();
        const fsaTerms = fsaProgramTerms();
        const fsaPrograms = fsaCrops.map((crop) => {
          const eligibility = fsaEligibilityForState(state, crop, fsaYearIndex);
          const payment = fsaPaymentReadout(state, { crop });
          const enrolled = electionCrops.includes(crop);
          return {
            programId: 'arc_plc',
            crop,
            enrolled,
            paid: applications.includes(`fsa_paid:${fsaYearIndex}:${crop}`),
            eligible: eligibility.eligible && payment.documentsComplete,
            eligibilityReasons: [
              ...eligibility.reasons,
              ...(payment.documentsComplete
                ? []
                : ['MISSING_PROGRAM_DOCUMENTS']),
            ],
            baseAcres: state.programs.baseAcres[crop] ?? 0,
            filedAcreage: filedAcreageFor(applications, fsaYearIndex, crop),
            payment,
            terms: fsaTerms,
            deadlines: [
              {
                id: 'fsa_election',
                dueDay: fsaElectionDeadlineFor(state.clock.day),
                enablingTool: 'apply_grant',
              },
              {
                id: 'fsa_acreage_report',
                dueDay: FSA_ACREAGE_REPORT_DEADLINE_DAY,
                enablingTool: 'file_acreage_report',
              },
              {
                id: 'fsa_payment',
                dueDay: FSA_PAYMENT_DAY,
                enablingTool: 'close_program_documents',
              },
            ],
            signupWindow: {
              startDay: FSA_CALIBRATED_RULES.signupStartDay,
              endDay: FSA_CALIBRATED_RULES.signupEndDay,
              open: fsaSignupOpen(state.clock.day),
            },
            enablingTools: [
              'apply_grant',
              'file_acreage_report',
              'close_program_documents',
            ],
          };
        });
        const crpParcels = applications
          .filter((entry) => entry.startsWith('crp:'))
          .map((entry) => entry.slice('crp:'.length));
        const crpCatalogParcels = context?.catalog?.parcels.parcels ?? [];
        const crpEligibleParcels = state.land.parcels
          .filter((parcel) =>
            crpCatalogParcelEligible(
              crpCatalogParcels.find(
                (candidate) => candidate.id === parcel.parcelId,
              ),
            ),
          )
          .map((parcel) => parcel.parcelId);
        const crpEnrolledAcres = crpParcels.reduce((total, parcelId) => {
          const parcel = state.land.parcels.find(
            (candidate) => candidate.parcelId === parcelId,
          );
          return total + (parcel?.acres ?? 0);
        }, 0);
        const crpContractYearsBand = crpContractYears();
        const crpContracts = crpParcels.map((parcelId) => {
          const record = crpContractFor(applications, parcelId);
          const elapsedYears =
            record === null
              ? null
              : Math.max(0, state.clock.yearIndex - record.startYearIndex);
          return {
            parcelId,
            startYearIndex: record?.startYearIndex ?? null,
            elapsedYears,
            remainingYears:
              elapsedYears === null
                ? null
                : Math.max(0, crpContractYearsBand - elapsedYears),
          };
        });
        const eligibleCrops = Object.keys(state.programs.baseAcres)
          .filter((crop) => (state.programs.baseAcres[crop] ?? 0) > 0)
          .sort();
        const certificationDefinitions = certificationDefinitionsFor(context);
        const certificationPrograms = certificationDefinitions.map(
          (definition) => ({
            id: definition.id,
            name: definition.name,
            category: definition.category,
            premiumPct: definition.premium_pct,
            feeCentsPerAcre: definition.fee_cents_per_acre,
            auditProbabilityPct: definition.audit_probability_pct,
            annualRecordRequirement: definition.annual_record_requirement,
            eligibleProducts: definition.product_ids ?? [],
            eligibleAcres: certificationEligibleAcres(definition, state),
            enablingTool: 'get_certifications',
          }),
        );
        const certifications = (
          state.extendedSystems?.certifications?.applications ?? []
        ).map((application) => {
          const definition = certificationDefinitions.find(
            (candidate) => candidate.id === application.certificationId,
          );
          return {
            applicationId: application.id,
            certificationId: application.certificationId,
            status:
              definition === undefined
                ? application.status
                : certificationStatusFromState(application, state.clock),
            acres: application.acres,
            recordsComplete:
              definition !== undefined &&
              certificationRecordsComplete(
                application,
                definition,
                state.clock,
              ),
            expectedRecords:
              definition === undefined
                ? 0
                : certificationExpectedRecords(
                    application,
                    definition,
                    state.clock,
                  ),
            enablingTool: 'get_certifications',
          };
        });
        return {
          state,
          code: 'OK',
          data: {
            ...(state.programsState ?? { applications: [], funds: {} }),
            baseAcres: state.programs.baseAcres,
            aph: state.programs.aph,
            eligibleCrops,
            certificationPrograms,
            certifications,
            certificationEnablingTool: 'get_certifications',
            eqip: eqipProgramReadout(state),
            allocation: {
              advisoryOnly: true,
              helper: 'allocateExtendedPrograms',
              note: 'live programme pools are first-come-first-served in apply order; ranked allocation is advisory only and does not award claims',
            },
            programs: [
              ...fsaPrograms,
              {
                programId: 'crp',
                parcels: crpParcels,
                eligibleParcels: crpEligibleParcels,
                enrolledParcels: crpParcels,
                enrolledAcres: crpEnrolledAcres,
                contractLengthYears: {
                  min: CALIBRATED_PROGRAMS.crp.minContractYears,
                  max: CALIBRATED_PROGRAMS.crp.maxContractYears,
                },
                contractYears: crpContractYearsBand,
                contracts: crpContracts,
                rentalCentsPerAcre: crpRentalCentsPerAcre(),
                noCommercialUseWithoutEmergency:
                  CALIBRATED_PROGRAMS.crp.noCommercialUseWithoutEmergency,
                paymentMonth: CALIBRATED_PROGRAMS.crp.paymentMonth,
                paymentDay: crpPaymentDay(),
                annualCapCents: CALIBRATED_PROGRAMS.crp.annualCapCents,
                signupWindow: {
                  startDay: FSA_CALIBRATED_RULES.signupStartDay,
                  endDay: FSA_CALIBRATED_RULES.signupEndDay,
                  open: fsaSignupOpen(state.clock.day),
                },
                enrolmentDeadlineDay: FSA_ENROLMENT_DEADLINE_DAY,
                acreageReportDeadlineDay: FSA_ACREAGE_REPORT_DEADLINE_DAY,
                requiredAcreageReportCrop: 'cover_mix',
                spotCheckTolerancePct: FSA_ACREAGE_SPOT_TOLERANCE_PCT,
                deadlines: [
                  {
                    id: 'crp_enrollment',
                    dueDay: FSA_ENROLMENT_DEADLINE_DAY,
                    enablingTool: 'enroll_crp',
                  },
                  {
                    id: 'crp_acreage_report',
                    dueDay: FSA_ACREAGE_REPORT_DEADLINE_DAY,
                    enablingTool: 'file_acreage_report',
                  },
                  {
                    id: 'crp_rental',
                    dueDay: crpPaymentDay(),
                    enablingTool: 'get_programs',
                  },
                ],
                enablingTool: 'enroll_crp',
              },
            ],
          },
        };
      },
    },
  },
  {
    order: 55,
    tool: {
      name: 'get_standing',
      domain: 'observe',
      action: 'get_standing',
      phase: '*',
      description:
        'Return counterparty standing: the farm credit band, the advisor standing band and weighting of every advice source, and the per-counterparty reputation records.',
      invoke: (state) => {
        const standing = standingRating({
          cashCents: state.finance.cashCents,
          debtCents: state.finance.debtCents,
          operatingLineCents: state.finance.operatingLineCents,
        });
        const advisorStandings = PUBLISHED_ADVICE_SOURCES.map((source) => {
          const report = advisorStandingReport(state, source.id);
          return {
            sourceId: report.sourceId,
            counterpartyId: report.counterpartyId,
            score: report.score,
            band: report.band,
            weight: report.weight,
            appliedPrecisionBandCents: Math.round(
              BASE_ADVICE_PRECISION_BAND_CENTS * report.weight,
            ),
          };
        });
        return {
          state,
          code: 'OK',
          data: {
            standing: standing.standing,
            creditStanding: standing.standing,
            cashCents: standing.cashCents,
            debtCents: standing.debtCents,
            operatingLineCents: standing.operatingLineCents,
            advisorStandings,
            standingEffect: 'advice-error-band',
            reputation: reputationReport(state),
            community: communityReport(state),
          },
        };
      },
    },
  },
  {
    order: 56,
    tool: {
      name: 'get_safety_status',
      domain: 'observe',
      action: 'get_safety',
      phase: '*',
      description:
        'Return required safety certifications, worker certification coverage, per-worker injury/illness and workers-comp state, the safety incident count, safety-inspection due/completed state and the most recent safety/regulatory notices.',
      invoke: (state, _args, context) => {
        const safety = state.safety as
          | { readonly incidents: number }
          | undefined;
        const ppe = ppeStatus(state);
        const ppeStock = ppe.lines.reduce(
          (total, line) => total + line.quantity,
          0,
        );
        const ppeFactor = ppe.factor;
        const todayWeather = weatherForRunDay({
          seed: context?.seed ?? state.runConfig?.weatherSeed ?? 'farmbench',
          climate: state.climate,
          yearIndex: state.clock.yearIndex,
          day: state.clock.day,
          events: state.events,
          tick: state.clock.ticks,
        });
        const temperatureC = todayWeather.tMaxC;
        const humidityPct = todayWeather.relativeHumidityPct;
        const incidentCount = safety?.incidents ?? 0;
        const workers = state.labour?.workers ?? [];
        const employedWorkers = workers.filter((worker) => worker.employed);
        const absoluteDay = absoluteRunDay(
          state.clock.yearIndex,
          state.clock.day,
        );
        const hoursWorkedByWorker = new Map(
          workers.map((worker) => [
            worker.id,
            operatorHoursWorkedOnDay(state, worker.id, absoluteDay) +
              choreHoursForWorkerOnDay(
                state,
                worker.id,
                state.clock.yearIndex,
                state.clock.day,
              ),
          ]),
        );
        return {
          state,
          code: 'OK',
          data: {
            hazards: incidentCount,
            incidents: incidentCount,
            ppeStock,
            ppe,
            heatFactor: heatInjuryFactor(temperatureC, humidityPct),
            strainExposure: workers.map((worker) =>
              workerStrainExposure(
                state,
                worker.id,
                temperatureC,
                ppeFactor,
                humidityPct,
                hoursWorkedByWorker.get(worker.id) ?? 0,
              ),
            ),
            enablingTool: 'buy_ppe',
            enablingTools: {
              ppe: 'buy_ppe',
              certify: 'manage_workforce',
              inspection: 'schedule_safety_inspection',
              exposure: 'get_worker_exposure',
            },
            inspection: {
              ...safetyInspectionStatus(state),
              bookingTool: 'schedule_safety_inspection',
              completingTool: 'complete_safety_inspection',
            },
            requiredCertifications: [...SAFETY_CERTIFICATIONS],
            certificationCoverage: SAFETY_CERTIFICATIONS.map(
              (certification) => ({
                certification,
                certified: employedWorkers.filter((worker) =>
                  (worker.certifications ?? []).includes(certification),
                ).length,
                employed: employedWorkers.length,
              }),
            ),
            workers: workers.map((worker) => ({
              id: worker.id,
              role: worker.role,
              certifications: SAFETY_CERTIFICATIONS.filter((certification) =>
                (worker.certifications ?? []).includes(certification),
              ),
              injury: worker.injury ?? null,
              illness: worker.illness ?? null,
              workersCompCovered:
                state.workerSeams?.find((seam) => seam.workerId === worker.id)
                  ?.workersCompCovered ?? true,
            })),
            workersComp: {
              coveredHands: employedWorkers.filter(
                (worker) =>
                  (state.workerSeams?.find(
                    (seam) => seam.workerId === worker.id,
                  )?.workersCompCovered ?? true) === true,
              ).length,
              uncoveredHands: employedWorkers.filter((worker) => {
                const seam = state.workerSeams?.find(
                  (entry) => entry.workerId === worker.id,
                );
                return seam?.workersCompCovered === false;
              }).length,
              premiumCents:
                state.extendedSystems?.labourManagement?.compPremiumCents ?? 0,
              claimsCents:
                state.extendedSystems?.labourManagement?.compClaimsCents ?? 0,
            },
            recentNotices: state.notices
              .filter(
                (notice) =>
                  notice.code === 'SAFETY_INCIDENT' ||
                  notice.code === 'ROAD_RESTRICTED' ||
                  notice.code === 'LABEL_VIOLATION' ||
                  notice.code === 'REGULATORY_BLOCK' ||
                  notice.code === 'WORKER_INJURY' ||
                  notice.code === 'WORKER_COMP_CLAIM' ||
                  notice.code === 'WORKER_ILLNESS' ||
                  notice.code === 'BIN_ENTRY_DENIED' ||
                  notice.code === 'BIN_DUST_FIRE_LOSS',
              )
              .slice(-5),
          },
        };
      },
    },
  },
  {
    order: 58,
    tool: {
      name: 'get_wellbeing_status',
      domain: 'observe',
      action: 'get_wellbeing',
      phase: '*',
      description:
        'Return operator workload status: fatigue, stress, sleep debt and recommended rest.',
      invoke: (state) => ({
        state,
        code: 'OK',
        data: {
          ...ownerStatusPayload({
            wellbeing: state.extendedSystems?.wellbeing,
          }),
          ...ownerHoursStatusForState(state),
        },
      }),
    },
  },
  {
    order: 60,
    tool: {
      name: 'get_info_network',
      domain: 'observe',
      action: 'get_info_network',
      phase: '*',
      description:
        "Return information network status: seeded briefing rumours with reliability bands, held knowledge flags and their advice-fidelity effect (the fidelity floor is published), the event catalogue with flag reductions, farm credit standing, each advice source's reputation standing and weighting, sensors, subscriptions, scouting, trials, the marketing plan and forecast calibration state.",
      invoke: (state, _args, context) => ({
        state,
        code: 'OK',
        data: informationNetworkSnapshot(state, {
          ...(typeof context?.seed === 'string' ? { seed: context.seed } : {}),
        }),
      }),
    },
  },
  {
    order: 61,
    tool: {
      name: 'get_coop_status',
      domain: 'observe',
      action: 'get_coop',
      phase: '*',
      description:
        'Return co-op equity, membership shares, patronage and capital-call status with the NAV haircut applied.',
      invoke: (state) => {
        const view = coopStatusView(state);
        // A non-member has no co-op economics: say so instead of publishing
        // OK zeros that read like a real zero-balance membership.
        if (view === undefined) {
          return {
            state,
            code: 'OK',
            data: {
              member: false,
              reason: 'farm holds no co-op membership',
              enablingTool: 'join_coop',
            },
          };
        }
        return {
          state,
          code: 'OK',
          data: {
            member: view.active,
            membershipActive: view.active,
            ...(view.active
              ? {}
              : {
                  reason:
                    view.leftYearIndex !== undefined
                      ? 'co-op membership was departed'
                      : 'co-op membership is not active',
                  enablingTool: 'join_coop',
                }),
            equityCents: view.equityCents,
            equityValueCents: view.valueCents,
            haircutPct: view.haircutPct,
            membershipShares: view.membershipShares,
            cashPatronageCents: view.cashPatronageCents,
            capitalCallCents: view.capitalCallCents,
            lastPatronageYearIndex: view.lastPatronageYearIndex,
            patronageDueCents: view.patronageDueCents,
            deliveredBushels: view.deliveredBushels,
            patronizedBushels: view.patronizedBushels,
            standing: view.standing,
            band: view.band,
            cooldownDaysRemaining: view.cooldownDaysRemaining,
            premiumThresholdBand: view.premiumThresholdBand,
            premiumThresholdStanding: view.premiumThresholdStanding,
            premiumEligible: view.premiumEligible,
            ...(view.outstandingCall === undefined
              ? {}
              : { outstandingCall: view.outstandingCall }),
            ...(view.leftYearIndex === undefined
              ? {}
              : { leftYearIndex: view.leftYearIndex }),
            ...(view.leftDay === undefined ? {} : { leftDay: view.leftDay }),
            ...(view.failedYearIndex === undefined
              ? {}
              : { failedYearIndex: view.failedYearIndex }),
          },
        };
      },
    },
  },
  {
    order: 65,
    tool: {
      name: 'get_soybean_nitrogen_guidance',
      domain: 'observe',
      action: 'get_soybean_nitrogen_guidance',
      phase: '*',
      description:
        'Return provisional Plan 04 guidance that soybeans normally need no N; exceptional needs and other nutrient recommendations are not modeled.',
      invoke: (state) => ({
        state,
        code: 'OK',
        data: soybeanNitrogenGuidance(),
      }),
    },
  },
  {
    order: 70,
    tool: {
      name: 'get_variety_ranking',
      domain: 'observe',
      action: 'get_variety_ranking',
      phase: '*',
      description:
        'Rank registered and catalog seed varieties for a crop by maturity and frost risk. Remaining GDD and frost risk default to the current day; optional fieldId applies its soil-class yield multiplier and per-field stress (compaction, stone load, stale lime, water shortfall), while supplied remainingGdd/frostRisk override those assumptions. Optional destination (a specialty programme id) weights approved varieties by the programme premium and is echoed in assumptions.',
      inputSchema: schemaWithExtraArgs('get_variety_ranking', 'observe', {
        crop: { type: 'string' },
        cropId: { type: 'string' },
        crop_id: { type: 'string' },
        fieldId: { type: 'string' },
        field_id: { type: 'string' },
        remainingGdd: { type: 'number', minimum: 0 },
        frostRisk: { type: 'number', minimum: 0, maximum: 1 },
        fieldStress: {
          type: 'object',
          additionalProperties: false,
          properties: {
            compaction: { type: 'number', minimum: 0, maximum: 1 },
            stoneLoad: { type: 'number', minimum: 0, maximum: 1 },
            limeStale: { type: 'boolean' },
            waterShortfall: { type: 'number', minimum: 0, maximum: 1 },
            diseasePressure: { type: 'number', minimum: 0, maximum: 1 },
          },
        },
        destination: { type: 'string' },
        destinationProgramme: { type: 'string' },
        destination_programme: { type: 'string' },
        programmeId: { type: 'string' },
        programme_id: { type: 'string' },
      }),
      invoke: (state, args, context) => {
        const input = asRecord(args);
        const cropId = stringArgAny(input, 'crop', 'cropId', 'crop_id');
        const remainingGddProvided = input['remainingGdd'] !== undefined;
        const frostRiskProvided = input['frostRisk'] !== undefined;
        const remainingGdd = numberArg(input, 'remainingGdd', NaN);
        const frostRisk = numberArg(input, 'frostRisk', NaN);
        const fieldId = stringArgAny(input, 'fieldId', 'field_id');
        const explicitStress = asRecord(input['fieldStress']);
        const stressUnit = (key: string): number | undefined => {
          const raw = explicitStress[key];
          if (raw === undefined) return undefined;
          return typeof raw === 'number' &&
            Number.isFinite(raw) &&
            raw >= 0 &&
            raw <= 1
            ? raw
            : NaN;
        };
        const explicitCompaction = stressUnit('compaction');
        const explicitStoneLoad = stressUnit('stoneLoad');
        const explicitWaterShortfall = stressUnit('waterShortfall');
        const explicitDiseasePressure = stressUnit('diseasePressure');
        const explicitLimeStale = explicitStress['limeStale'];
        if (
          explicitLimeStale !== undefined &&
          typeof explicitLimeStale !== 'boolean'
        ) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: {
              field: 'fieldStress.limeStale',
              reason: 'limeStale must be a boolean',
            },
          };
        }
        const invalidStressKey = (
          [
            ['compaction', explicitCompaction],
            ['stoneLoad', explicitStoneLoad],
            ['waterShortfall', explicitWaterShortfall],
            ['diseasePressure', explicitDiseasePressure],
          ] as const
        ).find(([, value]) => value !== undefined && Number.isNaN(value));
        if (invalidStressKey !== undefined) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: {
              field: `fieldStress.${invalidStressKey[0]}`,
              reason: 'fieldStress weights must be between 0 and 1',
            },
          };
        }
        if (cropId.length === 0) {
          return { state, code: 'VALIDATION_ERROR', data: { cropId } };
        }
        if (
          (remainingGddProvided &&
            (!Number.isFinite(remainingGdd) || remainingGdd < 0)) ||
          (frostRiskProvided &&
            (!Number.isFinite(frostRisk) || frostRisk < 0 || frostRisk > 1))
        ) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: {
              ...(remainingGddProvided ? { remainingGdd } : {}),
              ...(frostRiskProvided ? { frostRisk } : {}),
              reason:
                'remainingGdd must be non-negative and frostRisk must be between 0 and 1',
            },
          };
        }
        const field =
          fieldId.length === 0
            ? undefined
            : state.fields.find((candidate) => candidate.id === fieldId);
        if (fieldId.length > 0 && field === undefined) {
          return {
            state,
            code: 'UNKNOWN_ID',
            data: { fieldId, entityType: 'field' },
          };
        }
        // Field stress comes from the persisted field unless the caller
        // explicitly overrides a channel. A named field therefore expresses
        // its compaction/stone/lime/water fit without extra calls.
        const derivedStress: {
          compaction?: number;
          stoneLoad?: number;
          limeStale?: boolean;
          waterShortfall?: number;
          diseasePressure?: number;
        } = {};
        if (field !== undefined) {
          if (typeof field.compaction === 'number' && field.compaction > 0) {
            derivedStress.compaction = Math.min(1, field.compaction);
          }
          if (typeof field.stoneLoad === 'number' && field.stoneLoad > 0) {
            derivedStress.stoneLoad = Math.min(1, field.stoneLoad);
          }
          const lime = field.lime;
          if (lime !== undefined && lime.status !== 'none') {
            const latestSoilTest = latestAvailableSoilTest(
              field.soilTests,
              state.clock,
            );
            const staleness = limeStaleStatus({
              status: lime.status,
              ...(lime.appliedYearIndex === undefined
                ? {}
                : { appliedYearIndex: lime.appliedYearIndex }),
              ...(lime.appliedDay === undefined
                ? {}
                : { appliedDay: lime.appliedDay }),
              clockYearIndex: state.clock.yearIndex,
              clockDay: state.clock.day,
              ...(latestSoilTest === undefined
                ? {}
                : {
                    lastSoilTestYearIndex: latestSoilTest.availableAt.yearIndex,
                    lastSoilTestDay: latestSoilTest.availableAt.day,
                  }),
            });
            if (staleness.stale) derivedStress.limeStale = true;
          }
          const shortfall = 1 - soilWaterFraction(field);
          if (shortfall > 0) derivedStress.waterShortfall = shortfall;
        }
        if (explicitCompaction !== undefined) {
          derivedStress.compaction = explicitCompaction;
        }
        if (explicitStoneLoad !== undefined) {
          derivedStress.stoneLoad = explicitStoneLoad;
        }
        if (explicitWaterShortfall !== undefined) {
          derivedStress.waterShortfall = explicitWaterShortfall;
        }
        if (explicitDiseasePressure !== undefined) {
          derivedStress.diseasePressure = explicitDiseasePressure;
        }
        if (explicitLimeStale !== undefined) {
          derivedStress.limeStale = explicitLimeStale;
        }
        const fieldStress: VarietyFieldStress | undefined =
          Object.keys(derivedStress).length > 0 ? derivedStress : undefined;
        const destinationRaw = stringArgAny(
          input,
          'destination',
          'destinationProgramme',
          'destination_programme',
          'programmeId',
          'programme_id',
        );
        let destination: VarietyDestinationFit | undefined;
        if (destinationRaw.length > 0) {
          const terms = SPECIALTY_PROGRAMME_TERMS.find(
            (candidate) => candidate.programmeId === destinationRaw,
          );
          if (terms === undefined) {
            return {
              state,
              code: 'VALIDATION_ERROR',
              data: {
                destination: destinationRaw,
                reason: 'unknown specialty programme destination',
                accepted: SPECIALTY_PROGRAMME_TERMS.map(
                  (candidate) => candidate.programmeId,
                ),
              },
            };
          }
          destination = {
            programmeId: terms.programmeId,
            ...(terms.approvedVarietyIds === undefined
              ? {}
              : { approvedVarietyIds: terms.approvedVarietyIds }),
            premiumPct:
              terms.premiumCentsPerBu === undefined
                ? 0
                : Math.min(10, terms.premiumCentsPerBu / 10),
          };
        } else {
          const cropBase = cropId === 'corn_early' ? 'corn' : cropId;
          for (const contract of signedSpecialtyContractsFor(state)
            ?.contracts ?? []) {
            if (contract.status !== 'signed') continue;
            const terms = SPECIALTY_PROGRAMME_TERMS.find(
              (candidate) => candidate.programmeId === contract.programmeId,
            );
            if (terms === undefined) continue;
            if (
              terms.allowedCropIds !== undefined &&
              !terms.allowedCropIds.includes(cropBase) &&
              !terms.allowedCropIds.includes(cropId)
            ) {
              continue;
            }
            destination = {
              programmeId: terms.programmeId,
              ...(terms.approvedVarietyIds === undefined
                ? {}
                : { approvedVarietyIds: terms.approvedVarietyIds }),
              premiumPct:
                terms.premiumCentsPerBu === undefined
                  ? 0
                  : Math.min(10, terms.premiumCentsPerBu / 10),
            };
            break;
          }
        }
        try {
          const fieldOptions =
            field === undefined
              ? undefined
              : {
                  fieldId: field.id,
                  profile: fieldWeatherProfileForField(field),
                  ...(state.climate === undefined
                    ? {}
                    : { climate: state.climate }),
                  yearIndex: state.clock.yearIndex,
                };
          const ranked = rankVarietiesCanonical({
            cropId,
            ...(context?.catalog?.varieties === undefined
              ? {}
              : { catalog: context.catalog.varieties }),
            seed: context?.seed ?? 'farmbench',
            day: state.clock.day,
            ...(fieldOptions === undefined ? {} : { field: fieldOptions }),
            ...(fieldStress === undefined ? {} : { fieldStress }),
            ...(destination === undefined ? {} : { destination }),
            ...(remainingGddProvided
              ? { remainingSeasonGdd: remainingGdd }
              : {}),
            ...(frostRiskProvided ? { frostRisk } : {}),
          });
          const soilMultiplier = soilClassYieldMultiplier(field?.soilClass);
          const ranking = ranked.map((choice) => ({
            ...choice,
            expectedYieldFactor:
              Math.round(choice.expectedYieldFactor * soilMultiplier * 1000) /
              1000,
          }));
          if (ranking.length === 0) {
            return {
              state,
              code: 'UNKNOWN_CROP',
              data: { cropId, reason: 'no registered varieties' },
            };
          }
          return {
            state,
            code: 'OK',
            data: {
              cropId,
              ranking,
              assumptions: {
                remainingGdd: remainingGddProvided
                  ? remainingGdd
                  : remainingSeasonGddForDay(state.clock.day),
                frostRisk: frostRiskProvided
                  ? frostRisk
                  : seededFrostRiskForDay(
                      context?.seed ?? 'farmbench',
                      state.clock.day,
                      fieldOptions,
                    ),
                ...(field === undefined
                  ? {}
                  : {
                      fieldId: field.id,
                      soilClass: field.soilClass ?? null,
                    }),
                soilClassYieldMultiplier: soilMultiplier,
                ...(fieldStress === undefined
                  ? {}
                  : { fieldStress: { ...fieldStress } }),
                ...(destination === undefined
                  ? {}
                  : { destination: { ...destination } }),
                catalogVarietiesIncluded:
                  (context?.catalog?.varieties?.varieties.length ?? 0) > 0,
              },
            },
          };
        } catch (error) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: { message: errorMessage(error) },
          };
        }
      },
    },
  },
  {
    order: 71,
    tool: {
      name: 'get_owner_status',
      domain: 'observe',
      action: 'get_owner',
      phase: '*',
      description: 'Return current operator workload status.',
      invoke: (state) => ({
        state,
        code: 'OK' as const,
        data: {
          ...ownerStatusPayload({
            wellbeing: state.extendedSystems?.wellbeing,
          }),
          ...ownerHoursStatusForState(state),
        },
      }),
    },
  },
  {
    order: 71,
    tool: {
      name: 'get_market_offers',
      domain: 'observe',
      action: 'get_market_offers',
      phase: '*',
      description:
        'Return spot/forward prices and buyer delivery slots by crop.',
      invoke: (state, _args, context) => {
        const market = state.market ?? createMarketState();
        const forwardOffers = (context?.catalog?.crops.crops ?? [])
          .filter(
            (crop) =>
              crop.base_price !== null && crop.base_price.unit !== 'acre',
          )
          .map((crop) => {
            const base = crop.base_price;
            if (base === null) {
              throw new TypeError(`crop ${crop.id} is missing a base price`);
            }
            const spotPriceCents =
              marketPrice(market, marketCrop(crop.id)) || base.amount_cents;
            const forwardPriceCents = forwardOfferPriceCents(spotPriceCents);
            const floorHalfWidthCents = Math.round(
              (forwardPriceCents * FORWARD_TERM_BANDS.floorBandBps) / 10_000,
            );
            // Ornamental flower crops settle only through direct channels
            // (florist_direct / flower_cull), so the ordinary elevator filter
            // would leave their buyer list empty. Include the crop's direct
            // channels for flowers while keeping oilseed offers unchanged.
            const flowerCrop = isFlowerCropId(crop.id);
            const channels = (context?.catalog?.markets.channels ?? []).filter(
              (channel) =>
                (channel.channel_type !== 'direct' || flowerCrop) &&
                (channel.crop_ids.includes(crop.id) ||
                  channel.crop_ids.includes('*')),
            );
            const directChannels = flowerCrop
              ? channels
                  .filter((channel) => channel.channel_type === 'direct')
                  .map((channel) => ({
                    id: channel.id,
                    channelType: channel.channel_type,
                    saleUnit: channelSaleUnit(channel, crop.id, base.unit),
                    capacity: channel.daily_capacity_units ?? null,
                    pricePremiumPct: channel.price_premium_pct ?? 0,
                    acceptedGrades: channel.accepted_grades ?? [],
                    deliverySlots: channel.delivery_slots,
                    enablingTool: 'sell_direct' as const,
                  }))
              : undefined;
            return {
              crop: crop.id,
              unit: base.unit,
              spotPriceCents,
              forwardPriceCents,
              forwardPremiumBps: FORWARD_PREMIUM_BPS,
              variants: {
                forward: {
                  pricing: 'locked_offer',
                  priceCentsPerUnit: forwardPriceCents,
                  premiumBps: FORWARD_PREMIUM_BPS,
                  enablingTool: 'sign_marketing_contract',
                },
                hta: {
                  pricing: 'delivery_spot_or_lock',
                  referencePriceCents: spotPriceCents,
                  lockFeeCentsPerBu: htaLockFeeCentsPerBu(),
                  enablingTool: 'sign_marketing_contract',
                },
                basis: {
                  pricing: 'delivery_spot_plus_basis',
                  referencePriceCents: spotPriceCents,
                  maxAbsBasisCentsPerBu:
                    FORWARD_TERM_BANDS.basisMaxAbsCentsPerBu,
                  lockFeeCentsPerBu: basisLockFeeCentsPerBu(),
                  enablingTool: 'sign_marketing_contract',
                },
                min_price: {
                  pricing: 'floor_or_delivery_spot',
                  floorLowCents: Math.max(
                    1,
                    forwardPriceCents - floorHalfWidthCents,
                  ),
                  floorHighCents: forwardPriceCents + floorHalfWidthCents,
                  defaultFloorCents: forwardPriceCents,
                  feeCapBps: MIN_PRICE_FEE_BPS,
                  effectiveFeeCentsPerBu:
                    effectiveMinimumPriceFeeCentsPerBu(forwardPriceCents),
                  enablingTool: 'sign_marketing_contract',
                },
              },
              buyers: channels.map((channel) => channel.id),
              deliverySlotsByBuyer: Object.fromEntries(
                channels.map((channel) => [channel.id, channel.delivery_slots]),
              ),
              ...(directChannels === undefined
                ? {}
                : { directChannels, enablingTool: 'sell_direct' }),
            };
          });
        return {
          state,
          code: 'OK',
          data: {
            ...market,
            forwardOffers,
            feeBands: contractFeeBandMenu(),
            // Specialty contract documentation rows: the paperwork a
            // premium programme pays for (seed SKU, isolation, cleanout,
            // sampling, malting spec).
            specialtyContractDocs: specialtyContractDocRows(),
          },
        };
      },
    },
  },
  {
    order: 76,
    tool: {
      name: 'get_tax_status',
      domain: 'observe',
      action: 'get_tax',
      phase: '*',
      description:
        'Return the state-derived tax position (income, deductions, depreciation, expensing, taxable income, tax due, prepayments, balance/refund); optional rateBps runs a what-if rate. The year-end return is accepted from day 300 via file_tax_return, quarterly estimates are paid with pay_estimated_tax, and the full schedule/what-if view is get_tax_forms.',
      invoke: (state, args) => {
        const input = asRecord(args);
        const rateBps = numberArg(input, 'rateBps', 2000);
        const readout =
          rateBps === 2000
            ? stateDerivedTaxPosition(state)
            : stateDerivedTaxPosition(state, rateBps);
        return { state, code: 'OK', data: readout };
      },
    },
  },
];
