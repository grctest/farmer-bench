/** Defines stable protocol error codes, messages, and typed error classes.
 *
 * Throw-kind convention: TypeError for wrong shape/type, RangeError for
 * out-of-domain values, FarmBenchError for domain rejections (catch on the
 * stable `code`, never the message), FarmBenchValidationError at trust
 * boundaries, and bare Error for internal invariants.
 */
// @lat: [[error-model#Error model#Error taxonomy]]
// The closed vocabulary callers branch on via FarmBenchError.code; never parse
// message text. ERROR_MESSAGES carries one string per code.
export const ERROR_CODES = [
  'VALIDATION_ERROR',
  'UNKNOWN_ID',
  'TOOL_NOT_AVAILABLE',
  'INSUFFICIENT_FUNDS',
  'INSUFFICIENT_INVENTORY',
  'WRONG_PHASE',
  'WRONG_SEASON',
  'NO_OPERATOR',
  'NOT_CERTIFIED',
  'MACHINE_BUSY',
  'OPERATOR_BUSY',
  'IMPLEMENT_INCOMPATIBLE',
  'NO_FUEL',
  'FIELD_NOT_READY',
  'FIELD_NOT_TRAFFICABLE',
  'WORK_ORDER_PAUSED',
  'TANK_FULL',
  'PHI_ACTIVE',
  'WEATHER_WINDOW_CLOSED',
  'CAPACITY_EXCEEDED',
  'QUEUED',
  'STORAGE_FULL',
  'DEADLINE_PASSED',
  'CONTRACT_VIOLATION',
  'LIMIT_REACHED',
  'EVENT_LOCKED',
  'LABEL_VIOLATION',
  'REGULATORY_BLOCK',
  'LICENSE_REQUIRED',
  'ROAD_RESTRICTED',
  'SAFETY_BLOCK',
  'CONTRACTOR_UNAVAILABLE',
  'PROGRAM_CONFLICT',
  'SALE_REQUIRES_LIEN_RELEASE',
  'MEMORY_SCHEMA_VIOLATION',
  'MEMORY_SECTION_FULL',
  'CONFIRM_REQUIRED',
  'UNKNOWN_ACTION',
  'BATCH_TOO_LARGE',
] as const;

/** Union of stable protocol codes; sync with ERROR_CODES and ERROR_MESSAGES. */
export type ErrorCode = (typeof ERROR_CODES)[number];

/**
 * Named constant for the lien-release refusal code. Purpose: callers and
 * documentation that anchor `errors.ts#SALE_REQUIRES_LIEN_RELEASE` resolve the
 * same literal the error-code union carries. Owner: core/errors. Sync: equals
 * the `SALE_REQUIRES_LIEN_RELEASE` member of `ERROR_CODES`.
 */
export const SALE_REQUIRES_LIEN_RELEASE = 'SALE_REQUIRES_LIEN_RELEASE' as const;

/** Shared error messages constant used across errors calculations. */
export const ERROR_MESSAGES: Record<ErrorCode, string> = {
  VALIDATION_ERROR: 'The request failed validation.',
  UNKNOWN_ID: 'The requested ID does not exist.',
  TOOL_NOT_AVAILABLE: 'The tool is not available in the current farm state.',
  INSUFFICIENT_FUNDS: 'The farm does not have enough available funds.',
  INSUFFICIENT_INVENTORY: 'The farm does not have enough inventory.',
  WRONG_PHASE: 'The action is not available during this phase.',
  WRONG_SEASON: 'The action is not available during this season.',
  NO_OPERATOR: 'No eligible operator is available.',
  NOT_CERTIFIED: 'The assigned operator lacks the required certification.',
  MACHINE_BUSY: 'The required machine is already assigned.',
  OPERATOR_BUSY: 'The required operator is already assigned.',
  IMPLEMENT_INCOMPATIBLE: 'The implement is incompatible with the machine.',
  NO_FUEL: 'There is not enough fuel to complete the action.',
  FIELD_NOT_READY: 'The field is not ready for this operation.',
  FIELD_NOT_TRAFFICABLE: 'The field is not trafficable for this operation.',
  WORK_ORDER_PAUSED: 'The work order is paused.',
  TANK_FULL: 'The tank has no remaining capacity.',
  PHI_ACTIVE: 'The pre-harvest interval has not elapsed.',
  WEATHER_WINDOW_CLOSED: 'The required weather window is closed.',
  CAPACITY_EXCEEDED: 'The requested operation exceeds available capacity.',
  QUEUED: 'The action was accepted and queued for later execution.',
  STORAGE_FULL: 'There is not enough available storage.',
  DEADLINE_PASSED: 'The action deadline has passed.',
  CONTRACT_VIOLATION: 'The action would violate an active contract.',
  LIMIT_REACHED: 'A configured action limit has been reached.',
  EVENT_LOCKED: 'The action is blocked by an active event.',
  LABEL_VIOLATION: 'The action would violate a product label.',
  REGULATORY_BLOCK: 'The action is blocked by a regulation.',
  LICENSE_REQUIRED: 'A required license is missing.',
  ROAD_RESTRICTED: 'Road restrictions prohibit this movement.',
  SAFETY_BLOCK: 'The action is blocked by a safety requirement.',
  CONTRACTOR_UNAVAILABLE: 'No eligible contractor is available.',
  PROGRAM_CONFLICT: 'The action conflicts with an active program.',
  SALE_REQUIRES_LIEN_RELEASE: 'The sale requires a lien release.',
  MEMORY_SCHEMA_VIOLATION: 'The memory entry does not match its schema.',
  MEMORY_SECTION_FULL: 'The memory section has reached its capacity.',
  CONFIRM_REQUIRED: 'The action requires explicit confirmation.',
  UNKNOWN_ACTION: 'The requested action is not recognized.',
  BATCH_TOO_LARGE: 'The batch exceeds the maximum permitted size.',
};

