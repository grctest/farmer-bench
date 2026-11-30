import {
  ERROR_CODES,
  type ErrorCode,
  errorMessage,
  FarmBenchError,
  FarmBenchValidationError,
  HarnessError,
} from '../core/errors.ts';

/** Tool result-code inventory and boundary error taxonomy.
 *
 * Every code a tool handler can return is registered here. The boundary test
 * re-extracts `code: '...'` literals from src/farmbench/tools and fails when a
 * new code appears without registration, so tools cannot invent free-form codes
 * silently. Legacy codes are normalized once at the dispatcher envelope seam so
 * agents branch on canonical codes; the emitter's raw code is retained in
 * envelope data for evidence.
 */

// @lat: [[error-model#Error model#Tool result codes]]
// @lat: [[tool-domains#Tool domains#Result codes]]
/**
 * Canonical tool-error taxonomy — branch on these, not on legacy codes.
 *
 * Purpose: the small set consumers should switch on; legacy UNKNOWN_* values
 * are normalized here so an agent mistake is not scored as a harness fault.
 * Owner: the tool boundary (tools/tool-codes.ts). Sync: keep in step with
 * LEGACY_TOOL_CODE_ALIASES, TOOL_RESULT_CODES and the boundary inventory test
 * that re-extracts `code: '...'` literals from tools/**.
 */
export const CANONICAL_TOOL_ERROR_CODES = [
  'VALIDATION_ERROR',
  'NOT_FOUND',
  'PHASE_NOT_ALLOWED',
  'PRACTICE_BEFORE_APPROVAL',
  'PROGRAM_CONFLICT',
  'PRECONDITION_FAILED',
  'POND_NOT_STOCKED',
  'INSUFFICIENT_CASH',
  'INVENTORY_SHORT',
  'HARNESS_ERROR',
  'NO_LIVING_COLONIES',
  'OVER_CAPACITY',
  'DUPLICATE_YEAR',
  'POLLINATION_WINDOW_ELAPSED',
  'STALE_OFFER',
  'WORK_ORDER_NOT_COMPLETE',
  'AXLE_FROST_LIMIT',
  'SPRING_FROST_AXLE_LIMIT',
  'GVW_BREACH',
  'PAYLOAD_EXCEEDED',
] as const satisfies readonly string[];

/** Union of canonical branch-on codes; sync with CANONICAL_TOOL_ERROR_CODES. */
export type CanonicalToolErrorCode =
  (typeof CANONICAL_TOOL_ERROR_CODES)[number];

/** Result code contract: every registered code, with literal-level precision.
 *
 * Purpose: reject typo'd or invented codes at compile time instead of relying
 * only on the runtime `isKnownToolCode` check.
 * Owner: the tool boundary. Sync: add new handler codes to `TOOL_RESULT_CODES`
 * (or `BOUNDARY_RESULT_CODES`) so the literal union and runtime lookup agree.
 */
export type ToolResultCode =
  | CanonicalToolErrorCode
  | BoundaryResultCode
  | HandlerToolResultCode
  | ErrorCode;

/** Legacy -> canonical mapping for codes retained for compatibility. */
export const LEGACY_TOOL_CODE_ALIASES: Readonly<
  Record<string, CanonicalToolErrorCode>
> = {
  UNKNOWN_ID: 'NOT_FOUND',
  UNKNOWN_TOOL: 'NOT_FOUND',
  UNKNOWN_ACTION: 'VALIDATION_ERROR',
  INSUFFICIENT_FUNDS: 'INSUFFICIENT_CASH',
  TOOL_NOT_AVAILABLE: 'PHASE_NOT_ALLOWED',
};

/** Codes the dispatcher itself can return before/without a handler. */
export const BOUNDARY_RESULT_CODES = [
  'PAYLOAD_TOO_LARGE',
  'BANKRUPT',
  'ROUND_BUDGET_EXHAUSTED',
  'LIMIT_REACHED',
  'UNKNOWN_TOOL',
  'PHASE_NOT_ALLOWED',
  'TOOL_NOT_AVAILABLE',
  'TRANSPLANT_REQUIRES_NURSERY',
  'VALIDATION_ERROR',
  'HARNESS_ERROR',
  'NOT_FOUND',
  'OK',
  'BATCH_TOO_LARGE',
  'PHASE_ADVANCEMENT_NOT_FINAL',
  'EXTERNAL_LABOR_DISABLED',
] as const satisfies readonly string[];

/** Boundary-emitted result code variant. */
export type BoundaryResultCode = (typeof BOUNDARY_RESULT_CODES)[number];

/** Hire/delegation tools gated by the run's external-labor policy. */
export const EXTERNAL_LABOR_GATED_TOOLS: ReadonlySet<string> = new Set([
  'hire_worker',
  'hire_contractor',
  'cancel_contractor_booking',
  'assign_task',
  'delegate_work_order',
]);

/** Disclosed failure-lock state for an agent-facing observation. */
export interface PhaseLockView {
  readonly tool: string;
  readonly failureCount: number;
  readonly clearingPhase: string;
  readonly expectedRecoveryTick: number;
}

