import type { LoadedCatalogBundle } from '../catalog/loader.ts';
import type { CapacityResources } from '../engine/scheduler/capacity.ts';
import type { FarmState } from '../engine/state/types.ts';

export interface ToolInvocationResult {
  readonly state: FarmState;
  readonly code: string;
  readonly data: unknown;
}

export interface ToolInvocationContext {
  readonly catalog?: LoadedCatalogBundle;
  readonly capacityResources?: CapacityResources;
  readonly seed?: string;
}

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

export const PHASE_CODES: Readonly<Record<string, string>> = {
  morning: 'M',
  afternoon: 'A',
  evening: 'E',
  night: 'N',
};

export function isToolAvailableInPhase(
  tool: ToolDefinition,
  phase: string,
): boolean {
  return (
    tool.phase === '*' ||
    tool.phase.split('/').includes(PHASE_CODES[phase] ?? phase)
  );
}

export function asRecord(args: unknown): Record<string, unknown> {
  return args !== null && typeof args === 'object'
    ? (args as Record<string, unknown>)
    : {};
}

export function stringArg(args: Record<string, unknown>, key: string): string {
  const value = args[key];
  return typeof value === 'string' ? value : '';
}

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

export function numberArg(
  args: Record<string, unknown>,
  key: string,
  fallback = 0,
): number {
  const value = args[key];
  return typeof value === 'number' && Number.isFinite(value) ? value : fallback;
}

export interface OrderedToolDefinition {
  readonly order: number;
  readonly tool: ToolDefinition;
}
