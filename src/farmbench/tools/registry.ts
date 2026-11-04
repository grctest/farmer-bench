export interface ToolDefinition {
  readonly name: string;
  readonly domain: string;
  readonly action: string;
  readonly phase: string;
}

export const TOOL_REGISTRY: readonly ToolDefinition[] = [
  { name: 'get_observation', domain: 'observe', action: 'get', phase: '*' },
  { name: 'end_phase', domain: 'clock', action: 'end_phase', phase: '*' },
  {
    name: 'get_action_capacity',
    domain: 'scheduler',
    action: 'capacity',
    phase: '*',
  },
  {
    name: 'start_work_order',
    domain: 'scheduler',
    action: 'start',
    phase: 'M/A/E',
  },
  {
    name: 'pause_work_order',
    domain: 'scheduler',
    action: 'pause',
    phase: 'M/A/E',
  },
  {
    name: 'cancel_work_order',
    domain: 'scheduler',
    action: 'cancel',
    phase: 'M/A/E',
  },
];

export function findTool(name: string): ToolDefinition | undefined {
  return TOOL_REGISTRY.find((tool) => tool.name === name);
}

export function listTools(): readonly ToolDefinition[] {
  return TOOL_REGISTRY;
}
