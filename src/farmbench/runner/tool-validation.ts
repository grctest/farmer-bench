import { sharedAjv } from '../catalog/validate.ts';
import type { ToolDefinition } from '../tools/registry-types.ts';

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
type ToolArgValidation =
  | { readonly ok: true }
  | {
      readonly ok: false;
      readonly issues: readonly {
        readonly path: string;
        readonly message: string;
      }[];
    };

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
  args: unknown,
): ToolArgValidation {
  const schema = tool.validationInputSchema ?? tool.inputSchema;
  // Generated schemas advertise closedness to clients; the handler surface is
  // still being migrated, so dispatch-time validation stays on hand-written
  // schemas until helper-owned keys are fully represented per tool.
  if (schema === undefined || tool.inputSchemaGenerated === true) {
    return { ok: true };
  }
  let validate = TOOL_ARG_VALIDATORS.get(schema);
  if (validate === undefined) {
    validate = sharedAjv.compile(schema) as unknown as CompiledToolValidator;
    TOOL_ARG_VALIDATORS.set(schema, validate);
  }
  if (validate(args)) return { ok: true };
  return {
    ok: false,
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
