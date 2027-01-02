/** Defines tool contracts and shared argument parsing and phase-availability helpers. */
import type { UnknownRecord } from 'type-fest';
import type { LoadedCatalogBundle } from '../catalog/loader.ts';
import { ToolInputError } from '../core/errors.ts';
import { ORG_OWNER_ID } from '../engine/delegation.ts';
import type { CapacityResources } from '../engine/scheduler/capacity.ts';
import type { FarmState } from '../engine/state/types.ts';
import rawFallbacks from './input-schema-fallbacks.json' with { type: 'json' };
import {
  CANONICAL_TOOL_ERROR_CODES,
  isBoundaryResultCode,
  isDomainRejectionCode,
  isHarnessFaultCode,
  isKnownToolCode,
} from './tool-codes.ts';

/**
 * Owner-only authority for lease binding, repricing and termination.
 * Purpose: a delegated manager may run farm work but must not change tenancy
 * economics; callers return `UNAUTHORIZED_BINDING` when this is false.
 * Owner: tools/registry-types.ts. Sync: mirrors `ORG_OWNER_ID`; an omitted
 * manager id is the owner so opening-state calls keep working.
 */
export function hasLeaseBindingAuthority(
  managerId: string | undefined,
): boolean {
  return (managerId ?? ORG_OWNER_ID) === ORG_OWNER_ID;
}

/** Structured tool invocation result exchanged between registry types callers.
 *
 * Handler codes are loosely typed because many engine helpers return `string`;
 * the dispatcher narrows them to the closed `ToolResultCode` union for the
 * public `ToolEnvelope`. This keeps validation at the boundary instead of
 * forcing every helper to carry a literal union.
 */
export interface ToolInvocationResult {
  readonly state: FarmState;
  readonly code: string;
  readonly data: unknown;
  /** Agent-visible execution status derived from `code`. */
  readonly status?: ToolStatus;
}

/** Structured tool invocation context exchanged between registry types callers. */
export interface ToolInvocationContext {
  readonly catalog?: LoadedCatalogBundle;
  readonly capacityResources?: CapacityResources;
  readonly seed?: string;
  readonly includeYesterday?: boolean;
  /** Run-scoped grid truth; absent for direct/legacy callers. */
  readonly gridWorld?: import('../engine/spatial/grid-tick.ts').GridWorld;
  /** Run-scoped roll-up memo paired with gridWorld. */
  readonly rollupCache?: import('../engine/spatial/parallel/rollup-cache.ts').RollupCache;
  /** Exact tick set the session was built with; the observation publishes it. */
  readonly systemNames?: readonly import('../engine/tick.ts').TickSystemName[];
  /** Session transcript so `get_observation` matches the prompt view. */
  readonly transcript?: readonly import('../engine/observe.ts').TranscriptObservation[];
  /** Precomputed NAV snapshot so the observation tool skips a rescore. */
  readonly navCents?: number;
  /**
   * Immutable opening state of the run the session belongs to. Pricing a
   * live state against it is what makes a read equal the mark `scoreFarmRun`
   * publishes; absent for direct/legacy callers, which fall back to the state.
   */
  readonly openingState?: import('../engine/state/types.ts').FarmState;
  /** Session failure-lock telemetry projected into observations. */
  readonly phaseLocks?: readonly {
    readonly tool: string;
    readonly failureCount: number;
    readonly clearingPhase: string;
    readonly expectedRecoveryTick: number;
  }[];
  /**
   * Absolute run day at which the attempt horizon closes, or null when
   * unbounded. Threaded so a crop whose harvest window lies past the horizon
   * is refused at planting instead of becoming an unreachable dead end.
   */
  readonly horizonEndAbsoluteDay?: number | null;
  /** Session-level provenance of the market-rhythm seam, when known. */
  readonly marketRhythmEnabledBy?: 'preexisting' | 'createSession' | 'disabled';
}

