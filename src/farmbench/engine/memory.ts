/** Defines the bounded, schema-checked agent memory state stored with a farm run. */
import { compareCodeUnits } from '../core/canonical.ts';

// @lat: [[agent-memory#Agent memory#Memory sections]]
// @lat: [[engine-support#Engine support utilities#Memory and physics]]
export const MEMORY_SECTIONS = [
  'plans',
  'commitments',
  'hypotheses',
  'watch',
  'beliefs',
  'lessons',
  'notes',
] as const;

/** Named memory section variant used across memory. */
export type MemorySection = (typeof MEMORY_SECTIONS)[number];

const memorySectionSet: ReadonlySet<string> = new Set(MEMORY_SECTIONS);

/** Is memory section. */
export function isMemorySection(value: string): value is MemorySection {
  return memorySectionSet.has(value);
}

/** Maximum number of structured entries retained in one memory section. */
export const MEMORY_SECTION_ENTRY_LIMIT = 50;

/** Maximum number of characters stored in one structured memory entry. */
export const MEMORY_ENTRY_CHARACTER_LIMIT = 2000;

/** Maximum characters retained in one legacy free-text section value. */
export const MEMORY_SECTION_CHARACTER_LIMIT = 4000;

/** Maximum characters retained in the within-day scratchpad. */
export const MEMORY_SCRATCHPAD_CHARACTER_LIMIT = 4000;

// @lat: [[agent-memory#Agent memory#Archival]]
/**
 * Maximum archived values retained per run. Older values are dropped first so
 * the archive remains bounded while pagination and retrieval stay linear.
 */
export const MEMORY_ARCHIVE_ENTRY_LIMIT = 1000;

interface BoundedArchive {
  readonly archive: readonly MemoryArchiveEntry[];
  readonly dropped: number;
}

/** Appends an archive entry, dropping the oldest records once the bound is hit. */
function appendArchiveEntry(
  archive: readonly MemoryArchiveEntry[],
  entry: MemoryArchiveEntry,
): BoundedArchive {
  const appended = [...archive, entry];
  const dropped = Math.max(0, appended.length - MEMORY_ARCHIVE_ENTRY_LIMIT);
  return {
    archive: dropped === 0 ? appended : appended.slice(dropped),
    dropped,
  };
}

/** Memory entry character count. */
function memoryEntryCharacterCount(entry: MemoryEntry): number {
  let total = 0;
  for (const value of Object.values(entry)) {
    if (typeof value === 'string') {
      total += value.length;
    } else if (typeof value === 'number') {
      total += String(value).length;
    } else if (Array.isArray(value)) {
      for (const item of value) {
        if (typeof item === 'string') {
          total += item.length;
        }
      }
    }
  }
  return total;
}

/** Named memory entry value variant used across memory. */
export type MemoryEntryValue = string | number | readonly string[];
/** Named memory entry variant used across memory. */
export type MemoryEntry = Readonly<Record<string, MemoryEntryValue>>;
/** Named memory entry section variant used across memory. */
export type MemoryEntrySection = Readonly<Record<string, MemoryEntry | null>>;
/** Named memory entry patch variant used across memory. */
export type MemoryEntryPatch = Readonly<
  Partial<Record<MemorySection, MemoryEntrySection>>
>;

/** Structured memory state exchanged between memory callers. */
export interface MemoryState {
  readonly sections: Readonly<Record<string, string>>;
  readonly entries?: Readonly<
    Partial<Record<MemorySection, Readonly<Record<string, MemoryEntry>>>>
  >;
  readonly scratchpad: string;
  readonly archive?: readonly MemoryArchiveEntry[];
  /** Number of oldest archived values dropped after the retention bound. */
  readonly archiveOverflowCount?: number;
}

/** Structured memory archive stamp exchanged between memory callers. */
export interface MemoryArchiveStamp {
  readonly yearIndex: number;
  readonly day: number;
}

/** Structured memory archive entry exchanged between memory callers. */
export interface MemoryArchiveEntry {
  readonly section: MemorySection;
  readonly entryId?: string;
  readonly value: string | MemoryEntry;
  readonly archivedAt: MemoryArchiveStamp;
  readonly reason: 'overwritten' | 'deleted';
}

/** Structured memory patch exchanged between memory callers. */
export interface MemoryPatch {
  readonly entries?: MemoryEntryPatch;
  readonly confirmDelete?: boolean;
  readonly section?: MemorySection;
  readonly value?: string;
  readonly deleteSection?: MemorySection;
  readonly scratchpad?: string;
}

