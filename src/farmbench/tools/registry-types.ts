/** Defines tool contracts and shared argument parsing and phase-availability helpers. */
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
}

/** Structured tool definition exchanged between registry types callers. */
export interface ToolDefinition {
  readonly name: string;
  readonly domain: string;
  readonly action: string;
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
 * Checks whether a tool's phase declaration includes the current phase.
 * Purpose: one gate for dispatcher calls and the registry's phase index, so a
 * tool declared with either the published code (`E`) or the full phase name
 * (`evening`) is available in the same windows. Owner: tools/registry-types.ts.
 * Sync: normalize both the requested phase (which may come from clock state)
 * and each declared segment through PHASE_CODES; a name/code mismatch here is
 * what surfaces as a spurious PHASE_NOT_ALLOWED on otherwise valid calls.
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
export function asRecord(args: unknown): Record<string, unknown> {
  return args !== null && typeof args === 'object'
    ? (args as Record<string, unknown>)
    : {};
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

/** Snake-case tool-arg aliases mirrored to their canonical camelCase keys.
 *
 * Canonical tool JSON is camelCase. Agents sending snake_case ids keep
 * working because the invoke boundary mirrors them — without overwriting an
 * explicitly supplied camelCase value, and without deleting the original key.
 * dry_run is deliberately absent: it is the public preview flag read by
 * dry-run.ts and exportToolSchemas, not an id alias. Owner:
 * tools/registry-types.ts. Sync: adding a domain means extending this table
 * and replacing the matching stringArgAny alias reads with stringArg.
 */
export const TOOL_ARG_ALIASES: Readonly<Record<string, string>> = {
  ...GENERATED_TOOL_ARG_ALIASES,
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
  beneficial_id: 'beneficialId',
  paddock_id: 'paddockId',
  to_paddock_id: 'toPaddockId',
  sire_id: 'sireId',
  donor_id: 'donorId',
  recipient_id: 'recipientId',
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
    // selected it, or a finite number for numeric aliases. Explicit camelCase
    // strings/numbers always win; nothing is ever deleted.
    const snakeValue = record[snake];
    const snakeString = typeof snakeValue === 'string' && snakeValue.length > 0;
    const snakeNumber =
      typeof snakeValue === 'number' && Number.isFinite(snakeValue);
    if (!snakeString && !snakeNumber) continue;
    const camelValue = record[camel];
    if (
      (typeof camelValue === 'string' && camelValue.length > 0) ||
      (typeof camelValue === 'number' && Number.isFinite(camelValue))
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
  // The dose committed (inventory debited, deaths, vet bill, withdrawal), but
  // the outcome is a poisoning, not a plain success.
  'COPPER_TOXICITY',
  'LIEN_RELEASED',
  'MOVEMENT_OK',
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