/** Structured tool definition exchanged between registry types callers. */
export interface ToolDefinition {
  readonly name: string;
  readonly domain: string;
  readonly action: string;
  /**
   * Canonical action names an advertised `tool action:x` hint may carry.
   * Absent for tools whose action vocabulary is not enumerated here.
   */
  readonly actions?: readonly string[];
  readonly phase: string;
  readonly description: string;
  readonly available?: (state: FarmState) => boolean;
  readonly prerequisite?: string;
  /**
   * Read-only tools never mutate state. Their result data is projected through
   * the run's observability level exactly once at the dispatcher boundary.
   */
  readonly readOnly?: boolean;
  /** Agent-safe tools may be exposed to a provider; defaults to true. */
  readonly agentSafe?: boolean;
  /**
   * True when the public `dry_run` preview flag is accepted by this tool.
   * Set by the registry from the dry-run domain allowlist; the validation
   * boundary rejects `dry_run` when this is absent so a schema-conformant
   * caller cannot preview a tool that has no isolated preview path.
   */
  readonly acceptsDryRun?: boolean;
  /** Optional JSON Schema for projected read output; used by contract tests. */
  readonly outputSchema?: Record<string, unknown>;
  /**
   * Placeholder tool: registered and visible to operators/tests, excluded from
   * the provider-facing schema and prompt until it is wired. Never deleted.
   */
  readonly placeholder?: boolean;
  /**
   * Optional JSON Schema for the tool's arguments. When present the dispatcher
   * validates every call before invoking the handler and rejects invalid input
   * with `VALIDATION_ERROR` (never a handler throw, never a silent default).
   * Closed schemas (`additionalProperties: false`) roll out per tool; tools
   * without a schema keep the permissive boundary during the migration.
   */
  readonly inputSchema?: Record<string, unknown>;
  /**
   * Dispatch validation schema for generated tools.
   * Purpose: keeps caller price aliases that handlers accept-and-ignore
   * expressible at the boundary while validating unknown keys. Owner: tool
   * registry. Sync: includes every key in the generated `inputSchema` plus the
   * broad domain aliases the ignored-argument contract relies on.
   */
  readonly validationInputSchema?: Record<string, unknown>;
  /** True when `inputSchema` is the generated B-03 closed migration schema. */
  readonly inputSchemaGenerated?: boolean;
  readonly invoke: (
    state: FarmState,
    args: unknown,
    context?: ToolInvocationContext,
  ) => ToolInvocationResult;
}

/** Codes that represent an accepted action, including pending/partial ones. */
export const ACCEPTED_TOOL_RESULT_CODES: ReadonlySet<string> = new Set([
  'OK',
  'QUEUED',
  'PARTIAL_FILL',
  // A delivery booking + haul work order committed; the sale itself is
  // deferred to `settle_elevator` once the haul completes.
  'DELIVERY_SCHEDULED',
]);

/** One success predicate shared by dispatch, drivers, and telemetry. */
export function toolSucceeded(code: string): boolean {
  return ACCEPTED_TOOL_RESULT_CODES.has(code);
}

/**
 * True when a tool is a read-only projection (explicit flag or `get_*`).
 * An explicit `readOnly: false` wins over the name prefix so a paid `get_`
 * mutation is not misclassified at the dispatcher boundary.
 */
export function isReadOnlyTool(tool: ToolDefinition): boolean {
  if (tool.readOnly === false) return false;
  return tool.readOnly === true || tool.name.startsWith('get_');
}

/** Shared phase codes constant used across registry types calculations. */
export const PHASE_CODES: Readonly<Record<string, string>> = {
  morning: 'M',
  afternoon: 'A',
  evening: 'E',
  night: 'N',
  reflection: 'R',
};

// @lat: [[tool-domains#Tool domains#Schema fallbacks]]
/**
 * Checks whether a tool's phase declaration includes the current phase; one
 * gate for dispatcher calls and the registry phase index. Both the requested
 * phase and each declared segment are normalized through PHASE_CODES, so a
 * name/code mismatch surfaces as PHASE_NOT_ALLOWED on valid calls.
 */
export function isToolAvailableInPhase(
  tool: ToolDefinition,
  phase: string,
): boolean {
  const wantedCode = PHASE_CODES[phase] ?? phase;
  return (
    tool.phase === '*' ||
    tool.phase
      .split('/')
      .some((declared) => (PHASE_CODES[declared] ?? declared) === wantedCode)
  );
}

/** Coerces object-like tool arguments to a record, defaulting other values to empty. */
export function asRecord(args: unknown): UnknownRecord {
  return args !== null && typeof args === 'object'
    ? (args as UnknownRecord)
    : {};
}

