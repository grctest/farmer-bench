/** Builds the canonical tool catalog and exposes lookup, phase filtering, and schema export. */
import type { FarmState } from '../engine/state/types.ts';
import { withDryRun } from './dry-run.ts';
import { advancedSystemsToolEntries } from './registry/advanced-systems.ts';
import { animalCareToolEntries } from './registry/animal-care.ts';
import { apiaryToolEntries } from './registry/apiary.ts';
import { beesToolEntries } from './registry/bees.ts';
import { certificationToolEntries } from './registry/certification.ts';
import { clockToolEntries } from './registry/clock.ts';
import { communityToolEntries } from './registry/community.ts';
import { complianceToolEntries } from './registry/compliance.ts';
import { documentsToolEntries } from './registry/documents.ts';
import { eventsToolEntries } from './registry/events.ts';
import { fieldWorkToolEntries } from './registry/field-work.ts';
import { financeToolEntries } from './registry/finance.ts';
import { foundationToolEntries } from './registry/foundation.ts';
import { housingToolEntries } from './registry/housing.ts';
import { infoAdviceToolEntries } from './registry/info-advice.ts';
import { infoEconomyToolEntries } from './registry/info-economy.ts';
import { infoValueToolEntries } from './registry/info-value.ts';
import { inputsToolEntries } from './registry/inputs.ts';
import { insuranceToolEntries } from './registry/insurance.ts';
import { laborToolEntries } from './registry/labor.ts';
import { laborPayrollToolEntries } from './registry/labor-payroll.ts';
import { landAuctionsToolEntries } from './registry/land-auctions.ts';
import { leasesToolEntries } from './registry/leases.ts';
import { livestockToolEntries } from './registry/livestock.ts';
import { logisticsToolEntries } from './registry/logistics.ts';
import { machineryToolEntries } from './registry/machinery.ts';
import { manureToolEntries } from './registry/manure.ts';
import { marketChannelsToolEntries } from './registry/market-channels.ts';
import { marketsToolEntries } from './registry/markets.ts';
import { specialtyMarketToolEntries } from './registry/markets-specialty.ts';
import { memoryToolEntries } from './registry/memory.ts';
import { observabilityToolEntries } from './registry/observability.ts';
import { observeToolEntries } from './registry/observe.ts';
import { operationsToolEntries } from './registry/operations.ts';
import { programsToolEntries } from './registry/programs.ts';
import { schedulerToolEntries } from './registry/scheduler.ts';
import { storageToolEntries } from './registry/storage.ts';
import { waterToolEntries } from './registry/water.ts';
import type {
  OrderedToolDefinition,
  ToolDefinition,
} from './registry-types.ts';
import { isToolAvailableInPhase } from './registry-types.ts';

export type {
  ToolDefinition,
  ToolInvocationContext,
  ToolInvocationResult,
} from './registry-types.ts';
export { isToolAvailableInPhase } from './registry-types.ts';

/**
 * Foundation placeholder schemas for the possible-actions wave.
 * No dispatch logic here: chunks implement `assign_task`, `configure_machine`
 * and `pay_bonus`. Schemas are JSON-safe, bounded, and optional-field only
 * so tool-listing, docs and golden tests stay stable until chunks land.
 */
export const FOUNDATION_PLACEHOLDER_TOOL_SCHEMAS = {
  assign_task: {
    title: 'assign_taskInput',
    type: 'object',
    properties: {
      kind: { type: 'string' },
      workerId: { type: 'string' },
      targetId: { type: 'string' },
      hours: { type: 'number' },
      stopRule: { type: 'string' },
      instructionText: { type: 'string', maxLength: 500 },
    },
    additionalProperties: true,
  },
  configure_machine: {
    title: 'configure_machineInput',
    type: 'object',
    properties: {
      machineId: { type: 'string' },
      attachmentId: { type: 'string' },
      headerId: { type: 'string' },
      seedPlateId: { type: 'string' },
      ballastKg: { type: 'number' },
      tyrePressureKpa: { type: 'number' },
    },
    additionalProperties: true,
  },
  pay_bonus: {
    title: 'pay_bonusInput',
    type: 'object',
    properties: {
      workerId: { type: 'string' },
      bonusCents: { type: 'number' },
      raisePct: { type: 'number' },
    },
    additionalProperties: true,
  },
} as const;

/** Named foundation placeholder tool name variant used across registry. */
export type FoundationPlaceholderToolName =
  keyof typeof FOUNDATION_PLACEHOLDER_TOOL_SCHEMAS;

