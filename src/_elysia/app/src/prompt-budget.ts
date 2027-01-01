/** Bounded projection of recorded provider turns into a prompt-budget review. */
import type { UnknownRecord } from 'type-fest';
import type { PromptBudgetTurnView, PromptBudgetView } from './protocol.ts';

// @lat: [[operator-dashboard#Operator dashboard#Provider configuration#Prompt budget]]
/** Most recent trimmed provider turns carried into the review. */
export const MAX_PROMPT_BUDGET_TURNS = 50;
const MAX_SECTIONS = 16;
const MAX_IDS = 12;
const MAX_NAME_CHARS = 96;

function asRecord(value: unknown): UnknownRecord | undefined {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
    ? (value as UnknownRecord)
    : undefined;
}

function finiteNumber(value: unknown): number | undefined {
  return typeof value === 'number' && Number.isFinite(value) && value >= 0
    ? value
    : undefined;
}

function boundedString(value: unknown): string | undefined {
  if (typeof value !== 'string' || value.length === 0) return undefined;
  return value.length > MAX_NAME_CHARS ? value.slice(0, MAX_NAME_CHARS) : value;
}

function boundedStrings(value: unknown, cap: number): string[] | undefined {
  if (!Array.isArray(value)) return undefined;
  const items: string[] = [];
  for (const item of value) {
    const text = boundedString(item);
    if (text !== undefined) items.push(text);
    if (items.length >= cap) break;
  }
  return items.length === 0 ? undefined : items;
}

function unobservableAlertsView(
  value: unknown,
): PromptBudgetTurnView['unobservableCriticalAlerts'] {
  if (!Array.isArray(value)) return undefined;
  const items: {
    readonly id: string;
    readonly severity?: string;
    readonly enablingTool: string | null;
    readonly deadlineDay: number | null;
    readonly presentInPrompt: false;
  }[] = [];
  for (const raw of value) {
    const record = asRecord(raw);
    if (record === undefined) continue;
    const id = boundedString(record['id']);
    if (id === undefined) continue;
    const severity = boundedString(record['severity']);
    const enablingTool = boundedString(record['enablingTool']) ?? null;
    const deadlineDay = finiteNumber(record['deadlineDay']) ?? null;
    items.push({
      id,
      ...(severity === undefined ? {} : { severity }),
      enablingTool,
      deadlineDay,
      presentInPrompt: false,
    });
    if (items.length >= MAX_IDS) break;
  }
  return items.length === 0 ? undefined : items;
}

/** One recorded turn, keeping only the disclosure fields the review shows. */
function turnView(turn: unknown): PromptBudgetTurnView | undefined {
  const record = asRecord(turn);
  if (record === undefined) return undefined;
  const day = finiteNumber(record['day']);
  const phase = boundedString(record['phase']);
  const round = finiteNumber(record['round']);
  const promptChars = finiteNumber(record['promptChars']);
  if (
    day === undefined ||
    phase === undefined ||
    round === undefined ||
    promptChars === undefined
  ) {
    return undefined;
  }
  const contextTokensRaw = record['contextTokens'];
  const contextSource = boundedString(record['contextSource']);
  const trimmedSections = boundedStrings(
    record['trimmedSections'],
    MAX_SECTIONS,
  );
  const droppedCriticalAlertIds = boundedStrings(
    record['droppedCriticalAlertIds'],
    MAX_IDS,
  );
  const droppedDeadlineAlertIds = boundedStrings(
    record['droppedDeadlineAlertIds'],
    MAX_IDS,
  );
  const droppedDeadlineIds = boundedStrings(
    record['droppedDeadlineIds'],
    MAX_IDS,
  );
  const droppedCriticalEnablingTools = boundedStrings(
    record['droppedCriticalEnablingTools'],
    MAX_IDS,
  );
  const budgetChars = finiteNumber(record['budgetChars']);
  const maxPromptChars = finiteNumber(record['maxPromptChars']);
  const toolSchemaChars = finiteNumber(record['toolSchemaChars']);
  const outputReserveChars = finiteNumber(record['outputReserveChars']);
  const charsCut = finiteNumber(record['charsCut']);
  const preTrimChars = finiteNumber(record['preTrimChars']);
  const promptContentHash = boundedString(record['promptContentHash']);
  const alertsDropped = finiteNumber(record['alertsDropped']);
  const criticalAlertsDropped = finiteNumber(record['criticalAlertsDropped']);
  const droppedCriticalAlertIdsTotal = finiteNumber(
    record['droppedCriticalAlertIdsTotal'],
  );
  const droppedDeadlineAlertIdsTotal = finiteNumber(
    record['droppedDeadlineAlertIdsTotal'],
  );
  const droppedDeadlineIdsTotal = finiteNumber(
    record['droppedDeadlineIdsTotal'],
  );
  const droppedCriticalEnablingToolsTotal = finiteNumber(
    record['droppedCriticalEnablingToolsTotal'],
  );
  const unobservableCriticalAlerts = unobservableAlertsView(
    record['unobservableCriticalAlerts'],
  );
  const collapsedRounds = finiteNumber(record['conversationCollapsedRounds']);
  return {
    day,
    phase,
    round,
    promptChars,
    ...(contextSource === undefined ? {} : { contextSource }),
    contextTokens:
      typeof contextTokensRaw === 'number' && Number.isFinite(contextTokensRaw)
        ? contextTokensRaw
        : null,
    ...(record['contextDegraded'] === true ? { contextDegraded: true } : {}),
    ...(budgetChars === undefined ? {} : { budgetChars }),
    ...(maxPromptChars === undefined ? {} : { maxPromptChars }),
    ...(toolSchemaChars === undefined ? {} : { toolSchemaChars }),
    ...(outputReserveChars === undefined ? {} : { outputReserveChars }),
    ...(record['truncated'] === true ? { truncated: true } : {}),
    ...(charsCut === undefined ? {} : { charsCut }),
    ...(preTrimChars === undefined ? {} : { preTrimChars }),
    ...(promptContentHash === undefined ? {} : { promptContentHash }),
    ...(trimmedSections === undefined ? {} : { trimmedSections }),
    ...(alertsDropped === undefined ? {} : { alertsDropped }),
    ...(criticalAlertsDropped === undefined ? {} : { criticalAlertsDropped }),
    ...(droppedCriticalAlertIds === undefined
      ? {}
      : { droppedCriticalAlertIds }),
    ...(droppedCriticalAlertIdsTotal === undefined
      ? {}
      : { droppedCriticalAlertIdsTotal }),
    ...(droppedDeadlineAlertIds === undefined
      ? {}
      : { droppedDeadlineAlertIds }),
    ...(droppedDeadlineAlertIdsTotal === undefined
      ? {}
      : { droppedDeadlineAlertIdsTotal }),
    ...(droppedDeadlineIds === undefined ? {} : { droppedDeadlineIds }),
    ...(droppedDeadlineIdsTotal === undefined
      ? {}
      : { droppedDeadlineIdsTotal }),
    ...(droppedCriticalEnablingTools === undefined
      ? {}
      : { droppedCriticalEnablingTools }),
    ...(droppedCriticalEnablingToolsTotal === undefined
      ? {}
      : { droppedCriticalEnablingToolsTotal }),
    ...(unobservableCriticalAlerts === undefined
      ? {}
      : { unobservableCriticalAlerts }),
    ...(collapsedRounds === undefined ? {} : { collapsedRounds }),
  };
}

