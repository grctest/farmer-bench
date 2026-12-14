import type { TurnContext } from '@/api/types.ts';
import { apiaryHives } from './apiary-plan';
import { wildlifeFieldChips } from './pest-plan';

export interface GameSuggestion {
  readonly id: string;
  readonly title: string;
  readonly detail: string;
  /** Display alias of `title`, kept for existing panels. */
  readonly label: string;
  /** Display alias of `detail`, kept for existing panels. */
  readonly reason: string;
  readonly actionId?: string;
  readonly priority: number;
}

/**
 * Lower numbers surface first: safety and risk, then time-critical work,
 * then opportunities.
 */
const PRIORITY = {
  risk: 0,
  timely: 1,
  opportunity: 2,
} as const;

const MAX_SUGGESTIONS = 8;

const STORE_GRAIN_ACTION_ID = 'store-grain';

function asRecord(value: unknown): Record<string, unknown> {
  return typeof value === 'object' && value !== null
    ? (value as Record<string, unknown>)
    : {};
}

function availableTool(context: TurnContext, name: string): boolean {
  return context.tools.some((tool) => tool.name === name && tool.available);
}

/**
 * Player-facing name for a read tool: `get_elevator_slots` becomes
 * "elevator slots" so an alert suggestion reads "Check elevator slots"
 * instead of exposing the raw engine name.
 */
function toolLabel(name: string): string {
  const stripped = name.replace(/^(get|list|inspect|view|read)_/, '');
  return stripped.replace(/_/g, ' ') || name;
}

function looksMature(stage: string): boolean {
  return /(matur|ready|harvest|ripe)/i.test(stage);
}

function makeSuggestion(entry: {
  readonly id: string;
  readonly title: string;
  readonly detail: string;
  readonly priority: number;
  readonly actionId?: string;
}): GameSuggestion {
  return {
    id: entry.id,
    title: entry.title,
    detail: entry.detail,
    label: entry.title,
    reason: entry.detail,
    priority: entry.priority,
    ...(entry.actionId === undefined ? {} : { actionId: entry.actionId }),
  };
}

function normalized(value: string): string {
  return ` ${value.toLowerCase().replace(/[^a-z0-9]+/g, ' ')} `;
}

function alertText(alert: Record<string, unknown>): string {
  return normalized(
    ['id', 'code', 'message']
      .map((key) => alert[key])
      .filter((value): value is string => typeof value === 'string')
      .join(' '),
  );
}

function alertKind(
  alert: Record<string, unknown>,
): 'frost' | 'heat' | 'pest' | undefined {
  const text = alertText(alert);
  if (/\bfrost/.test(text)) return 'frost';
  if (/\bpest/.test(text)) return 'pest';
  if (/\bheat/.test(text)) return 'heat';
  return undefined;
}

function alertDetail(alert: Record<string, unknown>, fallback: string): string {
  const message = alert['message'];
  if (typeof message !== 'string' || message.trim() === '') return fallback;
  const trimmed = message.trim();
  return trimmed.length > 160 ? `${trimmed.slice(0, 157)}...` : trimmed;
}

function weatherAction(kind: 'frost' | 'heat'): string | undefined {
  if (kind === 'frost') return 'spray';
  if (kind === 'heat') return 'irrigate';
  return undefined;
}

