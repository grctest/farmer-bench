import { availableTools, listTools, type ToolSession } from '../benchmark.ts';
import type { ToolView } from '../protocol.ts';

// @lat: [[operator-dashboard#Operator dashboard#Human sessions and autonomy#Preview and tools#Tool views]]
export interface ToolFilter {
  readonly domain?: string;
  readonly phase?: string;
  readonly available?: boolean;
}

export function listToolViews(
  session: ToolSession,
  filter: ToolFilter = {},
): ToolView[] {
  const available = new Set(availableTools(session));
  const currentPhase = session.run.state.clock.phase;
  return listTools()
    .filter((tool) => tool.placeholder !== true)
    .filter(
      (tool) => filter.domain === undefined || tool.domain === filter.domain,
    )
    .filter(
      (tool) =>
        filter.phase === undefined ||
        tool.phase === filter.phase ||
        tool.phase === 'any' ||
        tool.phase === currentPhase,
    )
    .map((tool): ToolView => {
      const isAvailable = available.has(tool.name);
      return {
        name: tool.name,
        domain: tool.domain,
        action: tool.action,
        description: tool.description,
        phase: tool.phase,
        readOnly: tool.readOnly === true,
        acceptsDryRun: tool.acceptsDryRun === true,
        available: isAvailable,
        ...(tool.prerequisite === undefined
          ? {}
          : { prerequisite: tool.prerequisite }),
        inputSchema: tool.inputSchema ?? {
          type: 'object',
          additionalProperties: true,
        },
        inputSchemaGenerated: tool.inputSchemaGenerated === true,
      };
    })
    .filter(
      (tool) =>
        filter.available === undefined || tool.available === filter.available,
    );
}