/** Named memory patch parse result variant used across memory. */
export type MemoryPatchParseResult =
  | { readonly ok: true; readonly patch: MemoryPatch }
  | {
      readonly ok: false;
      readonly field: string;
      readonly reason: string;
    };

type EntryValidationResult =
  | { readonly ok: true; readonly entry: MemoryEntry }
  | {
      readonly ok: false;
      readonly field: string;
      readonly reason: string;
    };

type EntryPatchValidationResult =
  | { readonly ok: true; readonly patch: MemoryEntryPatch }
  | {
      readonly ok: false;
      readonly field: string;
      readonly reason: string;
    };

const memoryEntryFields: Readonly<
  Record<
    MemorySection,
    {
      readonly required: readonly string[];
      readonly optional: readonly string[];
    }
  >
> = {
  plans: { required: ['text'], optional: ['due_day', 'refs'] },
  commitments: {
    required: ['what', 'due_day'],
    optional: ['counterparty', 'refs'],
  },
  hypotheses: {
    required: ['claim', 'evidence', 'status'],
    optional: ['check_by'],
  },
  watch: { required: ['what', 'trigger'], optional: ['check_by'] },
  beliefs: { required: ['value', 'as_of_day'], optional: ['basis'] },
  lessons: { required: ['text'], optional: ['source_day'] },
  notes: { required: ['text'], optional: [] },
};

/** Is record. */
function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

/** Is positive safe integer. */
function isPositiveSafeInteger(value: unknown): value is number {
  return typeof value === 'number' && Number.isSafeInteger(value) && value > 0;
}

/** Is string array. */
function isStringArray(value: unknown): value is readonly string[] {
  return (
    Array.isArray(value) &&
    value.every((item) => typeof item === 'string' && item.length > 0)
  );
}

/** Is valid entry field. */
function isValidEntryField(
  section: MemorySection,
  field: string,
  value: unknown,
): value is MemoryEntryValue {
  if (field === 'refs') {
    return isStringArray(value);
  }
  if (['due_day', 'check_by', 'as_of_day', 'source_day'].includes(field)) {
    return isPositiveSafeInteger(value);
  }
  if (field === 'status') {
    return value === 'open' || value === 'supported' || value === 'refuted';
  }
  if (field === 'value' && section === 'beliefs') {
    return (
      (typeof value === 'string' && value.length > 0) ||
      (typeof value === 'number' && Number.isFinite(value))
    );
  }
  return typeof value === 'string' && value.length > 0;
}

/** Parse memory entry. */
function parseMemoryEntry(
  section: MemorySection,
  input: unknown,
): EntryValidationResult {
  if (!isRecord(input)) {
    return {
      ok: false,
      field: 'entry',
      reason: 'entry must be an object',
    };
  }

  const schema = memoryEntryFields[section];
  const allowedFields = new Set([...schema.required, ...schema.optional]);
  const unknownField = Object.keys(input).find(
    (field) => !allowedFields.has(field),
  );
  if (unknownField !== undefined) {
    return {
      ok: false,
      field: unknownField,
      reason: 'field is not supported for this section',
    };
  }

  for (const field of schema.required) {
    if (!Object.hasOwn(input, field)) {
      return {
        ok: false,
        field,
        reason: 'required field is missing',
      };
    }
  }

  const entry: Record<string, MemoryEntryValue> = {};
  for (const [field, value] of Object.entries(input)) {
    if (!isValidEntryField(section, field, value)) {
      return {
        ok: false,
        field,
        reason: 'field value does not match the section schema',
      };
    }
    entry[field] = value;
  }
  if (memoryEntryCharacterCount(entry) > MEMORY_ENTRY_CHARACTER_LIMIT) {
    return {
      ok: false,
      field: 'entry',
      reason: 'entry exceeds the character limit',
    };
  }
  return { ok: true, entry };
}

