import { sharedAjv } from '../catalog/validate.ts';
import {
  auditedEchoedToolArgKeys,
  auditedUnsupportedToolArgKeys,
  declaredToolArgKeys,
  handlerArgSurfaceFor,
  installSchemaRolloutTools,
  READ_ONLY_IGNORED_ARG_KEYS,
  REJECTED_PRICE_ARG_KEYS,
  schemaRolloutComplete,
  schemaRolloutReport,
  toolSchemaStatus,
} from '../tools/input-schema-fallbacks.ts';
import { TOOL_REGISTRY, toolAcceptsDryRun } from '../tools/registry.ts';
import {
  asRecord,
  normalizeToolArgKeys,
  type ToolDefinition,
} from '../tools/registry-types.ts';

installSchemaRolloutTools(TOOL_REGISTRY);

function toolSchemaRolloutSummary(): string {
  const report = schemaRolloutReport();
  const complete = schemaRolloutComplete();
  const sample = report.permissive[0] ?? report.generated[0] ?? '-';
  const sampleStatus = toolSchemaStatus(sample);
  return [
    `total=${report.total}`,
    `hand-written=${report.byStatus['hand-written']}`,
    `generated=${report.byStatus['generated']}`,
    `permissive=${report.byStatus['permissive']}`,
    `unknown=${report.byStatus['unknown']}`,
    `sample=${sample}:${sampleStatus}`,
    `complete=${complete}`,
  ].join(' ');
}

/** Minimal structural view of a compiled Ajv validator (shared instance). */
interface CompiledToolValidator {
  (value: unknown): boolean;
  errors?:
    | readonly {
        readonly instancePath?: string;
        readonly message?: string;
      }[]
    | null;
}

/** Compiled tool-arg validators keyed by schema object identity. */
const TOOL_ARG_VALIDATORS = new Map<object, CompiledToolValidator>();

/** Structured tool-arg validation outcome. */
export type ToolArgValidation =
  | {
      readonly ok: true;
      readonly ignoredArgs: readonly string[];
      readonly unsupportedArgs: readonly string[];
    }
  | {
      readonly ok: false;
      readonly ignoredArgs: readonly string[];
      readonly unsupportedArgs: readonly string[];
      readonly issues: readonly {
        readonly path: string;
        readonly message: string;
      }[];
    };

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

/**
 * Source-derived argument keys that may be supplied even though no handler reads
 * them, accepted only because the discarded value is echoed back to the caller. A
 * key here is never authoritative.
 */
export const ECHOED_SOURCE_ARG_KEYS: ReadonlySet<string> = new Set([
  ...CALLER_ATTESTATION_ARG_KEYS,
  ...REJECTED_PRICE_ARG_KEYS,
  ...READ_ONLY_IGNORED_ARG_KEYS,
]);

/**
 * One policy violation: a declared argument that the handler neither honours
 * nor reports.
 */
interface UnsupportedToolArgIssue {
  readonly path: string;
  readonly message: string;
}

/**
 * Classifies every supplied argument against the root-caller-trust policy: a
 * declared key is honoured by the handler, echoed in result data, or rejected
 * with a structured `unsupportedArgs` issue. Audited `unsupported` keys are never
 * accepted; `FARMBENCH_STRICT_SCHEMAS=1` narrows the migration vocabulary to the
 * recorded handler surface. See [[tool-domains#Tool domains#Schema fallbacks]].
 */
export function unsupportedToolArgs(
  tool: ToolDefinition,
  rawArgs: unknown,
): readonly string[] {
  const args = normalizeToolArgKeys(rawArgs);
  const record = asRecord(args);
  const schema = tool.inputSchema;
  if (schema === undefined) return [];
  const declared = declaredToolArgKeys(schema);
  if (declared === undefined) return [];
  const strict = process.env['FARMBENCH_STRICT_SCHEMAS'] === '1';
  const surface = handlerArgSurfaceFor(tool.name, { strict });
  const unsupportedAudited = auditedUnsupportedToolArgKeys(tool.name);
  const echoedAudited = auditedEchoedToolArgKeys(tool.name);
  const unsupported: string[] = [];
  for (const key of Object.keys(record)) {
    if (key === 'dry_run' || record[key] === undefined) continue;
    if (!declared.has(key)) continue;
    if (unsupportedAudited.has(key)) {
      unsupported.push(key);
      continue;
    }
    if (ECHOED_SOURCE_ARG_KEYS.has(key) || echoedAudited.has(key)) continue;
    if (!surface.has(key)) unsupported.push(key);
  }
  return unsupported;
}

/** Structured `unsupportedArgs` issues for a rejected call. */
function unsupportedToolArgIssues(
  tool: ToolDefinition,
  keys: readonly string[],
): readonly UnsupportedToolArgIssue[] {
  return keys.map((key) => ({
    path: `/${key}`,
    message:
      `argument "${key}" is not honoured by tool "${tool.name}" and is not echoed in the result; ` +
      'remove it or use a supported argument',
  }));
}

/** One tool's declared-argument classification under the policy. */
export interface IgnoredArgPolicyRow {
  readonly tool: string;
  /** `unrecorded` tools have no handler surface and stay permissive. */
  readonly surface: 'recorded' | 'unrecorded';
  readonly honouredArgs: readonly string[];
  readonly echoedArgs: readonly string[];
  readonly unsupportedArgs: readonly string[];
  /** Declared keys with no classification: the silent-ignore backlog. */
  readonly unclassifiedArgs: readonly string[];
}