export function buildSuggestions(
  context: TurnContext | undefined,
  limit = MAX_SUGGESTIONS,
): GameSuggestion[] {
  if (context === undefined) return [];
  const suggestions: GameSuggestion[] = [];
  const fields = context.fields.map(asRecord);
  const herds = context.herds.map(asRecord);
  const alerts = context.alerts.map(asRecord);
  const deadlines = context.deadlines.map(asRecord);
  const workers = (context.workers ?? []).map(asRecord);
  const lots = (context.desks?.storage?.lots ?? []).map(asRecord);
  const marketEvents = (context.desks?.market?.events ?? []).map(asRecord);
  const sprayer = context.desks?.sprayerHygiene;
  const seedLots = context.desks?.seed?.lots ?? [];

  const mature = fields.find((field) => {
    const stage = field['stage'] ?? field['growthStage'];
    return typeof stage === 'string' && looksMature(stage);
  });
  if (mature !== undefined && availableTool(context, 'harvest_field')) {
    suggestions.push(
      makeSuggestion({
        id: 'harvest',
        title: 'Harvest a field',
        detail: `${String(mature['fieldId'] ?? mature['field_id'] ?? 'A field')} looks ready.`,
        actionId: 'harvest',
        priority: PRIORITY.timely,
      }),
    );
  }

  const bare = fields.find(
    (field) => field['cropId'] === undefined && field['crop'] === undefined,
  );
  if (bare !== undefined && availableTool(context, 'plant_field')) {
    suggestions.push(
      makeSuggestion({
        id: 'plant',
        title: 'Plant a crop',
        detail: `${String(bare['fieldId'] ?? bare['field_id'] ?? 'A field')} is empty.`,
        actionId: 'plant',
        priority: PRIORITY.opportunity,
      }),
    );
  }

  if (herds.length > 0 && availableTool(context, 'manage_livestock')) {
    suggestions.push(
      makeSuggestion({
        id: 'feed',
        title: 'Feed a herd',
        detail: `${herds.length} herd${herds.length === 1 ? '' : 's'} on the farm.`,
        actionId: 'feed',
        priority: PRIORITY.opportunity,
      }),
    );
  }

  const seenWeather = new Set<string>();
  const seenPest = new Set<string>();
  for (const alert of alerts) {
    const kind = alertKind(alert);
    if (kind === 'pest') {
      if (seenPest.has('pest')) continue;
      seenPest.add('pest');
      suggestions.push(
        makeSuggestion({
          id: 'pest-scout',
          title: 'Scout the field',
          detail: alertDetail(
            alert,
            'Pest pressure is building; scout the field before it spreads.',
          ),
          actionId: 'scout',
          priority: PRIORITY.risk,
        }),
      );
      continue;
    }
    if (kind !== 'frost' && kind !== 'heat') continue;
    if (seenWeather.has(kind)) continue;
    seenWeather.add(kind);
    const actionId = weatherAction(kind);
    suggestions.push(
      makeSuggestion({
        id: `weather-${kind}`,
        title: `Protect the crop from ${kind}`,
        detail: alertDetail(
          alert,
          kind === 'frost'
            ? 'A frost warning is active; protect the crop before the next cold night.'
            : 'A heat warning is active; protect the crop before the next hot day.',
        ),
        priority: PRIORITY.risk,
        ...(actionId === undefined ? {} : { actionId }),
      }),
    );
  }

  const riskyLot = lots.find(
    (lot) =>
      lot['holdingWindowExceeded'] === true || lot['siloHeatingRisk'] === true,
  );
  if (riskyLot !== undefined) {
    const lotId =
      typeof riskyLot['lotId'] === 'string'
        ? riskyLot['lotId']
        : 'A stored lot';
    const reasons: string[] = [];
    if (riskyLot['holdingWindowExceeded'] === true) {
      reasons.push('is past its safe holding window');
    }
    if (riskyLot['siloHeatingRisk'] === true) {
      reasons.push('shows a silo heating risk');
    }
    suggestions.push(
      makeSuggestion({
        id: 'bin-heating',
        title: 'A lot is heating',
        detail: `${lotId} ${reasons.join(' and ')}.`,
        actionId: STORE_GRAIN_ACTION_ID,
        priority: PRIORITY.risk,
      }),
    );
  }

  const riskyHerd = herds.find((herd) => {
    const withdrawal = asRecord(herd['withdrawal']);
    return (
      herd['heatDanger'] === true ||
      herd['beddingDry'] === false ||
      withdrawal['blocked'] === true
    );
  });
  if (riskyHerd !== undefined) {
    const herdId =
      typeof riskyHerd['herdId'] === 'string'
        ? riskyHerd['herdId']
        : typeof riskyHerd['id'] === 'string'
          ? riskyHerd['id']
          : 'A herd';
    const heatDanger = riskyHerd['heatDanger'] === true;
    const staleBedding = riskyHerd['beddingDry'] === false;
    const actionId = heatDanger
      ? 'water'
      : staleBedding
        ? 'husbandry-bedding'
        : 'herd-status';
    const detail = heatDanger
      ? `${herdId} is showing heat stress.`
      : staleBedding
        ? `${herdId} has stale bedding.`
        : `${herdId} is under a withdrawal block.`;
    suggestions.push(
      makeSuggestion({
        id: 'herd-risk',
        title: 'Check the herd',
        detail,
        actionId,
        priority: PRIORITY.risk,
      }),
    );
  }

  const staleWildlife = wildlifeFieldChips(context.fields).find(
    (chip) => chip.stale,
  );
  if (staleWildlife !== undefined && availableTool(context, 'scout_wildlife')) {
    suggestions.push(
      makeSuggestion({
        id: 'wildlife-scout',
        title: 'Scout the wildlife again',
        detail: `${staleWildlife.fieldId} has a stale wildlife observation; installing a control is blocked until you scout.`,
        actionId: 'scout-wildlife',
        priority: PRIORITY.risk,
      }),
    );
  }

  const needyHive = apiaryHives(context).find(
    (hive) =>
      hive.mite?.treatmentWindowOpen === true ||
      hive.waterStressed ||
      hive.splitReady,
  );
  if (needyHive !== undefined && availableTool(context, 'manage_bees')) {
    suggestions.push(
      makeSuggestion({
        id: 'apiary-care',
        title: 'Check the hives',
        detail: `${needyHive.colonyId} needs attention: ${
          needyHive.mite?.treatmentWindowOpen === true
            ? 'the mite treatment window is open'
            : needyHive.waterStressed
              ? 'the hive is short of water'
              : 'a split is ready'
        }.`,
        actionId: 'manage-bees',
        priority: PRIORITY.opportunity,
      }),
    );
  }

  const readyPond = (context.desks?.ponds ?? []).find(
    (pond) => pond.harvestReady,
  );
  if (readyPond !== undefined && availableTool(context, 'harvest_fish_pond')) {
    suggestions.push(
      makeSuggestion({
        id: 'pond-harvest',
        title: 'Harvest the fish pond',
        detail: `${readyPond.id} is harvest ready${
          readyPond.grade === undefined ? '' : ` at grade ${readyPond.grade}`
        }; open the harvest work order and bring the fish in.`,
        actionId: 'harvest-fish-pond',
        priority: PRIORITY.opportunity,
      }),
    );
  }

  const dirtySprayer = sprayer?.machines.find(
    (machine) => machine.residueProductId !== undefined,
  );
  if (dirtySprayer !== undefined && availableTool(context, 'manage_sprayer')) {
    suggestions.push(
      makeSuggestion({
        id: 'sprayer-residue',
        title: 'Clean the sprayer',
        detail: `${dirtySprayer.machineId} carries ${dirtySprayer.residueProductId ?? 'chemical'} residue; clean before the next load.`,
        actionId: 'tool:manage_sprayer',
        priority: PRIORITY.risk,
      }),
    );
  }

  const expiredNotice = sprayer?.notices.find((notice) => notice.expired);
  if (expiredNotice !== undefined && availableTool(context, 'manage_sprayer')) {
    suggestions.push(
      makeSuggestion({
        id: 'pollinator-notice-expired',
        title: 'Renotify the apiary',
        detail: `${expiredNotice.fieldId} has an expired notice; notify again before a bloom spray.`,
        actionId: 'tool:manage_sprayer',
        priority: PRIORITY.risk,
      }),
    );
  }

  const savedSeedLot = seedLots.find((lot) => lot.savedSeed);
  if (savedSeedLot !== undefined && availableTool(context, 'relicense_seed')) {
    suggestions.push(
      makeSuggestion({
        id: 'saved-seed',
        title: 'Saved seed is licence-blocked',
        detail: `${savedSeedLot.lotId}: planting is refused until the lot is relicensed or certified seed is bought.`,
        actionId: 'tool:relicense_seed',
        priority: PRIORITY.risk,
      }),
    );
  }

  const shortIsolation = seedLots.find((lot) => lot.isolationMet === false);
  if (
    shortIsolation !== undefined &&
    availableTool(context, 'record_isolation')
  ) {
    suggestions.push(
      makeSuggestion({
        id: 'seed-isolation-short',
        title: 'Isolation is short',
        detail: `${shortIsolation.lotId}: ${shortIsolation.isolationMeasuredM ?? '?'} m of ${shortIsolation.isolationRequiredM ?? '?'} m; file evidence or move the block.`,
        actionId: 'tool:record_isolation',
        priority: PRIORITY.timely,
      }),
    );
  }

  const marketEvent = marketEvents[0];
  if (marketEvent !== undefined) {
    const name =
      typeof marketEvent['name'] === 'string'
        ? marketEvent['name']
        : 'A market event';
    suggestions.push(
      makeSuggestion({
        id: 'market-event',
        title: 'A market event is active',
        detail: `${name} is moving prices; review sales before it expires.`,
        priority: PRIORITY.timely,
      }),
    );
  }

  const fatiguedWorker = workers.find(
    (worker) =>
      typeof worker['fatigue'] === 'number' && worker['fatigue'] >= 70,
  );
  if (fatiguedWorker !== undefined) {
    suggestions.push(
      makeSuggestion({
        id: 'crew-rest',
        title: 'Rest the crew',
        detail: 'A worker is badly fatigued; rest them before the next shift.',
        priority: PRIORITY.risk,
      }),
    );
  }

  const seenAlertTools = new Set<string>();
  alerts.forEach((alert, index) => {
    const message = alert['message'];
    const enabling = alert['enablingTool'];
    if (typeof message !== 'string' || typeof enabling !== 'string') return;
    const tool = enabling.split(/\s/)[0] ?? enabling;
    if (!availableTool(context, tool)) return;
    if (seenAlertTools.has(tool)) return;
    seenAlertTools.add(tool);
    suggestions.push(
      makeSuggestion({
        id: `alert-${index}`,
        title: `Check ${toolLabel(tool)}`,
        detail: message.slice(0, 140),
        priority: PRIORITY.timely,
      }),
    );
  });

  const soon = deadlines.find(
    (deadline) =>
      typeof deadline['daysUntil'] === 'number' && deadline['daysUntil'] <= 7,
  );
  if (soon !== undefined) {
    suggestions.push(
      makeSuggestion({
        id: 'deadline',
        title: 'Review a deadline',
        detail: `${String(soon['kind'] ?? 'A deadline')} is due in ${String(soon['daysUntil'])} days.`,
        priority: PRIORITY.timely,
      }),
    );
  }

  suggestions.push(
    makeSuggestion({
      id: 'advance',
      title: 'Finish the phase',
      detail: 'Nothing urgent is waiting.',
      actionId: 'advance-phase',
      priority: PRIORITY.opportunity,
    }),
  );

  const seen = new Set<string>();
  return suggestions
    .sort((left, right) => left.priority - right.priority)
    .filter((suggestion) => {
      if (seen.has(suggestion.id)) return false;
      seen.add(suggestion.id);
      return true;
    })
    .slice(0, Math.max(0, Math.min(limit, MAX_SUGGESTIONS)));
}