/** Attaches bounded round and failure-lock telemetry to a get_observation payload. */
export function withObservationRounds(
  data: unknown,
  telemetry: {
    readonly roundsUsed: number;
    readonly roundsLeft: number;
    readonly phaseLocks?: readonly PhaseLockView[];
  },
  phase: string,
): unknown {
  return {
    ...(data !== null && typeof data === 'object' ? data : {}),
    rounds: {
      used: telemetry.roundsUsed,
      left: telemetry.roundsLeft,
      max: telemetry.roundsUsed + telemetry.roundsLeft,
      phase,
    },
    ...(telemetry.phaseLocks === undefined
      ? {}
      : { phaseLocks: telemetry.phaseLocks }),
  };
}

/** Recovery escapes advertised only when the current session can call them. */
export function blockedAlternatives(
  callable: ReadonlySet<string>,
  crewHired: number,
): readonly string[] {
  const candidates =
    crewHired === 0
      ? ['get_owner_status', 'rest_until_fit', 'end_day']
      : [
          'get_owner_status',
          'rest_until_fit',
          'assign_task',
          'delegate_work_order',
          'end_day',
        ];
  return candidates.filter((name) => callable.has(name));
}

/** Every handler result code currently in the tool surface (generated inventory). */
export const TOOL_RESULT_CODES = [
  'ACREAGE_REPORT_MISSING',
  'ACREAGE_SPOT_CHECK_FAILED',
  'ADVICE_EXPIRED',
  'ALREADY_ACTIVE',
  'ALREADY_ATTENDED',
  'ALREADY_CONTAINED',
  'ALREADY_CONSUMED',
  'ALREADY_ENROLLED',
  'ALREADY_BUILT',
  'ALREADY_STOCKED',
  'ALREADY_SHEARED',
  'ALREADY_PROTECTED',
  'ALREADY_CONVERTED',
  'ALREADY_FILED',
  'ALREADY_HELD',
  'ALREADY_LISTED',
  'ALREADY_SETTLED',
  'ALREADY_LAID_UP',
  'ALREADY_TESTED',
  'ANIMAL_NOT_FOUND',
  'APPEAL_DENIED',
  'APPEAL_GRANTED',
  'AUCTION_BELOW_RESERVE',
  'AUCTION_CLOSED',
  'AUCTION_LIMIT_EXCEEDED',
  'AUCTION_OUTBID',
  'AUCTION_STATE',
  'AUCTION_UNSOLD',
  'AVIAN_EVASION',
  'BATCH_BELOW_MINIMUM',
  'BATCH_TOO_LARGE',
  'BIN_MOISTURE_SPREAD',
  'BOOKING_LIMIT_EXCEEDED',
  'BREEDING_NOT_READY',
  'CAPACITY_EXCEEDED',
  'CALIBRATION_NOT_APPLICABLE',
  'CERTIFICATION_REQUIRED',
  'CLAIM_DENIED',
  'CLAIM_LATE',
  'COD_REQUIRED',
  'COLD_START_REFUSED',
  'COLLATERAL_PLEDGED',
  'COLOSTRUM_WINDOW_OPEN',
  'COMBINE_SETUP_OUT_OF_BOUNDS',
  'COMBINE_SETTINGS_OUT_OF_BOUNDS',
  'COMPOST_COLD',
  'COMPLAINT_RESPONDED',
  'CONCEPTION_FAILED',
  'CONFIRM_REQUIRED',
  'CONSERVATION_NONCOMPLIANCE',
  'CONSULT_STALE',
  'CONTRACT_REVIEW_REQUIRED',
  'CONTRACT_CANCELLED',
  'CONTRACTOR_UNAVAILABLE',
  'CREDIT_DENIED',
  'CROP_FAILED',
  'DISASTER_PREREQUISITE_MISSING',
  'DRENCH_RESISTANCE',
  'CROP_NOT_MATURE',
  'DEADLINE_PASSED',
  'DEADSTOCK_NOT_SALEABLE',
  'BID_BELOW_ENGINE_RESERVE',
  'BELOW_WILTING_POINT',
  'BELOW_STONE_CEILING',
  'BELOW_ECONOMIC_THRESHOLD',
  'CROP_STAND_BLOCKS_SALE',
  'CALLER_PRICING_IGNORED',
  'TIER_NOT_QUALIFIED',
  'TRACEABILITY_INCOMPLETE',
  'NO_POWER_EXPORT',
  'DELIVERY_DEFERRED',
  'DELIVERY_REJECTED',
  'DELIVERY_REQUIRED',
  'DELIVERY_SCHEDULED',
  'DEPOPULATION_ORDER',
  'DUE_SERVICE',
  'DUPLICATE_CONSULT',
  'DUPLICATE_CONTROL',
  'DUPLICATE_FINANCING',
  'DUPLICATE_ID',
  'DUPLICATE_MACHINE',
  'DUPLICATE_SENSOR',
  'DUPLICATE_SPRAY',
  'DUPLICATE_WORKER',
  'ELEVATOR_REJECTED',
  'ENTRY_DENIED',
  'EVASION_SPREAD',
  'EXPIRED_PRODUCT',
  'EXPIRED_STOCK',
  'FIELD_CROP_WORK_PENDING',
  'FIELD_HAS_CROP',
  'FIELD_NOT_TRAFFICABLE',
  'FIELD_OCCUPIED',
  'FIELD_PRACTICE_INELIGIBLE',
  'FIELD_REQUIRED',
  'FORCE_MAJEURE_RELIEF',
  'FROST_RISK',
  'FUEL_EMPTY',
  'FUEL_RESERVE_INSUFFICIENT',
  'FUEL_REQUIRED',
  'FALL_N_GATED',
  'FUNDS_EXHAUSTED',
  'AXLE_FROST_LIMIT',
  'SPRING_FROST_AXLE_LIMIT',
  'GVW_BREACH',
  'GRAIN_HANDLING_PROFILE_UNAVAILABLE',
  'GRAIN_TANK_FULL',
  'PAYLOAD_EXCEEDED',
  'HEADCOUNT_EXCEEDED',
  'HIVE_MOVE_STRESS',
  'HONEY_RESIDUE_VIOLATION',
  'HONEY_WITHDRAWAL_ACTIVE',
  'HOE_NON_ROW_CROP',
  'HOUSING_CAP_EXCEEDED',
  'IMMATURE_BATCH',
  'IMPLEMENT_INCOMPATIBLE',
  'INPUT_ETA_REVISED',
  'INSPECTION_DEFECT',
  'INSPECTION_REQUIRED',
  'INSURANCE_CLAIM_BLOCKED',
  'INSURANCE_REQUIRED',
  'IRRIGATION_ASSET_FAILED',
  'INSURANCE_CLAIM_FILED',
  'INSURANCE_CLAIM_LATE',
  'INSUFFICIENT_CASH',
  'INSUFFICIENT_FORAGE',
  'INSUFFICIENT_FUNDS',
  'INSUFFICIENT_INVENTORY',
  'INSUFFICIENT_SKILL',
  'INSURANCE_APPEAL_GRANTED',
  'INVALID_ROOT_STRUCTURE',
  'INVALID_ROOT_UNIT',
  'NOT_BEARING',
  'ALREADY_HARVESTED',
  'NO_PERENNIAL_BLOCK',
  'INCOMPATIBLE_BENEFICIAL',
  'INVALID_ACRES',
  'INVALID_AMOUNT',
  'INVALID_APPLICATION',
  'ENABLING_TOOL_REQUIRED',
  'NO_MACHINE',
  'NO_FORAGE_STAND',
  'SPECIES_NOT_ALLOWED',
  'NO_LOSS_RECORD',
  'NO_SUCH_LOT',
  'COLD_SEEDBED_ZERO_YIELD',
  'NO_ENERGY_SITES',
  'NOT_IN_REFLECTION',
  'NO_CREW',
  'IDENTITY_GATES_FAILED',
  'NOT_DUE',
  'CROP_UNLABELED',
  'CROP_SCOPE_MISMATCH',
  'STAGE_WINDOW',
  'NOT_SIMULATED',
  'NO_MANAGEMENT_ZONES',
  'BELOW_ACTION_THRESHOLD',
  'RESISTANCE_LIMIT',
  'INVALID_FORECAST_WINDOW',
  'INVALID_HEDGE',
  'INVALID_SALE',
  'SETTLEMENT_RECONCILIATION_FAILED',
  'INVALID_TILL_SETTINGS',
  'LABEL_VIOLATION',
  'LEAD_TIME_EXCEEDS_HORIZON',
  'LEAD_TIME_AFTER_PLANTING_WINDOW',
  'LEASED_MACHINE',
  'LEASE_TERMINATED',
  'LEASE_UNAVAILABLE',
  'LICENCE_REQUIRED',
  'LIGHTNING_WINDOW',
  'LICENSE_REQUIRED',
  'LIEN_RELEASED',
  'LIME_SPREADER_INCOMPATIBLE',
  'LIME_SPREADER_REQUIRED',
  'LIMIT_REACHED',
  'LOAN_LIMIT_EXCEEDED',
  'MACHINE_AT_FULL_CONDITION',
  'REPAIR_ALREADY_PENDING',
  'MACHINE_BUSY',
  'MACHINE_IN_USE',
  'MACHINE_LAID_UP',
  'MACHINE_NOT_DELIVERED',
  'MACHINE_OUT_OF_SERVICE',
  'MAINTENANCE_ALREADY_SCHEDULED',
  'MALTING_SPEC_REQUIRED',
  'MISSING_DOCUMENT',
  'MEMORY_SCHEMA_VIOLATION',
  'MEMORY_SECTION_FULL',
  'NEEDS_RELIST',
  'NEGATIVE_MARGIN',
  'NIGHT_EMERGENCY_COVERED',
  'NIGHT_EMERGENCY_LOSS',
  'NON_CROP_CLAIM_PAID',
  'NON_GRAIN_STORAGE_PROFILE',
  'NO_ROOT_QUALITY',
  'NOTHING_TO_SETTLE',
  'NO_BLOWOUT',
  'NOT_AT_ELEVATOR',
  'NON_ROOT_CROP',
  'NOT_CERTIFIED',
  'NOT_COLLECTED',
  'NOT_ENROLLED',
  'NOT_FOR_SALE',
  'NOT_IMPLEMENTED',
  'NOT_PLEDGED',
  'NOT_VERIFIED',
  'NO_CAPABLE_EQUIPMENT',
  'NO_CROP',
  'NO_DELIVERY_SLOT',
  'NO_FUEL_TANK',
  'NO_HOLD',
  'NO_IRRIGATION_SYSTEM',
  'NO_OFFER',
  'NO_OPERATOR',
  'NO_RESIDUE',
  'OPERATOR_BUSY',
  'OPERATOR_EXHAUSTED',
  'OWNER_HOURS_EXCEEDED',
  'SPECIALTY_REQUIRED',
  'WORKER_NOT_EMPLOYED',
  'WORKER_UNAVAILABLE',
  'PARTS_UNAVAILABLE',
  'PIPE_BURST_ACTIVE',
  'PLANTING_BLOCKED',
  'PREVIEW_ONLY',
  'PRICE_OUT_OF_BAND',
  'POWER_UNIT_REQUIRED',
  'PREREQUISITE',
  'NO_SHOW',
  'PARTIAL_FILL',
  'QUEUED',
  'QUARANTINE_BLOCK',
  'RATES_PENDING',
  'REBREEDING_TOO_SOON',
  'REFUGE_REQUIRED',
  'REFUGE_SHORTFALL',
  'REGULATORY_BLOCK',
  'RENEGOTIATION_REFUSED',
  'RESERVE_ALERT',
  'ROLL_WINDOW_CLOSED',
  'REPLANT_REQUIRED',
  'RESIDUE_REJECTED',
  'RETURNED_PAYMENT',
  'SAFETY_BLOCK',
  'SEED_INVENTORY_SHORTAGE',
  'SMOKE_RESTRICTED',
  'SCC_DUMPED',
  'UNKNOWN_ORDER',
  'ANCILLARY_CAPPED',
  'SALE_REQUIRES_LIEN_RELEASE',
  'SCALE_NOT_MET',
  'SKILL_CAPPED',
  'SKILL_TOO_LOW',
  'SLOT_FULL',
  'SLOT_REQUIRED',
  'SLOT_RESERVED',
  'SOIL_SATURATED',
  'STALE_ADVICE',
  'SPRAYER_SETUP_OUT_OF_BOUNDS',
  'TILLAGE_SYSTEM_CONFLICT',
  'TRANSPLANT_NOT_READY',
  'STANDSTILL_ORDER',
  'STAND_PLAN_REQUIRED',
  'STANDSTILL_BLOCK',
  'NEEDS_SUPERVISION',
  'NEEDS_INPUT_DELIVERY',
  'ZONE_PHI_BLOCKED',
  'STOCK_OUT',
  'STRUCTURE_AT_FULL_CONDITION',
  'SUCCESSION_PLANNED',
  'SUPPLIER_HOLD_RELEASED',
  'TANK_CAPACITY',
  'TANK_FULL',
  'TANK_MIX_INCOMPATIBLE',
  'TANK_MIX_TOO_LARGE',
  'TOP_DRESS_CUTOFF',
  'APPROVAL_REQUIRED',
  'PERMIT_REQUIRED',
  'PPE_REQUIRED',
  'CERT_EXAM_FAILED',
  'CERT_RETRY_COOLDOWN',
  'CERTIFICATE_REQUIRED',
  'UNCLEANED_CHANGEOVER',
  'UNAUTHORIZED_BINDING',
  'UNKNOWN_AUCTION',
  'UNKNOWN_BOOKING',
  'UNKNOWN_CERTIFICATION',
  'UNKNOWN_CHANNEL',
  'UNKNOWN_CONTRACT',
  'UNKNOWN_CROP',
  'UNKNOWN_FIELD',
  'UNKNOWN_HERD',
  'UNKNOWN_ID',
  'UNKNOWN_LANDLORD',
  'UNKNOWN_LEASE',
  'UNKNOWN_LISTING',
  'UNKNOWN_LOAN',
  'UNKNOWN_LOT',
  'UNKNOWN_MACHINE',
  'UNKNOWN_NEIGHBOUR',
  'UNKNOWN_NOTICE',
  'UNKNOWN_PARCEL',
  'UNKNOWN_POLICY',
  'UNKNOWN_POSITION',
  'UNKNOWN_PROCEDURE',
  'UNKNOWN_PRODUCT',
  'UNKNOWN_PROFILE',
  'UNKNOWN_PROGRAM',
  'UNKNOWN_PROGRAMME',
  'UNKNOWN_RECORD',
  'UNKNOWN_SERVICE',
  'UNKNOWN_SESSION',
  'UNKNOWN_SITE',
  'UNKNOWN_SOURCE',
  'UNKNOWN_SPECIES',
  'UNKNOWN_SPECIALIST',
  'UNKNOWN_STRUCTURE',
  'UNKNOWN_TASK',
  'UNKNOWN_EQUIPMENT',
  'UNKNOWN_VARIETY',
  'UNKNOWN_WELL',
  'UNKNOWN_WORKER',
  'UNKNOWN_WORK_ORDER',
  'UNKNOWN_ZONE',
  'UNLINKED_EVENT',
  'UNPRICED_CROP',
  'UNSAFE_STORAGE',
  'UNSUPPORTED',
  'UNSUPPORTED_CROP',
  'USED_UNAVAILABLE',
  'VALIDATION_ERROR',
  'WAGE_OUT_OF_BAND',
  'WEATHER_SEED_UNAVAILABLE',
  'WET_BALING_COMBUSTION_RISK',
  'WEED_PRESSURE_BELOW_THRESHOLD',
  'WEED_TOO_LARGE_FOR_MECHANICAL',
  'WITHDRAWAL_BLOCKED',
  'WITHDRAWAL_TOO_SHORT',
  'WORK_ORDER_NOT_QUEUED',
  'WORKER_ID_RESERVED',
  'WRONG_FIELD',
  'WRONG_SPECIES',
  'ZONE_NOT_FOUND',
  'ZONE_NOT_MATURE',
  // Codes surfaced from engine helpers and domain result unions.
  'ACCEPTED',
  'ACIDOSIS_RISK',
  'AUCTION_NOT_OPEN',
  'AUDIT_FAILED',
  'BUNK_CROWDED',
  'BUNK_OK',
  'BUYER_CHANNEL_CAP',
  'CAPACITY_REGRESSION',
  'BUYER_SUSPENDED',
  'COHORT_MIXED_WITHDRAWAL',
  'COOLER_FAILURE',
  'COOLER_UNAVAILABLE',
  'COPPER_TOXICITY',
  'COUNTERED',
  'DAILY_HOURS_EXCEEDED',
  'DISPOSAL_LATE',
  'DURATION_SHORT',
  'DYSTOCIA_LOSS',
  'EXPIRED',
  'EMPTY_HERD',
  'FENCE_DOWN',
  'FOREMAN_NOT_AUTHORISED',
  'FIELD_IS_ENERGY_SITE',
  'HIERARCHY_INVALID',
  'HOUSING_FULL',
  'INVALID',
  'INVALID_REPORT',
  'INVALID_QUANTITY',
  'LAMBING_KIT_SHORT',
  'MANAGER_NOT_FOREMAN',
  'MOVEMENT_OK',
  'NOT_TASK_MANAGER',
  'MYCOTOXIN_RISK',
  'NO_IRRIGATION_NEEDED',
  'NO_WATER_RIGHT',
  'NOT_READY',
  'OUT_OF_HOURS',
  'OUT_OF_SEASON',
  'OUTSIDE_FILING_WINDOW',
  'OUTSIDE_HARVEST_WINDOW',
  'OWNER_CAPABILITY_BLOCKED',
  'OPERATOR_NOT_QUALIFIED',
  'OPERATOR_COMMITTED',
  'OVERDOSE_RISK',
  'PASTURE_ASSET_FAILED',
  'OWNERSHIP_TRANSFERRED',
  'SPAN_EXCEEDED',
  'PRODUCT_SPECIES_MISMATCH',
  'RECORD_CAP_EXCEEDED',
  'REFUSED',
  'REJECTED',
  'RESISTANCE_RISK',
  'ROUTE_MISMATCH',
  'SPECIES_CROSS_USE',
  'TIER_NOT_QUALIFIED',
  'TASK_NOT_REINSTRUCTABLE',
  'TASK_NOT_REVIEWABLE',
  'TREATMENT_OK',
  'UNDERDOSE_RISK',
  'UNKNOWN_IMPLEMENT',
  'VET_SCRIPT_REQUIRED',
  'WATER_EMPTY',
  'WATER_OK',
  'WATER_RIGHT_ACREAGE_EXCEEDED',
  'WATER_RIGHT_EXCEEDED',
  'WATER_UNDERSIZED',
  'WELL_CAPACITY_EXCEEDED',
  'WITHDRAWAL_ACTIVE',
  'WRONG_PHASE',
  'CALVING_RISK',
  'SPECIALTY_PROGRAMME_REQUIRED',
  'UNSUPPORTED_PRODUCT',
  'ADVISORY_ONLY',
  'UNKNOWN_COLLATERAL',
  'PAYOFF_REQUIRED',
  'REINSTATEMENT_REQUIRED',
  'ALREADY_CLOSED',
  'PERIOD_CLOSED',
  'NO_MARKET_QUOTE',
  'NOT_SELLABLE',
  'WEAN_NOT_READY',
  'INSUFFICIENT_HEAD',
  'FEED_HOLD',
  'DUPLICATE_EQUIPMENT',
  'SERVICE_NOT_DUE',
  'PARLOR_BUSY',
  'PARLOR_OVER_CAPACITY',
  'USE_APIARY_TOOL',
  'UNKNOWN_REQUEST',
  'ALREADY_DECIDED',
  'NOT_ACCEPTABLE',
  // Cross-wave handler additions. Purpose: keep ordinary domain refusals on the
  // wire as `rejected` instead of being reclassified as HARNESS_ERROR by the
  // dispatcher's `isKnownToolCode` gate. Owner: tool boundary. Sync: this block
  // mirrors every `code: '...'` literal emitted by tools/**, including the
  // codes introduced by the entity-readiness waves; the boundary inventory test
  // re-extracts those literals on every run.
  'ALREADY_APPLIED',
  'ALREADY_DRAWN_OUT',
  'ALREADY_DRY',
  'ALREADY_INSTALLED',
  'ALREADY_WINTERISED',
  'ANTIBIOTIC_SCREEN_POSITIVE',
  'BOOKING_ALREADY_USED',
  'BOOKING_TERM_MISMATCH',
  'BOOKING_WINDOW_CLOSED',
  'CALIBRATION_STATUS',
  'COOP_CALL_PAID',
  'COOP_REJOIN_COOLDOWN',
  'CRP_COVER',
  'DRYER_BROKEN',
  'DUPLICATE_ADVICE_REQUEST',
  'DUPLICATE_DONATION',
  'DUPLICATE_STRUCTURE',
  'FEED_FROZEN',
  'FEED_SOAKED',
  'FORAGE_BALE_BLOCKED',
  'FROST_BEFORE_COMPLETION',
  'HERBICIDE_CARRYOVER_HIGH',
  'FROZEN_GROUND',
  'FUEL_RESERVE_LOW',
  'GRID_DOWN',
  'GRAIN_TANK_EMPTY',
  'GRAIN_TANK_UNLOADED',
  'HARVEST_OUTSIDE_HORIZON',
  'HERBICIDE_CARRYOVER_HIGH',
  'INTAKE_CAPACITY_EXCEEDED',
  'INVALID_CLAMP_HOLD_DAYS',
  'INVALID_COUNTERPARTY',
  'INVALID_TOPIC',
  'MACHINE_ON_LOAN',
  'MACHINE_UNLAID_UP',
  'MILK_HOLD',
  'NEIGHBOUR_MISMATCH',
  'NOT_A_COVER',
  'NO_WORK_EVIDENCE',
  'LEASE_NOTICE_GIVEN',
  'NON_GRAIN_LOT',
  'NON_PRODUCE_CROP',
  'NO_ACTIVE_CROP',
  'NO_AUTHORITY',
  'NO_COVERED_STORAGE',
  'NO_DEFAULT',
  'NO_DIGESTATE_INPUT',
  'NO_DRYER_FUEL',
  'NO_FLOOD',
  'NO_GRAIN_TO_UNLOAD',
  'NO_NEW_CREDIT',
  'OUTSIDE_LIFTING_WINDOW',
  'PAD_UNTRAFFICABLE',
  'PLANTING_NOT_BOUND',
  'PLOW_REQUIRED',
  'ROOT_HOLDING_WINDOW_EXCEEDED',
  'ROOT_STORAGE_SETTING_OUT_OF_BAND',
  'SHED_FAILED',
  'SHED_FULL',
  'SCOUT_REQUIRED',
  'SOURCE_UNAVAILABLE_DROUGHT',
  'SPRAYER_BOOM_DRAINED',
  'WEED_RESISTANCE_BUILDING',
  'WEED_RESISTANCE_LIMIT',
  'WEED_SEEDBANK_HIGH',
  'STRUCTURE_FAILED',
  'UNKNOWN_ASSET',
  'UNKNOWN_CONTRACTOR',
  'UNKNOWN_STRUCTURE_KIND',
  'UNACCEPTED_GRADE',
  'NON_ORNAMENTAL_LOT',
  'WRONG_COUNTERPARTY',
] as const satisfies readonly string[];