/**
 * Caller-supplied grade/moisture/health/price attestation keys. Settlement
 * rests only on persisted fields (`effectiveGradeForLot`, sale gates); these
 * labels are never authoritative. Closed schemas reject unknown keys with
 * `VALIDATION_ERROR` while permissive tools ignore-and-echo them in
 * `ignoredArgs`.
 */
export const CALLER_ATTESTATION_ARG_KEYS: readonly string[] = [
  'grade',
  'gradeId',
  'gradeLabel',
  'grade_label',
  'moisturePct',
  'moisture_pct',
  'moisture',
  'healthPct',
  'health_pct',
  'health',
  'healthStatus',
  'health_status',
  'priceCents',
  'price_cents',
  'price',
  'priceCentsPerUnit',
  'price_per_unit',
  'premiumPct',
  'premium_pct',
  'premiumPercent',
];

/**
 * Returns the attested grade/moisture/health/price keys present in normalized
 * args so handlers echo them in `ignoredArgs` instead of settling on them.
 * Pure; never throws.
 */
export function callerAttestationIgnoredArgs(args: unknown): readonly string[] {
  const record = asRecord(args);
  return CALLER_ATTESTATION_ARG_KEYS.filter((key) => record[key] !== undefined);
}

/** Reads a required string argument or throws ToolInputError at the boundary. */
export function requiredStringArg(
  args: Record<string, unknown>,
  key: string,
): string {
  const value = args[key];
  if (typeof value !== 'string' || value.length === 0) {
    throw new ToolInputError(
      `tool argument "${key}" must be a non-empty string`,
    );
  }
  return value;
}

/** Reads a required finite number argument or throws ToolInputError. */
export function requiredNumberArg(
  args: Record<string, unknown>,
  key: string,
): number {
  const value = args[key];
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    throw new ToolInputError(`tool argument "${key}" must be a finite number`);
  }
  return value;
}

/** Reads an optional string argument without inventing a required default. */
export function optionalStringArg(
  args: Record<string, unknown>,
  key: string,
): string | undefined {
  const value = args[key];
  return typeof value === 'string' && value.length > 0 ? value : undefined;
}

/** Reads a string argument, returning an empty string when it is absent or invalid. */
export function stringArg(args: Record<string, unknown>, key: string): string {
  const value = args[key];
  return typeof value === 'string' ? value : '';
}

/** Returns the first non-empty string argument among the requested keys.
 *
 * Kept for semantic fallbacks across distinct names (transport vs
 * transportCondition, pathogen vs disease). Pure snake_case/camelCase
 * spellings of one key go through normalizeToolArgKeys at the invoke
 * boundary instead, then read with stringArg.
 */
export function stringArgAny(
  args: Record<string, unknown>,
  ...keys: string[]
): string {
  for (const key of keys) {
    const value = args[key];
    if (typeof value === 'string' && value.length > 0) {
      return value;
    }
  }
  return '';
}

const EXTRA_DECLARED_ARG_KEYS: readonly string[] = [
  'advisoryOnly',
  'binId',
  'enforcePayback',
  'evidence',
  'inspect',
  'practice',
  'programmeId',
  'rateLPerAc',
];

function snakeCaseArgKey(key: string): string {
  return key
    .replace(/([A-Z]+)([A-Z][a-z])/g, '$1_$2')
    .replace(/([a-z0-9])([A-Z])/g, '$1_$2')
    .toLowerCase();
}

const GENERATED_TOOL_ARG_ALIASES: Readonly<Record<string, string>> =
  Object.fromEntries(
    [
      ...new Set([
        ...Object.values(rawFallbacks.tools).flat(),
        ...EXTRA_DECLARED_ARG_KEYS,
      ]),
    ]
      .filter((key) => /[a-z][A-Z]/.test(key))
      .map((key) => [snakeCaseArgKey(key), key] as const)
      .filter(([snake]) => snake !== 'dry_run'),
  );

/**
 * Snake-case tool-arg aliases mirrored to their canonical camelCase keys at
 * the invoke boundary, without overwriting an explicit camelCase value or
 * deleting the original key. `dry_run` is deliberately absent: it is the
 * public preview flag, not an id alias.
 */
