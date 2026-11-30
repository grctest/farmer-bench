export interface ToolReference {
  readonly tool: string;
  readonly action?: string;
}

export interface ParsedToolReference extends ToolReference {
  readonly embeddedAction: boolean;
}

export type ToolNameSource =
  | ReadonlySet<string>
  | {
      readonly has: (name: string) => boolean;
    };

export type ToolReferenceValidation =
  | {
      readonly ok: true;
      readonly tool: string;
      readonly action?: string;
      readonly embeddedAction: boolean;
    }
  | {
      readonly ok: false;
      readonly tool: string;
      readonly reason: 'EMPTY_REFERENCE' | 'UNKNOWN_TOOL';
      readonly embeddedAction: boolean;
    };

const EMBEDDED_ACTION = /\s+action[:=]\s*(.*)$/i;

export function parseToolReference(reference: string): ParsedToolReference {
  const value = reference.trim();
  const match = EMBEDDED_ACTION.exec(value);
  if (match === null) {
    return { tool: value, embeddedAction: false };
  }
  const tool = value.slice(0, match.index).trim();
  const action = match[1]?.trim();
  return action === undefined || action.length === 0
    ? { tool, embeddedAction: true }
    : { tool, action, embeddedAction: true };
}

export function normalizeToolReference(
  reference: string | ToolReference,
): ParsedToolReference {
  if (typeof reference === 'string') return parseToolReference(reference);
  return {
    tool: reference.tool.trim(),
    ...(reference.action === undefined
      ? {}
      : { action: reference.action.trim() }),
    embeddedAction: false,
  };
}

export function validateToolReference(
  reference: string | ToolReference,
  toolSource: ToolNameSource,
): ToolReferenceValidation {
  const parsed = normalizeToolReference(reference);
  if (parsed.tool.length === 0) {
    return {
      ok: false,
      tool: '',
      reason: 'EMPTY_REFERENCE',
      embeddedAction: parsed.embeddedAction,
    };
  }
  if (!toolSource.has(parsed.tool)) {
    return {
      ok: false,
      tool: parsed.tool,
      reason: 'UNKNOWN_TOOL',
      embeddedAction: parsed.embeddedAction,
    };
  }
  return {
    ok: true,
    tool: parsed.tool,
    ...(parsed.action === undefined ? {} : { action: parsed.action }),
    embeddedAction: parsed.embeddedAction,
  };
}

export function registeredToolNames(
  tools: Iterable<{ readonly name: string }>,
): ReadonlySet<string> {
  return new Set(Array.from(tools, (tool) => tool.name));
}

let installedToolNames: ReadonlySet<string> | undefined;

/**
 * Installs the provider-visible tool-name set at registry construction time.
 * The engine owns validation but must not import the tool registry (that would
 * invert the dependency graph), so the registry pushes its names here once.
 */
export function installRegisteredToolNames(
  tools: Iterable<{ readonly name: string }>,
): void {
  installedToolNames = registeredToolNames(tools);
}

/** Names installed by the live registry, or undefined before it is built. */
export function installedRegisteredToolNames():
  | ReadonlySet<string>
  | undefined {
  return installedToolNames;
}

/**
 * Fails closed when the tool registry has not been installed yet. Purpose:
 * session boot must assert installation before any observation context
 * validates a published tool reference, so validation can never run against
 * an empty registry and silently pass every reference. Call this once at
 * session boot (after `installRegisteredToolNames`) and before building the
 * first observation; bare state builders and unit fixtures keep the legacy
 * pass-through in `validateRegisteredToolReference`.
 */
export function assertRegisteredToolsInstalled(
  source = 'session boot',
): ReadonlySet<string> {
  if (installedToolNames === undefined) {
    throw new Error(
      `tool registry not installed before ${source}; call installRegisteredToolNames at session boot`,
    );
  }
  return installedToolNames;
}

/**
 * Fail-closed variant of `validateRegisteredToolReference` for session and
 * observation paths. Purpose: an uninstalled registry is an ordering bug, not
 * an empty vocabulary, so unknown-before-install resolves to UNKNOWN_TOOL
 * instead of passing through.
 */
export function validateRegisteredToolReferenceStrict(
  reference: string | ToolReference,
): ToolReferenceValidation {
  return validateToolReference(
    reference,
    assertRegisteredToolsInstalled('strict tool validation'),
  );
}

// @lat: [[environmental-sales-remediation#Tool contracts and perception]]
/**
 * Validates a published tool reference against the live registry. Until the
 * registry is installed (bare state builders and unit fixtures) references are
 * passed through unchanged so observation output stays comparable. Session and
 * observation paths that must fail closed should use
 * `validateRegisteredToolReferenceStrict` (or assert installation once via
 * `assertRegisteredToolsInstalled` at session boot) instead of this legacy
 * pass-through.
 */
export function validateRegisteredToolReference(
  reference: string | ToolReference,
): ToolReferenceValidation {
  if (installedToolNames === undefined) {
    const parsed = normalizeToolReference(reference);
    return {
      ok: true,
      tool: parsed.tool,
      ...(parsed.action === undefined ? {} : { action: parsed.action }),
      embeddedAction: parsed.embeddedAction,
    };
  }
  return validateToolReference(reference, installedToolNames);
}

/** True when a published reference resolves to a registered, non-empty tool. */
export function isRegisteredToolReference(
  reference: string | ToolReference,
): boolean {
  return validateRegisteredToolReference(reference).ok;
}