/**
 * Lists every tool whose schema carries an argument that is not plainly honoured,
 * with each key's policy classification, from the same table the boundary enforces.
 */
export function ignoredArgPolicyReport(
  tools: readonly ToolDefinition[] = TOOL_REGISTRY,
): readonly IgnoredArgPolicyRow[] {
  const rows: IgnoredArgPolicyRow[] = [];
  for (const tool of tools) {
    const schema = tool.inputSchema;
    if (schema === undefined) continue;
    const declared = declaredToolArgKeys(schema);
    if (declared === undefined) continue;
    const surface = handlerArgSurfaceFor(tool.name);
    const strictSurface = handlerArgSurfaceFor(tool.name, { strict: true });
    const unsupportedAudited = auditedUnsupportedToolArgKeys(tool.name);
    const echoedAudited = auditedEchoedToolArgKeys(tool.name);
    const honoured: string[] = [];
    const echoed: string[] = [];
    const unsupported: string[] = [];
    const unclassified: string[] = [];
    for (const key of declared) {
      if (key === 'dry_run') continue;
      if (unsupportedAudited.has(key)) unsupported.push(key);
      else if (ECHOED_SOURCE_ARG_KEYS.has(key) || echoedAudited.has(key))
        echoed.push(key);
      else if (surface?.has(key) === true) honoured.push(key);
      else unclassified.push(key);
    }
    if (
      honoured.length +
        echoed.length +
        unsupported.length +
        unclassified.length ===
      0
    ) {
      continue;
    }
    rows.push({
      tool: tool.name,
      surface: strictSurface.size === 0 ? 'unrecorded' : 'recorded',
      honouredArgs: honoured.sort(),
      echoedArgs: echoed.sort(),
      unsupportedArgs: unsupported.sort(),
      unclassifiedArgs: unclassified.sort(),
    });
  }
  return rows;
}

/** Rows with declared keys that no policy branch classifies. */
export function ignoredArgPolicyViolations(
  rows: readonly IgnoredArgPolicyRow[] = ignoredArgPolicyReport(),
): readonly IgnoredArgPolicyRow[] {
  return rows.filter((row) => row.unclassifiedArgs.length > 0);
}

// @lat: [[error-model#Error model#Validation boundaries]]
// @lat: [[runner-internals#Runner internals#Guards, limits, and validation]]
/**
 * Validates agent arguments at the boundary before any handler runs: declared
 * schemas are enforced with the shared Ajv instance and failures return structured
 * issues. A schema-valid call then passes the ignored-argument policy, so a declared
 * argument is honoured, echoed, or rejected with `unsupportedArgs`.
 */
export function validateToolArgs(
  tool: ToolDefinition,
  rawArgs: unknown,
): ToolArgValidation {
  const args = normalizeToolArgKeys(rawArgs);
  const ignoredArgs = callerAttestationIgnoredArgs(args);
  const record = asRecord(args);
  const acceptsDryRun =
    tool.acceptsDryRun === true || toolAcceptsDryRun(tool.name);
  if (record['dry_run'] === true && !acceptsDryRun) {
    return {
      ok: false,
      ignoredArgs,
      unsupportedArgs: [],
      issues: [
        {
          path: '/dry_run',
          message: 'dry_run is not supported for this tool',
        },
      ],
    };
  }
  if (
    process.env['FARMBENCH_STRICT_SCHEMAS'] === '1' &&
    toolSchemaStatus(tool.name) === 'permissive'
  ) {
    return {
      ok: false,
      ignoredArgs,
      unsupportedArgs: [],
      issues: [
        {
          path: '/',
          message: `tool "${tool.name}" has no input validation schema; rejected under FARMBENCH_STRICT_SCHEMAS=1 (${toolSchemaRolloutSummary()})`,
        },
      ],
    };
  }
  const schema = tool.validationInputSchema ?? tool.inputSchema;
  if (schema === undefined) {
    return { ok: true, ignoredArgs, unsupportedArgs: [] };
  }
  let validate = TOOL_ARG_VALIDATORS.get(schema);
  if (validate === undefined) {
    validate = sharedAjv.compile(schema);
    TOOL_ARG_VALIDATORS.set(schema, validate);
  }
  const dryRun = record['dry_run'];
  const schemaArgs =
    acceptsDryRun && (dryRun === true || dryRun === false)
      ? Object.fromEntries(
          Object.entries(record).filter(([key]) => key !== 'dry_run'),
        )
      : args;
  if (!validate(schemaArgs)) {
    return {
      ok: false,
      ignoredArgs,
      unsupportedArgs: [],
      issues: (validate.errors ?? []).map((issue) => ({
        path: issue.instancePath === undefined ? '/' : issue.instancePath,
        message: issue.message ?? 'invalid',
      })),
    };
  }
  const unsupportedArgs = unsupportedToolArgs(tool, args);
  if (unsupportedArgs.length === 0) {
    return { ok: true, ignoredArgs, unsupportedArgs: [] };
  }
  return {
    ok: false,
    ignoredArgs,
    unsupportedArgs,
    issues: unsupportedToolArgIssues(tool, unsupportedArgs),
  };
}

/** Tool arguments must be a JSON object (null/undefined mean "no arguments"). */
export function hasValidArgShape(args: unknown): boolean {
  if (args === undefined || args === null) return true;
  return typeof args === 'object' && !Array.isArray(args);
}
