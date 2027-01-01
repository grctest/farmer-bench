/** Supports non-mutating dry-run previews for public agent tools. */
import { canonicalHash } from '../core/canonical.ts';
import type { FarmState } from '../engine/state/types.ts';
import {
  asRecord,
  type OrderedToolDefinition,
  type ToolDefinition,
  type ToolInvocationContext,
  type ToolInvocationResult,
} from './registry-types.ts';

/** The result of invoking a tool against an isolated preview state. */
export interface DryRunPreview {
  readonly dryRun: true;
  readonly tool: string;
  readonly code: string;
  readonly data: unknown;
  readonly stateChanged: boolean;
  /** Digest of the isolated preview state; never the state itself. */
  readonly previewDigest: string;
  /** Top-level state sections whose preview differed. */
  readonly previewChanges: readonly string[];
}

// @lat: [[tool-domains#Tool domains#Dry run]]
/** Executes a tool against cloned state and leaves the supplied state untouched. */
export function invokeDryRun(
  tool: ToolDefinition,
  state: FarmState,
  args: unknown,
  context?: ToolInvocationContext,
): ToolInvocationResult {
  // structuredClone preserves the input type; no assertion needed.
  const previewState = structuredClone(state);
  const previewArgs = structuredClone(args);
  // The wrapper owns preview semantics: the handler must not see `dry_run` or
  // it may short-circuit with a handler-owned preview that returns the
  // unchanged clone and reports `stateChanged: false`.
  const { dry_run: _dryRun, ...handlerArgs } = asRecord(previewArgs);
  void _dryRun;
  const result = tool.invoke(previewState, handlerArgs, context);
  const previewDigest = canonicalHash(result.state);
  const previewChanges =
    previewDigest === canonicalHash(state)
      ? []
      : (Object.keys(state) as (keyof FarmState)[])
          .filter(
            (key) =>
              canonicalHash(state[key]) !== canonicalHash(result.state[key]),
          )
          .sort();
  const preview: DryRunPreview = {
    dryRun: true,
    tool: tool.name,
    code: result.code,
    data: result.data,
    stateChanged: previewChanges.length > 0,
    previewDigest,
    previewChanges,
  };
  return { state, code: result.code, data: preview };
}

/** Adds the public `dry_run: true` argument without changing existing behavior. */
export function withDryRun(tool: ToolDefinition): ToolDefinition {
  return {
    ...tool,
    invoke: (state, args, context) =>
      asRecord(args)['dry_run'] === true
        ? invokeDryRun(tool, state, args, context)
        : tool.invoke(state, args, context),
  };
}

/** Wraps every entry in a registry with dry-run preview support. */
export function withDryRunEntries(
  entries: readonly OrderedToolDefinition[],
): readonly OrderedToolDefinition[] {
  return entries.map((entry) => ({
    ...entry,
    tool: withDryRun(entry.tool),
  }));
}