/** Handler-emitted result code variant. */
export type HandlerToolResultCode = (typeof TOOL_RESULT_CODES)[number];

/**
 * Legitimate domain rejections: the call was well-formed but the rules of the
 * domain refused it. These surface as `rejected` rather than harness faults.
 */
export const DOMAIN_REJECTION_CODES = [
  'UNACCEPTED_GRADE',
  'NON_ORNAMENTAL_LOT',
  'ACREAGE_REPORT_MISSING',
  'ALREADY_LAID_UP',
  'ALREADY_TESTED',
  'APPEAL_DENIED',
  'AUCTION_BELOW_RESERVE',
  'AUCTION_OUTBID',
  'CERT_EXAM_FAILED',
  'CERT_RETRY_COOLDOWN',
  'CERTIFICATION_REQUIRED',
  'CALIBRATION_NOT_APPLICABLE',
  'COLD_START_REFUSED',
  'CLAIM_DENIED',
  'CLAIM_LATE',
  'CONSERVATION_NONCOMPLIANCE',
  'BELOW_WILTING_POINT',
  'BELOW_STONE_CEILING',
  'BELOW_ECONOMIC_THRESHOLD',
  'DUPLICATE_CONTROL',
  'DUPLICATE_SENSOR',
  'DUPLICATE_SPRAY',
  'INCOMPATIBLE_BENEFICIAL',
  'INSUFFICIENT_INVENTORY',
  'DEADLINE_PASSED',
  'DEADSTOCK_NOT_SALEABLE',
  'BID_BELOW_ENGINE_RESERVE',
  'CROP_STAND_BLOCKS_SALE',
  'TRACEABILITY_INCOMPLETE',
  'NO_POWER_EXPORT',
  'DISASTER_PREREQUISITE_MISSING',
  'ENABLING_TOOL_REQUIRED',
  'OUT_OF_HOURS',
  'SETTLEMENT_RECONCILIATION_FAILED',
  'FIELD_PRACTICE_INELIGIBLE',
  'FIELD_REQUIRED',
  'FUEL_EMPTY',
  'FUEL_RESERVE_INSUFFICIENT',
  'FUEL_REQUIRED',
  'NO_BLOWOUT',
  'NO_FORAGE_STAND',
  'NO_MACHINE',
  'POWER_UNIT_REQUIRED',
  'SPECIES_NOT_ALLOWED',
  'NO_LOSS_RECORD',
  'NO_SUCH_LOT',
  'COLD_SEEDBED_ZERO_YIELD',
  'NO_ENERGY_SITES',
  'HONEY_RESIDUE_VIOLATION',
  'HONEY_WITHDRAWAL_ACTIVE',
  'PIPE_BURST_ACTIVE',
  'IDENTITY_GATES_FAILED',
  'CROP_UNLABELED',
  'CAPACITY_REGRESSION',
  'NEEDS_INPUT_DELIVERY',
  'STAGE_WINDOW',
  'BELOW_ACTION_THRESHOLD',
  'RESISTANCE_LIMIT',
  'NO_MANAGEMENT_ZONES',
  'FUNDS_EXHAUSTED',
  'INSURANCE_CLAIM_BLOCKED',
  'INSURANCE_CLAIM_LATE',
  'INSURANCE_REQUIRED',
  'INVALID_ACRES',
  'INVALID_AMOUNT',
  'INVALID_APPLICATION',
  'MISSING_DOCUMENT',
  'NO_PERENNIAL_BLOCK',
  'NOT_CERTIFIED',
  'OPERATOR_EXHAUSTED',
  'OPERATOR_NOT_QUALIFIED',
  'OPERATOR_COMMITTED',
  'PPE_REQUIRED',
  'SPECIALTY_REQUIRED',
  'OWNER_HOURS_EXCEEDED',
  'FALL_N_GATED',
  'LIGHTNING_WINDOW',
  'REFUGE_SHORTFALL',
  'ROLL_WINDOW_CLOSED',
  'SEED_INVENTORY_SHORTAGE',
  'SMOKE_RESTRICTED',
  'SOIL_SATURATED',
  'STALE_ADVICE',
  'WRONG_FIELD',
  'OUTSIDE_FILING_WINDOW',
  'CERTIFICATE_REQUIRED',
  'RATES_PENDING',
  'UNLINKED_EVENT',
  'WITHDRAWAL_TOO_SHORT',
  'ADVISORY_ONLY',
  'UNKNOWN_COLLATERAL',
  'PAYOFF_REQUIRED',
  'REINSTATEMENT_REQUIRED',
  'ALREADY_CLOSED',
  'NO_MARKET_QUOTE',
  'NOT_SELLABLE',
  'WEAN_NOT_READY',
  'INSUFFICIENT_HEAD',
  'FEED_HOLD',
  // Cross-wave domain refusals: classification as domain (not harness) keeps
  // failed-but-well-formed calls retryable and telemetry clean.
  'ALREADY_APPLIED',
  'ALREADY_DRAWN_OUT',
  'ALREADY_DRY',
  'ALREADY_INSTALLED',
  'ALREADY_WINTERISED',
  'ANTIBIOTIC_SCREEN_POSITIVE',
  'BOOKING_ALREADY_USED',
  'BOOKING_TERM_MISMATCH',
  'BOOKING_WINDOW_CLOSED',
  'COOP_CALL_PAID',
  'COOP_REJOIN_COOLDOWN',
  'DRYER_BROKEN',
  'DUPLICATE_ADVICE_REQUEST',
  'DUPLICATE_DONATION',
  'DUPLICATE_STRUCTURE',
  'FEED_FROZEN',
  'FEED_SOAKED',
  'FORAGE_BALE_BLOCKED',
  'FROST_BEFORE_COMPLETION',
  'HERBICIDE_CARRYOVER_HIGH',
  'FROZEN_GROUND',
  'FUEL_RESERVE_LOW',
  'GRID_DOWN',
  'GRAIN_TANK_EMPTY',
  'GRAIN_TANK_UNLOADED',
  'INTAKE_CAPACITY_EXCEEDED',
  'INVALID_CLAMP_HOLD_DAYS',
  'INVALID_COUNTERPARTY',
  'INVALID_TOPIC',
  'MACHINE_ON_LOAN',
  'MACHINE_UNLAID_UP',
  'MILK_HOLD',
  'NEIGHBOUR_MISMATCH',
  'NOT_A_COVER',
  'NO_WORK_EVIDENCE',
  'LEASE_NOTICE_GIVEN',
  'NON_GRAIN_LOT',
  'NON_PRODUCE_CROP',
  'NO_ACTIVE_CROP',
  'NO_AUTHORITY',
  'NO_COVERED_STORAGE',
  'NO_DEFAULT',
  'NO_DIGESTATE_INPUT',
  'NO_DRYER_FUEL',
  'NO_FLOOD',
  'NO_GRAIN_TO_UNLOAD',
  'NO_NEW_CREDIT',
  'OUTSIDE_LIFTING_WINDOW',
  'PAD_UNTRAFFICABLE',
  'PLANTING_NOT_BOUND',
  'PLOW_REQUIRED',
  'ROOT_HOLDING_WINDOW_EXCEEDED',
  'ROOT_STORAGE_SETTING_OUT_OF_BAND',
  'SHED_FAILED',
  'SHED_FULL',
  'SCOUT_REQUIRED',
  'SOURCE_UNAVAILABLE_DROUGHT',
  'SPRAYER_BOOM_DRAINED',
  'WEED_RESISTANCE_BUILDING',
  'WEED_RESISTANCE_LIMIT',
  'WEED_SEEDBANK_HIGH',
  'STRUCTURE_FAILED',
  'UNKNOWN_ASSET',
  'UNKNOWN_CONTRACTOR',
  'UNKNOWN_STRUCTURE_KIND',
  'WRONG_COUNTERPARTY',
  'PRICE_OUT_OF_BAND',
] as const satisfies readonly ToolResultCode[];