export const TOOL_ARG_ALIASES: Readonly<Record<string, string>> = {
  ...GENERATED_TOOL_ARG_ALIASES,
  premium_pct: 'premiumPct',
  premium_percent: 'premiumPct',
  herd_id: 'herdId',
  housing_id: 'housingId',
  premises_id: 'premisesId',
  colony_id: 'colonyId',
  field_id: 'fieldId',
  crop_id: 'cropId',
  product_id: 'productId',
  neighbour_id: 'neighbourId',
  machine_id: 'machineId',
  operator_id: 'operatorId',
  work_order_id: 'workOrderId',
  order_id: 'orderId',
  check_kind: 'checkKind',
  lot_id: 'lotId',
  loan_id: 'loanId',
  policy_id: 'policyId',
  worker_id: 'workerId',
  contract_id: 'contractId',
  supplier_id: 'supplierId',
  program_id: 'programId',
  zone_id: 'zoneId',
  implement_id: 'implementId',
  animal_id: 'animalId',
  certificate_id: 'certificateId',
  to_premises_id: 'toPremisesId',
  counterparty_id: 'counterpartyId',
  standstill_days: 'standstillDays',
  indemnity_rate: 'indemnityRate',
  withdrawal_ticks: 'withdrawalTicks',
  map_ref: 'mapRef',
  rate_card_id: 'rateCardId',
  read_back: 'readBack',
  ration_id: 'rationId',
  head_count: 'headCount',
  head: 'headCount',
  quantity_kg: 'quantityKg',
  dose_ml_per_head: 'doseMlPerHead',
  item_id: 'itemId',
  filed_acres: 'filedAcres',
  source_id: 'sourceId',
  option_ids: 'optionIds',
  recommendation_id: 'recommendationId',
  equipment_id: 'equipmentId',
  asset_id: 'assetId',
  beneficial_id: 'beneficialId',
  paddock_id: 'paddockId',
  to_paddock_id: 'toPaddockId',
  sire_id: 'sireId',
  donor_id: 'donorId',
  donor_herd_id: 'donorHerdId',
  recipient_id: 'recipientId',
  recipient_herd_id: 'recipientHerdId',
  protocol_id: 'protocolId',
  nitrogen_tank_level_pct: 'nitrogenTankLevelPct',
  donorId: 'donorHerdId',
  recipientId: 'recipientHerdId',
  semen_sku: 'semenSku',
  deficiency_flags: 'deficiencyFlags',
  clear_deficiencies: 'clearDeficiencies',
  max_pairs: 'maxPairs',
  age_days: 'ageDays',
  days_bred: 'daysBred',
  buffer_m: 'bufferM',
  application_method: 'applicationMethod',
  hours_to_incorporation: 'hoursToIncorporation',
  operator_skill: 'operatorSkill',
  batch_id: 'batchId',
  snow_cover_cm: 'snowCoverCm',
  ground_frozen: 'groundFrozen',
  animal_unit_capacity: 'animalUnitCapacity',
  emergency_dnr_variance: 'emergencyDnrVariance',
  permanent_vegetated_buffer_ft: 'permanentVegetatedBufferFt',
  incorporated_within_24h_same_date: 'incorporatedWithin24hSameDate',
  boundary_id: 'boundaryId',
  booking_id: 'bookingId',
  subscription: 'subscriptionId',
  subscription_id: 'subscriptionId',
  well_id: 'wellId',
  certification_id: 'certificationId',
  noise_multiplier: 'noiseMultiplier',
  reversal_pct: 'reversalPct',
  logged_actions: 'loggedActions',
  facility_id: 'facilityId',
  windrow_id: 'windrowId',
  capacity_kg: 'capacityKg',
  feedstock_kg: 'feedstockKg',
  distance_km: 'distanceKm',
};

/** Mirrors snake_case id aliases to camelCase once per tool call.
 *
 * Returns the input unchanged when there is nothing to mirror, so the hot
 * path allocates nothing. Pure and total over unknown inputs.
 */