/** True when a turn discloses anything the advisor view should report. */
function hasDisclosure(turn: PromptBudgetTurnView): boolean {
  return (
    turn.truncated === true ||
    (turn.charsCut ?? 0) > 0 ||
    (turn.alertsDropped ?? 0) > 0 ||
    (turn.collapsedRounds ?? 0) > 0 ||
    (turn.trimmedSections?.length ?? 0) > 0 ||
    (turn.droppedCriticalAlertIds?.length ?? 0) > 0 ||
    (turn.droppedDeadlineAlertIds?.length ?? 0) > 0 ||
    (turn.droppedDeadlineIds?.length ?? 0) > 0 ||
    (turn.droppedCriticalEnablingTools?.length ?? 0) > 0 ||
    (turn.unobservableCriticalAlerts?.length ?? 0) > 0
  );
}

/** Latest defined value of a field across turns, newest turn first. */
function latestSource(turns: readonly PromptBudgetTurnView[]): {
  readonly source: string;
  readonly contextTokens: number | null;
  readonly budgetChars?: number;
} {
  for (let index = turns.length - 1; index >= 0; index -= 1) {
    const turn = turns[index];
    if (turn?.contextSource === undefined) continue;
    return {
      source: turn.contextSource,
      contextTokens: turn.contextTokens ?? null,
      ...(turn.budgetChars === undefined
        ? {}
        : { budgetChars: turn.budgetChars }),
    };
  }
  const last = turns[turns.length - 1];
  return {
    source: 'unknown',
    contextTokens: last?.contextTokens ?? null,
    ...(last?.budgetChars === undefined
      ? {}
      : { budgetChars: last.budgetChars }),
  };
}

/**
 * Summarizes recorded provider turns for the Delegate-the-Day review: the
 * discovered budget and source, and one bounded row per turn that was
 * trimmed or truncated. Returns undefined when no turn is inspectable.
 */
export function promptBudgetView(
  turns: readonly unknown[],
): PromptBudgetView | undefined {
  const views: PromptBudgetTurnView[] = [];
  for (const turn of turns) {
    const view = turnView(turn);
    if (view !== undefined) views.push(view);
  }
  if (views.length === 0) return undefined;
  const latest = latestSource(views);
  const trimmed = views.filter(hasDisclosure);
  return {
    source: latest.source,
    contextTokens: latest.contextTokens,
    degraded:
      latest.source.startsWith('fallback:') ||
      views.some((turn) => turn.contextDegraded === true),
    ...(latest.budgetChars === undefined
      ? {}
      : { budgetChars: latest.budgetChars }),
    totalTurns: views.length,
    largestPromptChars: views.reduce(
      (largest, turn) => Math.max(largest, turn.promptChars),
      0,
    ),
    trimmedTurns: trimmed.length,
    truncatedTurns: views.filter((turn) => turn.truncated === true).length,
    turns: trimmed.slice(-MAX_PROMPT_BUDGET_TURNS),
  };
}
