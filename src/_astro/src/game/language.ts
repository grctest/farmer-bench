export type JournalCategory = 'crops' | 'animals' | 'money' | 'other';

const CODE_TEXT: Record<string, string> = {
  OK: 'Done.',
  QUEUED: 'Queued for later.',
  PARTIAL_FILL: 'Partially filled.',
  VALIDATION_ERROR: 'Some values were not accepted.',
  INSUFFICIENT_FUNDS: 'Not enough cash.',
  INSUFFICIENT_CASH: 'Not enough cash.',
  NOT_FOUND: 'That record was not found.',
  UNKNOWN_ID: 'That id was not recognized.',
  UNKNOWN_MACHINE: 'That machine was not found.',
  UNKNOWN_SPECIES: 'That species was not recognized.',
  UNKNOWN_TOOL: 'That action is not available.',
  PHASE_ADVANCEMENT_NOT_FINAL: 'Advancing the phase must be the last action.',
  BATCH_TOO_LARGE: 'Too many actions in one batch.',
  ROUND_BUDGET_EXHAUSTED: 'No actions left this phase.',
  ROUND_BUDGET_LOW: 'One action remains this phase.',
  HARNESS_ERROR: 'The farm hit an internal error.',
  INVALID_BATCH: 'The batch was not accepted.',
  HOUSING_CAP_EXCEEDED: 'Housing is full.',
  BATCH_BELOW_MINIMUM: 'That is below the minimum group size.',
  MACHINE_AT_FULL_CONDITION: 'That machine is already in good condition.',
  REPAIR_ALREADY_PENDING: 'A repair is already in progress.',
  WITHDRAWAL_ACTIVE: 'A treatment withdrawal blocks this sale.',
  COHORT_MIXED_WITHDRAWAL: 'Some animals in the group are still in withdrawal.',
  NO_CREW: 'No crew is available.',
  NOT_IN_REFLECTION: 'That action is not allowed right now.',
  USE_APIARY_TOOL: 'Use the apiary tools for bees.',
};

export function explainCode(code: string | undefined): string {
  if (code === undefined) return 'Done.';
  const known = CODE_TEXT[code];
  if (known !== undefined) return known;
  const words = code.replace(/_/g, ' ').toLowerCase();
  return `${words.charAt(0).toUpperCase()}${words.slice(1)}.`;
}

export function toolCategory(tool: string): JournalCategory {
  const name = tool.toLowerCase();
  if (
    /(crop|field|plant|harvest|spray|fertil|soil|irrigat|pasture|lime|amendment|tillage|scout)/.test(
      name,
    )
  ) {
    return 'crops';
  }
  if (
    /(livestock|herd|animal|dairy|bees|apiary|breed|feed|water|treat|vet|housing|quarantine|diagnostic)/.test(
      name,
    )
  ) {
    return 'animals';
  }
  if (
    /(market|sell|buy|price|financ|loan|ledger|tax|contract|elevator|input|rent|lease|insurance)/.test(
      name,
    )
  ) {
    return 'money';
  }
  return 'other';
}

export interface JournalEntry {
  readonly id: string;
  readonly at: string;
  readonly day: number;
  readonly phase: string;
  readonly title: string;
  readonly code: string;
  readonly lines: readonly string[];
  readonly category: JournalCategory;
  readonly calls?: string;
}

const JOURNAL_LIMIT = 100;

function storageKey(sessionId: string): string {
  return `farmbench:game:journal:${sessionId}`;
}

function parseEntry(value: unknown): JournalEntry | undefined {
  if (typeof value !== 'object' || value === null) return undefined;
  const record = value as Record<string, unknown>;
  if (
    typeof record['id'] !== 'string' ||
    typeof record['at'] !== 'string' ||
    typeof record['day'] !== 'number' ||
    typeof record['phase'] !== 'string' ||
    typeof record['title'] !== 'string' ||
    typeof record['code'] !== 'string' ||
    !Array.isArray(record['lines']) ||
    (record['category'] !== 'crops' &&
      record['category'] !== 'animals' &&
      record['category'] !== 'money' &&
      record['category'] !== 'other')
  ) {
    return undefined;
  }
  return {
    id: record['id'],
    at: record['at'],
    day: record['day'],
    phase: record['phase'],
    title: record['title'],
    code: record['code'],
    lines: record['lines'].filter(
      (line): line is string => typeof line === 'string',
    ),
    category: record['category'],
    ...(typeof record['calls'] === 'string' ? { calls: record['calls'] } : {}),
  };
}

export function readJournal(sessionId: string): JournalEntry[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(storageKey(sessionId));
    if (raw === null) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .map(parseEntry)
      .filter((entry): entry is JournalEntry => entry !== undefined);
  } catch {
    return [];
  }
}

export function appendJournal(
  sessionId: string,
  entry: Omit<JournalEntry, 'id' | 'at'>,
): JournalEntry[] {
  const next: JournalEntry = {
    ...entry,
    id: `${Date.now()}-${Math.random().toString(16).slice(2)}`,
    at: new Date().toISOString(),
  };
  const entries = [next, ...readJournal(sessionId)].slice(0, JOURNAL_LIMIT);
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(
        storageKey(sessionId),
        JSON.stringify(entries),
      );
    } catch {
      // journal persistence is a convenience; storage failure is non-fatal
    }
  }
  return entries;
}
