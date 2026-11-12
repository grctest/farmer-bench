/** Defines tool contracts and shared argument parsing and phase-availability helpers. */
import type { LoadedCatalogBundle } from '../catalog/loader.ts';
import type { CapacityResources } from '../engine/scheduler/capacity.ts';
import type { FarmState } from '../engine/state/types.ts';

/** Structured tool invocation result exchanged between registry types callers. */
export interface ToolInvocationResult {
  readonly state: FarmState;
  readonly code: string;
  readonly data: unknown;
}

/** Structured tool invocation context exchanged between registry types callers. */
export interface ToolInvocationContext {
  readonly catalog?: LoadedCatalogBundle;
  readonly capacityResources?: CapacityResources;
  readonly seed?: string;
  readonly includeYesterday?: boolean;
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
  readonly invoke: (
    state: FarmState,
    args: unknown,
    context?: ToolInvocationContext,
  ) => ToolInvocationResult;
}

/** Shared phase codes constant used across registry types calculations. */
export const PHASE_CODES: Readonly<Record<string, string>> = {
  morning: 'M',
  afternoon: 'A',
  evening: 'E',
  night: 'N',
  reflection: 'R',
};

/** Checks whether a tool's phase declaration includes the current phase. */
export function isToolAvailableInPhase(
  tool: ToolDefinition,
  phase: string,
): boolean {
  return (
    tool.phase === '*' ||
    tool.phase.split('/').includes(PHASE_CODES[phase] ?? phase)
  );
}

/** Coerces object-like tool arguments to a record, defaulting other values to empty. */
export function asRecord(args: unknown): Record<string, unknown> {
  return args !== null && typeof args === 'object'
    ? (args as Record<string, unknown>)
    : {};
}

/** Reads a string argument, returning an empty string when it is absent or invalid. */
export function stringArg(args: Record<string, unknown>, key: string): string {
  const value = args[key];
  return typeof value === 'string' ? value : '';
}

/** Returns the first non-empty string argument among the requested keys. */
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
export interface OrderedToolDefinition {
  readonly order: number;
  readonly tool: ToolDefinition;
}