/** Codes that always indicate a harness fault, never a domain rejection. */
export const HARNESS_FAULT_CODES = ['HARNESS_ERROR'] as const;

/** O(1) membership sets derived from the literal tuples. */
const BOUNDARY_RESULT_CODE_SET: ReadonlySet<string> = new Set(
  BOUNDARY_RESULT_CODES,
);
const TOOL_RESULT_CODE_SET: ReadonlySet<string> = new Set(TOOL_RESULT_CODES);
const CANONICAL_TOOL_ERROR_CODE_SET: ReadonlySet<string> = new Set(
  CANONICAL_TOOL_ERROR_CODES,
);
const ERROR_CODE_SET: ReadonlySet<string> = new Set(ERROR_CODES);
const DOMAIN_REJECTION_CODE_SET: ReadonlySet<string> = new Set(
  DOMAIN_REJECTION_CODES,
);
const HARNESS_FAULT_CODE_SET: ReadonlySet<string> = new Set(
  HARNESS_FAULT_CODES,
);

/** True when a code is a well-formed call refused by domain rules. */
export function isDomainRejectionCode(code: string): boolean {
  return DOMAIN_REJECTION_CODE_SET.has(code);
}

/** True when a code denotes a harness fault rather than an agent-facing outcome. */
export function isHarnessFaultCode(code: string): boolean {
  return HARNESS_FAULT_CODE_SET.has(code);
}

