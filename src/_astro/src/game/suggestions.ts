import type { TurnContext } from '@/api/types.ts';

export interface GameSuggestion {
  readonly id: string;
  readonly label: string;
  readonly reason: string;
  readonly actionId?: string;
}

function asRecord(value: unknown): Record<string, unknown> {
  return typeof value === 'object' && value !== null
    ? (value as Record<string, unknown>)
    : {};
}

function availableTool(context: TurnContext, name: string): boolean {
  return context.tools.some((tool) => tool.name === name && tool.available);
}

function looksMature(stage: string): boolean {
  return /(matur|ready|harvest|ripe)/i.test(stage);
}

export function buildSuggestions(
  context: TurnContext | undefined,
  limit = 3,
): GameSuggestion[] {
  if (context === undefined) return [];
  const suggestions: GameSuggestion[] = [];
  const fields = context.fields.map(asRecord);
  const herds = context.herds.map(asRecord);
  const alerts = context.alerts.map(asRecord);
  const deadlines = context.deadlines.map(asRecord);

  const mature = fields.find((field) => {
    const stage = field['stage'] ?? field['growthStage'];
    return typeof stage === 'string' && looksMature(stage);
  });
  if (mature !== undefined && availableTool(context, 'harvest_field')) {
    suggestions.push({
      id: 'harvest',
      label: 'Harvest a field',
      reason: `${String(mature['fieldId'] ?? mature['field_id'] ?? 'A field')} looks ready.`,
      actionId: 'harvest',
    });
  }

  const bare = fields.find(
    (field) => field['cropId'] === undefined && field['crop'] === undefined,
  );
  if (bare !== undefined && availableTool(context, 'plant_field')) {
    suggestions.push({
      id: 'plant',
      label: 'Plant a crop',
      reason: `${String(bare['fieldId'] ?? bare['field_id'] ?? 'A field')} is empty.`,
      actionId: 'plant',
    });
  }

  if (herds.length > 0 && suggestions.length < limit) {
    if (availableTool(context, 'manage_livestock')) {
      suggestions.push({
        id: 'feed',
        label: 'Feed a herd',
        reason: `${herds.length} herd${herds.length === 1 ? '' : 's'} on the farm.`,
        actionId: 'feed',
      });
    }
  }

  for (const alert of alerts) {
    if (suggestions.length >= limit) break;
    const message = alert['message'];
    const enabling = alert['enablingTool'];
    if (typeof message !== 'string' || typeof enabling !== 'string') continue;
    const tool = enabling.split(/\s/)[0] ?? enabling;
    if (!availableTool(context, tool)) continue;
    suggestions.push({
      id: `alert-${suggestions.length}`,
      label: `Handle ${tool}`,
      reason: message.slice(0, 140),
    });
  }

  const soon = deadlines.find(
    (deadline) =>
      typeof deadline['daysUntil'] === 'number' && deadline['daysUntil'] <= 7,
  );
  if (soon !== undefined && suggestions.length < limit) {
    suggestions.push({
      id: 'deadline',
      label: 'Review a deadline',
      reason: `${String(soon['kind'] ?? 'A deadline')} is due in ${String(soon['daysUntil'])} days.`,
    });
  }

  if (suggestions.length < limit) {
    suggestions.push({
      id: 'advance',
      label: 'Finish the phase',
      reason: 'Nothing urgent is waiting.',
      actionId: 'advance-phase',
    });
  }

  const seen = new Set<string>();
  return suggestions
    .filter((suggestion) => {
      if (seen.has(suggestion.id)) return false;
      seen.add(suggestion.id);
      return true;
    })
    .slice(0, limit);
}
