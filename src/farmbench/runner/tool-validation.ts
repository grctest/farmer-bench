import { sharedAjv } from '../catalog/validate.ts';
import {
  installSchemaRolloutTools,
  schemaRolloutComplete,
  schemaRolloutReport,
  toolSchemaStatus,
} from '../tools/input-schema-fallbacks.ts';
import { TOOL_REGISTRY } from '../tools/registry.ts';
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
  | { readonly ok: true; readonly ignoredArgs: readonly string[] }
  | {
      readonly ok: false;
      readonly ignoredArgs: readonly string[];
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

// @lat: [[error-model#Error model#Validation boundaries]]
// @lat: [[runner-internals#Runner internals#Guards, limits, and validation]]
/**
 * Validates agent arguments at the boundary, before any handler runs.
 *
 * Tools without a declared `inputSchema` stay permissive during the staged
 * rollout; declared schemas are enforced with the shared Ajv instance (same
 * strict options as catalog validation), and failures return structured
 * issues instead of reaching a handler that might throw or silently default.
 */
export function validateToolArgs(
  tool: ToolDefinition,
  rawArgs: unknown,
): ToolArgValidation {
  const args = normalizeToolArgKeys(rawArgs);
  const ignoredArgs = callerAttestationIgnoredArgs(args);
  if (asRecord(args)['dry_run'] === true && tool.acceptsDryRun !== true) {
    return {
      ok: false,
      ignoredArgs,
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
    return { ok: true, ignoredArgs };
  }
  let validate = TOOL_ARG_VALIDATORS.get(schema);
  if (validate === undefined) {
    validate = sharedAjv.compile(schema);
    TOOL_ARG_VALIDATORS.set(schema, validate);
  }
  if (validate(args)) return { ok: true, ignoredArgs };
  return {
    ok: false,
    ignoredArgs,
    issues: (validate.errors ?? []).map((issue) => ({
      path: issue.instancePath === undefined ? '/' : issue.instancePath,
      message: issue.message ?? 'invalid',
    })),
  };
}

/** Tool arguments must be a JSON object (null/undefined mean "no arguments"). */
export function hasValidArgShape(args: unknown): boolean {
  if (args === undefined || args === null) return true;
  return typeof args === 'object' && !Array.isArray(args);
}