/** True when a code is one the dispatcher can emit without a handler. */
export function isBoundaryResultCode(code: string): boolean {
  return BOUNDARY_RESULT_CODE_SET.has(code);
}

/** Validates a loosely typed handler code at the dispatcher seam.
 *
 * Purpose: narrow engine-helper `string` codes to the closed public union at
 * one audited point; an unregistered code fails loudly instead of being
 * silently reclassified as `HARNESS_ERROR` downstream.
 * Owner: the tool boundary. Sync: register every code this can accept in
 * `TOOL_RESULT_CODES`, `BOUNDARY_RESULT_CODES`, or the canonical taxonomy.
 */
export function requireToolResultCode(code: string): ToolResultCode {
  if (!isKnownToolCode(code)) {
    throw new TypeError(`Unregistered tool result code: ${code}`);
  }
  return code;
}

/** Maps legacy codes onto the canonical families agents branch on.
 *
 * The dispatcher calls this once at envelope construction for both success and
 * rejection arms, retaining the emitter's raw code in envelope data. The declared
 * `CanonicalToolErrorCode | string` return type is intentionally wide: a string
 * that is neither canonical nor a listed alias passes through unchanged, so the
 * effective return type is `string`. Callers that need a closed union must use
 * `requireToolResultCode` instead.
 */