/** Parse memory entry patch. */
function parseMemoryEntryPatch(input: unknown): EntryPatchValidationResult {
  if (!isRecord(input)) {
    return {
      ok: false,
      field: 'patch',
      reason: 'patch must be an object',
    };
  }
  const sections = Object.entries(input);
  if (sections.length === 0) {
    return {
      ok: false,
      field: 'patch',
      reason: 'patch must contain at least one section',
    };
  }

  const parsedPatch: Partial<
    Record<MemorySection, Readonly<Record<string, MemoryEntry | null>>>
  > = {};
  for (const [sectionName, sectionInput] of sections) {
    if (!isMemorySection(sectionName)) {
      return {
        ok: false,
        field: sectionName,
        reason: 'section is not supported',
      };
    }
    if (!isRecord(sectionInput)) {
      return {
        ok: false,
        field: sectionName,
        reason: 'section patch must be an object',
      };
    }
    const entries: Array<[string, MemoryEntry | null]> = [];
    for (const [entryId, entryInput] of Object.entries(sectionInput)) {
      if (entryId.length === 0) {
        return {
          ok: false,
          field: `${sectionName}.entry_id`,
          reason: 'entry id must be a non-empty string',
        };
      }
      if (entryInput === null) {
        entries.push([entryId, null]);
        continue;
      }
      const parsedEntry = parseMemoryEntry(sectionName, entryInput);
      if (!parsedEntry.ok) {
        return {
          ok: false,
          field: `${sectionName}.${entryId}.${parsedEntry.field}`,
          reason: parsedEntry.reason,
        };
      }
      entries.push([entryId, parsedEntry.entry]);
    }
    if (entries.length === 0) {
      return {
        ok: false,
        field: sectionName,
        reason: 'section patch must contain at least one entry',
      };
    }
    parsedPatch[sectionName] = Object.fromEntries(entries);
  }
  return { ok: true, patch: parsedPatch };
}

// @lat: [[agent-memory#Agent memory#Updates and patches]]
/** Validates the supported atomic patch shape before memory is changed. */
export function parseMemoryPatch(input: unknown): MemoryPatchParseResult {
  if (!isRecord(input)) {
    return {
      ok: false,
      field: 'patch',
      reason: 'patch must be an object',
    };
  }
  const record = input;
  const allowedFields = new Set([
    'patch',
    'confirm_delete',
    'section',
    'value',
    'deleteSection',
    'scratchpad',
  ]);
  const unknownField = Object.keys(record).find(
    (field) => !allowedFields.has(field),
  );
  if (unknownField !== undefined) {
    return {
      ok: false,
      field: unknownField,
      reason: 'field is not supported',
    };
  }

  const hasStructuredPatch = Object.hasOwn(record, 'patch');
  const hasConfirmDelete = Object.hasOwn(record, 'confirm_delete');
  if (hasStructuredPatch) {
    const conflictingField = [
      'section',
      'value',
      'deleteSection',
      'scratchpad',
    ].find((field) => Object.hasOwn(record, field));
    if (conflictingField !== undefined) {
      return {
        ok: false,
        field: conflictingField,
        reason: 'structured patches cannot be combined with legacy fields',
      };
    }
    const confirmDelete = record['confirm_delete'];
    if (hasConfirmDelete && typeof confirmDelete !== 'boolean') {
      return {
        ok: false,
        field: 'confirm_delete',
        reason: 'confirm_delete must be a boolean',
      };
    }
    const parsedEntries = parseMemoryEntryPatch(record['patch']);
    if (!parsedEntries.ok) {
      return parsedEntries;
    }
    return {
      ok: true,
      patch: {
        entries: parsedEntries.patch,
        confirmDelete: confirmDelete === true,
      },
    };
  }
  if (hasConfirmDelete) {
    return {
      ok: false,
      field: 'confirm_delete',
      reason: 'confirm_delete requires a structured patch',
    };
  }

  const hasSection = Object.hasOwn(record, 'section');
  const hasValue = Object.hasOwn(record, 'value');
  const hasDeleteSection = Object.hasOwn(record, 'deleteSection');
  const hasScratchpad = Object.hasOwn(record, 'scratchpad');
  if (hasScratchpad && (hasSection || hasValue || hasDeleteSection)) {
    return {
      ok: false,
      field: 'scratchpad',
      reason: 'scratchpad cannot be combined with section updates or deletion',
    };
  }
  if (hasSection !== hasValue) {
    return {
      ok: false,
      field: hasSection ? 'value' : 'section',
      reason: 'section and value must be supplied together',
    };
  }
  if (hasSection && hasDeleteSection) {
    return {
      ok: false,
      field: 'deleteSection',
      reason: 'section updates and deletion cannot be combined',
    };
  }
  if (!hasSection && !hasDeleteSection && !hasScratchpad) {
    return {
      ok: false,
      field: 'patch',
      reason: 'patch must contain an update, deletion, or scratchpad value',
    };
  }

  const section = record['section'];
  const parsedSection =
    typeof section === 'string' && isMemorySection(section)
      ? section
      : undefined;
  if (hasSection && parsedSection === undefined) {
    return {
      ok: false,
      field: 'section',
      reason:
        typeof section === 'string' && section.length === 0
          ? 'section must be a non-empty string'
          : 'section is not supported',
    };
  }
  const value = record['value'];
  const parsedValue = typeof value === 'string' ? value : undefined;
  if (hasValue && parsedValue === undefined) {
    return {
      ok: false,
      field: 'value',
      reason: 'value must be a string',
    };
  }
  if (
    parsedValue !== undefined &&
    parsedValue.length > MEMORY_SECTION_CHARACTER_LIMIT
  ) {
    return {
      ok: false,
      field: 'value',
      reason: `value exceeds the ${MEMORY_SECTION_CHARACTER_LIMIT} character limit`,
    };
  }
  const deleteSection = record['deleteSection'];
  const parsedDeleteSection =
    typeof deleteSection === 'string' && isMemorySection(deleteSection)
      ? deleteSection
      : undefined;
  if (hasDeleteSection && parsedDeleteSection === undefined) {
    return {
      ok: false,
      field: 'deleteSection',
      reason:
        typeof deleteSection === 'string' && deleteSection.length === 0
          ? 'deleteSection must be a non-empty string'
          : 'deleteSection is not supported',
    };
  }
  const scratchpad = record['scratchpad'];
  const parsedScratchpad =
    typeof scratchpad === 'string' ? scratchpad : undefined;
  if (hasScratchpad && parsedScratchpad === undefined) {
    return {
      ok: false,
      field: 'scratchpad',
      reason: 'scratchpad must be a string',
    };
  }
  if (
    parsedScratchpad !== undefined &&
    parsedScratchpad.length > MEMORY_SCRATCHPAD_CHARACTER_LIMIT
  ) {
    return {
      ok: false,
      field: 'scratchpad',
      reason: `scratchpad exceeds the ${MEMORY_SCRATCHPAD_CHARACTER_LIMIT} character limit`,
    };
  }

  return {
    ok: true,
    patch: {
      ...(parsedSection !== undefined && parsedValue !== undefined
        ? { section: parsedSection, value: parsedValue }
        : {}),
      ...(parsedDeleteSection === undefined
        ? {}
        : { deleteSection: parsedDeleteSection }),
      ...(parsedScratchpad === undefined
        ? {}
        : { scratchpad: parsedScratchpad }),
    },
  };
}