/** Structured farm bench error options exchanged between errors callers. */
export interface FarmBenchErrorOptions {
  readonly hint?: string;
  readonly cause?: unknown;
}

// @lat: [[core-primitives#Core primitives#Numerics, errors, and fallbacks]]
/** Carries a stable protocol error code, operator-readable message, and optional hint. */
export class FarmBenchError extends Error {
  readonly code: ErrorCode;
  readonly hint?: string;

  /** Initializes a typed error without coupling callers to message parsing. */
  constructor(
    code: ErrorCode,
    message = ERROR_MESSAGES[code],
    options: FarmBenchErrorOptions = {},
  ) {
    super(
      message,
      options.cause === undefined ? undefined : { cause: options.cause },
    );
    this.name = 'FarmBenchError';
    this.code = code;
    if (options.hint !== undefined) {
      this.hint = options.hint;
    }
  }
}

/** Represents a request or persisted-data validation failure in the public error taxonomy. */
export class FarmBenchValidationError extends FarmBenchError {
  /** Fixes the protocol code to VALIDATION_ERROR for schema and input failures. */
  constructor(
    message = ERROR_MESSAGES.VALIDATION_ERROR,
    options: FarmBenchErrorOptions = {},
  ) {
    super('VALIDATION_ERROR', message, options);
    this.name = 'FarmBenchValidationError';
  }
}

/** Agent-controlled input rejected at the tool boundary (never a harness fault). */
export class ToolInputError extends FarmBenchValidationError {
  constructor(
    message = ERROR_MESSAGES.VALIDATION_ERROR,
    options: FarmBenchErrorOptions = {},
  ) {
    super(message, options);
    this.name = 'ToolInputError';
  }
}

/** Bounded, typed harness fault evidence retained for attempt classification. */
export interface HarnessFault {
  readonly at: string;
  readonly message: string;
  readonly stack?: string;
}

/** Maximum harness faults retained per session (oldest dropped first). */
export const MAX_HARNESS_FAULTS = 32;

/** Maximum characters retained from a harness fault's message (bounded evidence). */
export const MAX_HARNESS_FAULT_MESSAGE_CHARS = 2_048;

/** Extracts an operator-readable message from an unknown thrown value.
 * Purpose: the single audited `unknown`-to-`string` conversion used by harness
 * fault records, tool-error classification, and tool handler rejections.
 * Owner: the error model. Sync: keep identical to the extraction in
 * `classifyToolError`; never cast a caught value to `Error` at a call site.
 */
export function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

/** Converts an unknown thrown value into one bounded harness fault record. */
export function harnessFaultFrom(error: unknown, at: string): HarnessFault {
  const message = errorMessage(error).slice(0, MAX_HARNESS_FAULT_MESSAGE_CHARS);
  const stack =
    error instanceof Error && error.stack !== undefined
      ? error.stack.slice(0, 1_024)
      : undefined;
  return {
    at,
    message,
    ...(stack === undefined ? {} : { stack }),
  };
}

/** Appends a fault while keeping the retained list bounded. */
export function appendHarnessFault(
  faults: HarnessFault[],
  fault: HarnessFault,
): void {
  if (faults.length >= MAX_HARNESS_FAULTS) faults.shift();
  faults.push(fault);
}

/** A posting was rejected because its crop year's books are already closed.
 *
 * Domain rejection, not a harness fault: a ledger can only be mutated inside
 * an open crop year. The dispatcher maps this class onto the `PERIOD_CLOSED`
 * tool result code so the agent sees a retryable refusal with an enabling
 * read tool instead of a programming error.
 */
export class PeriodClosedError extends FarmBenchError {
  readonly yearIndex: number;
  readonly closedAtTick?: number;
  readonly enablingTool = 'get_balance_sheet' as const;

  constructor(message: string, yearIndex: number, closedAtTick?: number) {
    super('PRECONDITION_FAILED', message);
    this.name = 'PeriodClosedError';
    this.yearIndex = yearIndex;
    if (closedAtTick !== undefined) {
      this.closedAtTick = closedAtTick;
    }
  }
}

/** Internal/programming fault that must fail the attempt instead of scoring it. */
export class HarnessError extends Error {
  readonly code = 'HARNESS_ERROR' as const;

  constructor(message: string, options: { readonly cause?: unknown } = {}) {
    super(
      message,
      options.cause === undefined ? undefined : { cause: options.cause },
    );
    this.name = 'HarnessError';
  }
}

/**
 * Raised when a catalog-governed constant cannot resolve from its catalog row.
 * Fail-closed domain rejection: no engine literal may stand in for the catalog
 * authority, so the dispatcher maps this onto the `CATALOG_UNAVAILABLE` tool
 * result code instead of publishing an invented value.
 */
export class CatalogUnavailableError extends Error {
  readonly code = 'CATALOG_UNAVAILABLE' as const;
  readonly constantId: string;

  constructor(constantId: string, message?: string) {
    super(
      message ??
        `Catalog constant ${constantId} is unavailable; no fallback value is published.`,
    );
    this.name = 'CatalogUnavailableError';
    this.constantId = constantId;
  }
}