export function normalizeToolArgKeys(args: unknown): unknown {
  if (args === null || typeof args !== 'object' || Array.isArray(args)) {
    return args;
  }
  const record = args as Record<string, unknown>;
  let copy: Record<string, unknown> | null = null;
  for (const [snake, camel] of Object.entries(TOOL_ARG_ALIASES)) {
    // Mirror a non-empty string exactly as the legacy stringArgAny fallback
    // selected it, or a finite number for numeric aliases, or a list for
    // array-valued aliases such as `logged_actions`. Explicit camelCase
    // values always win; nothing is ever deleted.
    const snakeValue = record[snake];
    const snakeString = typeof snakeValue === 'string' && snakeValue.length > 0;
    const snakeNumber =
      typeof snakeValue === 'number' && Number.isFinite(snakeValue);
    const snakeArray = Array.isArray(snakeValue);
    if (!snakeString && !snakeNumber && !snakeArray) continue;
    const camelValue = record[camel];
    if (
      (typeof camelValue === 'string' && camelValue.length > 0) ||
      (typeof camelValue === 'number' && Number.isFinite(camelValue)) ||
      Array.isArray(camelValue)
    ) {
      continue;
    }
    copy ??= { ...record };
    copy[camel] = snakeValue;
  }
  const legacyLotId = record['lot_id'];
  if (
    typeof legacyLotId === 'string' &&
    legacyLotId.length > 0 &&
    (typeof record['inventoryLotId'] !== 'string' ||
      record['inventoryLotId'].length === 0)
  ) {
    copy ??= { ...record };
    copy['inventoryLotId'] = legacyLotId;
  }
  const legacyQuantity = record['quantity'];
  if (typeof legacyQuantity === 'number' && Number.isFinite(legacyQuantity)) {
    const quantityKey =
      record['action'] === 'water' ? 'quantityL' : 'quantityKg';
    const explicit =
      typeof record[quantityKey] === 'number' &&
      Number.isFinite(record[quantityKey]);
    if (!explicit) {
      copy ??= { ...record };
      copy[quantityKey] = legacyQuantity;
    }
  }
  return copy ?? args;
}

/** Reads a finite numeric argument, using the fallback for missing or invalid values. */
export function numberArg(
  args: Record<string, unknown>,
  key: string,
  fallback = 0,
): number {
  const value = args[key];
  return typeof value === 'number' && Number.isFinite(value) ? value : fallback;
}

/** Structured ordered tool definition exchanged between registry types callers. */
/** Agent-visible tool outcome derived from its result code. */
export type ToolStatus = 'ok' | 'queued' | 'partial' | 'rejected' | 'error';

/** Positive or informational handler codes that are not rejections. */
const INFORMATIONAL_TOOL_RESULT_CODES: ReadonlySet<string> = new Set([
  'BUNK_OK',
  'CALIBRATION_STATUS',
  // A capped ancillary call is a boundary outcome, not a failure: refusing a
  // zero-headroom call must not accumulate three-strike lockout counters.
  'ANCILLARY_DOMINANCE',
  // A late crop-loss report is recorded in state (notice, adjuster hold and
  // claim fields persist) even though the indemnity will be refused. The
  // status must disclose that the claim exists rather than signalling a
  // destructive rejection (F-RF-08).
  'CLAIM_LATE',
  // The dose committed (inventory debited, deaths, vet bill, withdrawal), but
  // the outcome is a poisoning, not a plain success.
  'COPPER_TOXICITY',
  'LIEN_RELEASED',
  'MOVEMENT_OK',
  // A handler-owned non-mutating calculator/preview outcome is informational
  // (e.g. a lotless elevator settlement quote), not a refusal.
  'PREVIEW_ONLY',
  'RESERVE_ALERT',
  'SUPPLIER_HOLD_RELEASED',
  'TREATMENT_OK',
  'WATER_OK',
]);

/** Maps a tool result code to the shared agent-visible status. */
export function toolStatusForCode(code: string): ToolStatus {
  if (toolSucceeded(code) || INFORMATIONAL_TOOL_RESULT_CODES.has(code)) {
    if (code === 'QUEUED') return 'queued';
    if (code === 'PARTIAL_FILL') return 'partial';
    return 'ok';
  }
  // Harness faults are errors; domain rejections and boundary/canonical
  // refusals are retryable outcomes the agent can act on.
  if (isHarnessFaultCode(code)) return 'error';
  if (code.startsWith('UNKNOWN_') && isKnownToolCode(code)) return 'rejected';
  return isBoundaryResultCode(code) ||
    isDomainRejectionCode(code) ||
    (CANONICAL_TOOL_ERROR_CODES as readonly string[]).includes(code) ||
    code === 'NOT_FOUND' ||
    code === 'VALIDATION_ERROR' ||
    (isKnownToolCode(code) && !isHarnessFaultCode(code))
    ? 'rejected'
    : 'error';
}

/** Structured ordered tool definition exchanged between registry types callers. */
export interface OrderedToolDefinition {
  readonly order: number;
  readonly tool: ToolDefinition;
}