/** Applies a validated memory delta patch. */
export function applyMemoryPatch(
  memory: MemoryState,
  patch: MemoryPatch,
  archivedAt: MemoryArchiveStamp,
): MemoryState {
  const sections = { ...memory.sections };
  let archive = [...(memory.archive ?? [])];
  let dropped = 0;
  const archiveValue = (entry: MemoryArchiveEntry) => {
    const bounded = appendArchiveEntry(archive, entry);
    archive = [...bounded.archive];
    dropped += bounded.dropped;
  };
  const entries: Partial<
    Record<MemorySection, Readonly<Record<string, MemoryEntry>>>
  > = { ...memory.entries };
  if (patch.section !== undefined && patch.value !== undefined) {
    const previousValue = sections[patch.section];
    if (previousValue !== undefined && previousValue !== patch.value) {
      archiveValue({
        section: patch.section,
        value: previousValue,
        archivedAt,
        reason: 'overwritten',
      });
    }
    sections[patch.section] = patch.value;
  }
  if (patch.deleteSection !== undefined) {
    const previousValue = sections[patch.deleteSection];
    if (previousValue !== undefined) {
      archiveValue({
        section: patch.deleteSection,
        value: previousValue,
        archivedAt,
        reason: 'deleted',
      });
    }
    delete sections[patch.deleteSection];
  }
  if (patch.entries !== undefined) {
    for (const section of MEMORY_SECTIONS) {
      const updates = patch.entries[section];
      if (updates === undefined) {
        continue;
      }
      const sectionEntries = { ...(entries[section] ?? {}) };
      for (const [entryId, entry] of Object.entries(updates)) {
        const previousEntry = Object.hasOwn(sectionEntries, entryId)
          ? sectionEntries[entryId]
          : undefined;
        if (entry === null) {
          if (previousEntry !== undefined) {
            archiveValue({
              section,
              entryId,
              value: previousEntry,
              archivedAt,
              reason: 'deleted',
            });
          }
          delete sectionEntries[entryId];
          continue;
        }
        if (
          previousEntry !== undefined &&
          JSON.stringify(previousEntry) !== JSON.stringify(entry)
        ) {
          archiveValue({
            section,
            entryId,
            value: previousEntry,
            archivedAt,
            reason: 'overwritten',
          });
        }
        Object.defineProperty(sectionEntries, entryId, {
          value: entry,
          enumerable: true,
          configurable: true,
          writable: true,
        });
      }
      entries[section] = sectionEntries;
    }
  }
  const overflow = (memory.archiveOverflowCount ?? 0) + dropped;
  return {
    sections,
    ...(memory.entries === undefined && patch.entries === undefined
      ? {}
      : { entries }),
    scratchpad: patch.scratchpad ?? memory.scratchpad,
    archive,
    ...(overflow === 0 ? {} : { archiveOverflowCount: overflow }),
  };
}