export function canonicalToolCode(
  code: string,
): CanonicalToolErrorCode | string {
  if (CANONICAL_TOOL_ERROR_CODE_SET.has(code)) return code;
  return LEGACY_TOOL_CODE_ALIASES[code] ?? code;
}

/** True when the code is a registered handler result code. */
export function isKnownToolCode(code: string): code is ToolResultCode {
  return (
    code === 'OK' ||
    TOOL_RESULT_CODE_SET.has(code) ||
    BOUNDARY_RESULT_CODE_SET.has(code) ||
    CANONICAL_TOOL_ERROR_CODE_SET.has(code) ||
    ERROR_CODE_SET.has(code)
  );
}

/** Structured classification of an exception thrown by a tool handler.
 *
 * Every classification branch returns a registered code: harness faults and
 * boundary rejections use canonical literals, while domain rejections carry
 * the engine `ErrorCode` verbatim.
 */
export interface ClassifiedToolError {
  readonly code: ToolResultCode;
  readonly message: string;
  readonly harness: boolean;
}

/**
 * Classifies a thrown handler exception at the tool boundary.
 *
 * Implemented policy (keep in sync with core/errors.ts and the boundary tests):
 * - `ToolInputError` (a `FarmBenchValidationError`): VALIDATION_ERROR,
 *   `harness: false`. Agent-controlled input must be rejected typed at the
 *   source; raw throws do not get reclassified here.
 * - `FarmBenchError`: its stable `code`, `harness: false`. The branch is kept
 *   for typed domain errors thrown by any layer (including future/public
 *   consumers), not just today's engine helpers.
 * - `HarnessError`, unexpected `Error`/`RangeError`/`TypeError`, and non-`Error`
 *   throws: HARNESS_ERROR, `harness: true`, preserving the message as evidence.
 *   Real programming faults must still fail the attempt.
 */
export function classifyToolError(error: unknown): ClassifiedToolError {
  const message = errorMessage(error);
  if (error instanceof HarnessError) {
    return { code: 'HARNESS_ERROR', message, harness: true };
  }
  if (error instanceof FarmBenchValidationError) {
    return { code: 'VALIDATION_ERROR', message, harness: false };
  }
  if (error instanceof FarmBenchError) {
    return { code: error.code, message, harness: false };
  }
  // An unexpected TypeError/RangeError escaping a handler is a programming
  // fault, not agent input: boundary parsers throw ToolInputError explicitly.
  return { code: 'HARNESS_ERROR', message, harness: true };
}