const orderedTools: readonly OrderedToolDefinition[] = [
  ...observeToolEntries,
  ...observabilityToolEntries,
  ...infoAdviceToolEntries,
  ...infoEconomyToolEntries,
  ...infoValueToolEntries,
  ...eventsToolEntries,
  ...memoryToolEntries,
  ...documentsToolEntries,
  ...schedulerToolEntries,
  ...fieldWorkToolEntries,
  ...housingToolEntries,
  ...manureToolEntries,
  ...logisticsToolEntries,
  ...financeToolEntries,
  ...marketsToolEntries,
  ...specialtyMarketToolEntries,
  ...marketChannelsToolEntries,
  ...certificationToolEntries,
  ...insuranceToolEntries,
  ...programsToolEntries,
  ...storageToolEntries,
  ...leasesToolEntries,
  ...complianceToolEntries,
  ...operationsToolEntries,
  ...beesToolEntries,
  ...machineryToolEntries,
  ...laborToolEntries,
  ...laborPayrollToolEntries,
  ...inputsToolEntries,
  ...clockToolEntries,
  ...livestockToolEntries,
  ...animalCareToolEntries,
  ...communityToolEntries,
  ...apiaryToolEntries,
  ...waterToolEntries,
  ...landAuctionsToolEntries,
  ...advancedSystemsToolEntries,
  ...foundationToolEntries,
];

/** Version of the exported tool-schema shape. Bump when input/output schema fields change. */
export const TOOL_SCHEMA_VERSION = 1;

const DRY_RUN_DOMAINS: ReadonlySet<string> = new Set([
  'machinery',
  'labor',
  'markets',
  'finance',
]);

/** True when the named tool accepts the public dry_run preview flag. */
export function toolAcceptsDryRun(toolName: string): boolean {
  const tool = TOOL_REGISTRY.find((entry) => entry.name === toolName);
  return tool !== undefined && DRY_RUN_DOMAINS.has(tool.domain);
}

/** Shared tool registry constant used across registry calculations. */
export const TOOL_REGISTRY: readonly ToolDefinition[] = [...orderedTools]
  .sort((left, right) => left.order - right.order)
  .map(({ tool }) =>
    DRY_RUN_DOMAINS.has(tool.domain) ? withDryRun(tool) : tool,
  );

/** Locates tool that matches the supplied criteria. */
export function findTool(name: string): ToolDefinition | undefined {
  return TOOL_REGISTRY.find((tool) => tool.name === name);
}

/** Returns the available tools in a stable order. */
export function listTools(): readonly ToolDefinition[] {
  return TOOL_REGISTRY;
}

/** Selects registered tools whose phase declaration includes the requested phase. */
export function toolsForPhase(phase: string): readonly ToolDefinition[] {
  return TOOL_REGISTRY.filter((tool) => isToolAvailableInPhase(tool, phase));
}

/** Filters registered tools by both phase and the current farm state. */
export function availableToolsForState(
  state: FarmState,
  phase: string,
): readonly ToolDefinition[] {
  return toolsForPhase(phase).filter((tool) =>
    tool.available === undefined ? true : tool.available(state),
  );
}

/** Emits a JSON Schema-like descriptor for every registered tool. */
export function exportToolSchemas(): readonly {
  readonly name: string;
  readonly description: string;
  readonly domain: string;
  readonly action: string;
  readonly phase: string;
  /** Shape version of this descriptor; see TOOL_SCHEMA_VERSION. */
  readonly schemaVersion: number;
  readonly inputSchema: Record<string, unknown>;
  readonly outputSchema: Record<string, unknown>;
}[] {
  return TOOL_REGISTRY.map((tool) => ({
    name: tool.name,
    description: tool.description,
    domain: tool.domain,
    action: tool.action,
    phase: tool.phase,
    schemaVersion: TOOL_SCHEMA_VERSION,
    inputSchema: {
      title: `${tool.name}Input`,
      description: tool.description,
      type: 'object',
      additionalProperties: true,
      ...(DRY_RUN_DOMAINS.has(tool.domain)
        ? {
            properties: {
              dry_run: {
                type: 'boolean',
                description:
                  'When true, preview the invocation against isolated state without mutating the farm.',
              },
            },
          }
        : {}),
    },
    outputSchema: {
      title: `${tool.name}Output`,
      type: 'object',
      properties: {
        ok: { type: 'boolean' },
        code: { type: 'string' },
        data: {},
        stateHash: { type: 'string' },
        navCents: { type: 'number' },
      },
      required: ['ok', 'code'],
    },
  }));
}