/** Creates an empty memory state. */
export function emptyMemory(): MemoryState {
  return { sections: {}, scratchpad: '', archive: [] };
}

// @lat: [[agent-memory#Agent memory#Scratchpad lifecycle]]
/** Clears within-day notes while retaining cross-day memory sections. */
export function clearScratchpad(
  memory: MemoryState,
  archivedAt?: MemoryArchiveStamp,
): MemoryState {
  if (memory.scratchpad.length === 0) {
    return memory;
  }
  let archive = memory.archive;
  let dropped = 0;
  if (archivedAt !== undefined) {
    const bounded = appendArchiveEntry(memory.archive ?? [], {
      section: 'notes' as MemorySection,
      entryId: 'scratchpad',
      value: memory.scratchpad,
      archivedAt,
      reason: 'deleted' as const,
    });
    archive = bounded.archive;
    dropped = bounded.dropped;
  }
  const overflow = (memory.archiveOverflowCount ?? 0) + dropped;
  return {
    ...memory,
    scratchpad: '',
    ...(archive === memory.archive ? {} : { archive }),
    ...(overflow === 0 ? {} : { archiveOverflowCount: overflow }),
  };
}

/** Structured memory page exchanged between memory callers. */
export interface MemoryPage {
  readonly items: readonly { readonly key: string; readonly value: string }[];
  readonly nextCursor: number | null;
}

/** Structured memory entry page exchanged between memory callers. */
export interface MemoryEntryPage {
  readonly items: readonly {
    readonly entryId: string;
    readonly entry: MemoryEntry;
  }[];
  readonly nextCursor: number | null;
  readonly legacyValue?: string;
}

/** Structured memory archive page exchanged between memory callers. */
export interface MemoryArchivePage {
  readonly items: readonly MemoryArchiveEntry[];
  readonly nextCursor: number | null;
  readonly overflowCount?: number;
}

/** Paginates memory sections without omission or duplication. */
export function paginateMemory(
  memory: MemoryState,
  cursor = 0,
  limit = 10,
): MemoryPage {
  const entries = Object.entries(memory.sections).sort(([a], [b]) =>
    compareCodeUnits(a, b),
  );
  const items = entries.slice(cursor, cursor + limit).map(([key, value]) => ({
    key,
    value,
  }));
  const nextCursor = cursor + limit < entries.length ? cursor + limit : null;
  return { items, nextCursor };
}

/** Paginates structured entries in one section without omission or duplication. */
export function paginateMemoryEntries(
  memory: MemoryState,
  section: MemorySection,
  cursor = 0,
  limit = 10,
  entryId?: string,
): MemoryEntryPage {
  const entries = Object.entries(memory.entries?.[section] ?? {}).sort(
    ([left], [right]) => compareCodeUnits(left, right),
  );
  const filtered =
    entryId === undefined ? entries : entries.filter(([id]) => id === entryId);
  const items = filtered
    .slice(cursor, cursor + limit)
    .map(([id, entry]) => ({ entryId: id, entry }));
  const nextCursor = cursor + limit < filtered.length ? cursor + limit : null;
  const legacyValue =
    entryId === undefined ? memory.sections[section] : undefined;
  return {
    items,
    nextCursor,
    ...(legacyValue === undefined ? {} : { legacyValue }),
  };
}

