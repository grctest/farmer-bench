// @lat: [[finance#Finance and capital#Final finance parity pass#Idempotent settlement and observation parity#Observation parity and insurance calendar]]
export interface ToolReference {
  readonly tool: string;
  readonly action?: string;
  readonly args?: Readonly<Record<string, string>>;
}

export interface ParsedToolReference extends ToolReference {
  readonly embeddedAction: boolean;
}

export interface ToolVocabulary {
  readonly has: (name: string) => boolean;
  /** Allowed action names for one tool, or undefined when unconstrained. */
  readonly actionsFor?: (name: string) => ReadonlySet<string> | undefined;
}

export type ToolNameSource = ReadonlySet<string> | ToolVocabulary;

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
      readonly reason: 'EMPTY_REFERENCE' | 'UNKNOWN_TOOL' | 'UNKNOWN_ACTION';
      readonly embeddedAction: boolean;
      readonly action?: string;
    };

function actionVocabulary(
  toolSource: ToolNameSource,
): ((name: string) => ReadonlySet<string> | undefined) | undefined {
  return 'actionsFor' in toolSource ? toolSource.actionsFor : undefined;
}

const EMBEDDED_ARGUMENT = /\s+([A-Za-z_][A-Za-z0-9_]*)[:=](\S+)/g;

export function parseToolReference(reference: string): ParsedToolReference {
  const value = reference.trim();
  const tokens = [...value.matchAll(EMBEDDED_ARGUMENT)];
  if (tokens.length === 0) {
    return { tool: value, embeddedAction: false };
  }
  const first = tokens[0];
  const tool = value.slice(0, first?.index ?? value.length).trim();
  let action: string | undefined;
  const args: Record<string, string> = {};
  for (const token of tokens) {
    const key = token[1];
    const tokenValue = token[2];
    if (key === undefined || tokenValue === undefined) continue;
    if (key.toLowerCase() === 'action') {
      action = tokenValue;
    } else {
      args[key] = tokenValue;
    }
  }
  return {
    tool,
    ...(action === undefined ? {} : { action }),
    ...(Object.keys(args).length === 0 ? {} : { args }),
    embeddedAction: action !== undefined,
  };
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
    ...(reference.args === undefined ? {} : { args: reference.args }),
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
  const allowedActions = actionVocabulary(toolSource)?.(parsed.tool);
  if (
    parsed.action !== undefined &&
    allowedActions !== undefined &&
    !allowedActions.has(parsed.action)
  ) {
    return {
      ok: false,
      tool: parsed.tool,
      action: parsed.action,
      reason: 'UNKNOWN_ACTION',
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

interface InstalledToolRegistry {
  readonly names: ReadonlySet<string>;
  readonly actions: ReadonlyMap<string, ReadonlySet<string>>;
}

const INSTALLED_REGISTRY_KEY = '__farmbenchInstalledToolRegistry';

/** Reads the installed registry from the global scope so a module reload keeps it. */
function readInstalledRegistry(): InstalledToolRegistry | undefined {
  return (
    globalThis as {
      [INSTALLED_REGISTRY_KEY]?: InstalledToolRegistry;
    }
  )[INSTALLED_REGISTRY_KEY];
}

let installedRegistry: InstalledToolRegistry | undefined =
  readInstalledRegistry();

/**
 * Installs the provider-visible tool-name set at registry construction time.
 * The engine owns validation but must not import the tool registry (that would
 * invert the dependency graph), so the registry pushes its names here once.
 * The installed vocabulary is mirrored on the global scope so a reloaded
 * module instance keeps the installed names instead of reverting to the
 * lenient pre-install pass-through.
 */
export function installRegisteredToolNames(
  tools: Iterable<{
    readonly name: string;
    readonly actions?: readonly string[];
  }>,
): void {
  const names = new Set<string>();
  const actions = new Map<string, ReadonlySet<string>>();
  for (const tool of tools) {
    names.add(tool.name);
    if (tool.actions !== undefined) {
      actions.set(tool.name, new Set(tool.actions));
    }
  }
  const installed: InstalledToolRegistry = { names, actions };
  installedRegistry = installed;
  (
    globalThis as {
      [INSTALLED_REGISTRY_KEY]?: InstalledToolRegistry;
    }
  )[INSTALLED_REGISTRY_KEY] = installed;
}

/** Names installed by the live registry, or undefined before it is built. */
export function installedRegisteredToolNames():
  | ReadonlySet<string>
  | undefined {
  return installedRegistry?.names;
}

/**
 * Fails closed when the tool registry has not been installed yet, so
 * validation can never run against an empty registry and silently pass every
 * reference. Call once at session boot, after `installRegisteredToolNames`
 * and before building the first observation.
 */
export function assertRegisteredToolsInstalled(
  source = 'session boot',
): ReadonlySet<string> {
  if (installedRegistry === undefined) {
    throw new Error(
      `tool registry not installed before ${source}; call installRegisteredToolNames at session boot`,
    );
  }
  return installedRegistry.names;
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
  assertRegisteredToolsInstalled('strict tool validation');
  return validateRegisteredToolReference(reference);
}

/**
 * Validates a published tool reference against the live registry. Before the
 * registry is installed only an empty reference is rejected; non-empty
 * references pass through so bare state builders and unit fixtures keep
 * comparable observations. Paths that must fail closed should use
 * `validateRegisteredToolReferenceStrict` instead.
 */
export function validateRegisteredToolReference(
  reference: string | ToolReference,
): ToolReferenceValidation {
  if (installedRegistry === undefined) {
    const parsed = normalizeToolReference(reference);
    if (parsed.tool.length === 0) {
      return {
        ok: false,
        tool: '',
        reason: 'EMPTY_REFERENCE',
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
  const vocabulary: ToolVocabulary = {
    has: (name) => installedRegistry?.names.has(name) === true,
    actionsFor: (name) => installedRegistry?.actions.get(name),
  };
  return validateToolReference(reference, vocabulary);
}

/** True when a published reference resolves to a registered, non-empty tool. */
export function isRegisteredToolReference(
  reference: string | ToolReference,
): boolean {
  return validateRegisteredToolReference(reference).ok;
}
