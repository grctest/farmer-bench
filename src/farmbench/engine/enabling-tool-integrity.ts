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