/** Paginates archived memory values in their append-only history order. */
export function paginateMemoryArchive(
  memory: MemoryState,
  cursor = 0,
  limit = 10,
  section?: MemorySection,
  entryId?: string,
): MemoryArchivePage {
  const entries = (memory.archive ?? []).filter(
    (entry) =>
      (section === undefined || entry.section === section) &&
      (entryId === undefined || entry.entryId === entryId),
  );
  const items = entries.slice(cursor, cursor + limit);
  const nextCursor = cursor + limit < entries.length ? cursor + limit : null;
  return {
    items,
    nextCursor,
    ...(memory.archiveOverflowCount === undefined
      ? {}
      : { overflowCount: memory.archiveOverflowCount }),
  };
}

interface MemoryReminder {
  readonly section: 'commitments' | 'watch' | 'hypotheses';
  readonly entryId: string;
  readonly kind: 'due' | 'trigger' | 'check';
  readonly day: number | null;
  readonly text: string;
}

interface MemoryRecallHit {
  readonly section: MemorySection;
  readonly entryId: string;
  readonly entry: MemoryEntry;
  readonly matchedRefs: readonly string[];
}

const MEMORY_REMINDER_LIMIT = 20;

function entryText(entry: MemoryEntry, field: string): string | undefined {
  const value = entry[field];
  return typeof value === 'string' ? value : undefined;
}

function entryDay(entry: MemoryEntry, field: string): number | undefined {
  const value = entry[field];
  return typeof value === 'number' && Number.isSafeInteger(value)
    ? value
    : undefined;
}

function reminderSectionOrder(section: MemoryReminder['section']): number {
  if (section === 'commitments') return 0;
  if (section === 'watch') return 1;
  return 2;
}

export function memoryReminderView(
  memory: MemoryState,
): readonly MemoryReminder[] {
  const reminders: MemoryReminder[] = [];
  for (const [entryId, entry] of Object.entries(
    memory.entries?.commitments ?? {},
  )) {
    const day = entryDay(entry, 'due_day');
    const text = entryText(entry, 'what');
    if (day === undefined || text === undefined) continue;
    reminders.push({ section: 'commitments', entryId, kind: 'due', day, text });
  }
  for (const [entryId, entry] of Object.entries(memory.entries?.watch ?? {})) {
    const text = entryText(entry, 'trigger');
    if (text === undefined) continue;
    reminders.push({
      section: 'watch',
      entryId,
      kind: 'trigger',
      day: entryDay(entry, 'check_by') ?? null,
      text,
    });
  }
  for (const [entryId, entry] of Object.entries(
    memory.entries?.hypotheses ?? {},
  )) {
    const day = entryDay(entry, 'check_by');
    const text = entryText(entry, 'claim');
    if (day === undefined || text === undefined) continue;
    reminders.push({
      section: 'hypotheses',
      entryId,
      kind: 'check',
      day,
      text,
    });
  }
  reminders.sort((left, right) => {
    if (left.day !== right.day) {
      if (left.day === null) return 1;
      if (right.day === null) return -1;
      return left.day - right.day;
    }
    const bySection =
      reminderSectionOrder(left.section) - reminderSectionOrder(right.section);
    if (bySection !== 0) return bySection;
    const byId = compareCodeUnits(left.entryId, right.entryId);
    return byId === 0 ? compareCodeUnits(left.text, right.text) : byId;
  });
  return reminders.slice(0, MEMORY_REMINDER_LIMIT);
}

export function recallByRefs(
  memory: MemoryState,
  refs: readonly string[],
): readonly MemoryRecallHit[] {
  const wanted = new Set(refs);
  const sectionIndex = new Map(
    MEMORY_SECTIONS.map((section, index) => [section, index] as const),
  );
  const hits: MemoryRecallHit[] = [];
  for (const section of MEMORY_SECTIONS) {
    for (const [entryId, entry] of Object.entries(
      memory.entries?.[section] ?? {},
    )) {
      const value = entry['refs'];
      if (value === undefined || typeof value !== 'object') continue;
      const matched = [...new Set(value.filter((ref) => wanted.has(ref)))].sort(
        compareCodeUnits,
      );
      if (matched.length === 0) continue;
      hits.push({ section, entryId, entry, matchedRefs: matched });
    }
  }
  hits.sort((left, right) => {
    const bySection =
      (sectionIndex.get(left.section) ?? 0) -
      (sectionIndex.get(right.section) ?? 0);
    return bySection === 0
      ? compareCodeUnits(left.entryId, right.entryId)
      : bySection;
  });
  return hits;
}
