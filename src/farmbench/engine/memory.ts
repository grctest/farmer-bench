/** Defines the bounded, schema-checked agent memory state stored with a farm run. */
export interface MemoryState {
  readonly sections: Readonly<Record<string, string>>;
  readonly scratchpad: string;
}

export interface MemoryPatch {
  readonly section?: string;
  readonly value?: string;
  readonly deleteSection?: string;
  readonly scratchpad?: string;
}

export type MemoryPatchParseResult =
  | { readonly ok: true; readonly patch: MemoryPatch }
  | {
      readonly ok: false;
      readonly field: string;
      readonly reason: string;
    };

/** Validates the supported atomic patch shape before memory is changed. */
export function parseMemoryPatch(input: unknown): MemoryPatchParseResult {
  if (input === null || typeof input !== 'object' || Array.isArray(input)) {
    return {
      ok: false,
      field: 'patch',
      reason: 'patch must be an object',
    };
  }
  const record = input as Record<string, unknown>;
  const allowedFields = new Set([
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

  const hasSection = Object.hasOwn(record, 'section');
  const hasValue = Object.hasOwn(record, 'value');
  const hasDeleteSection = Object.hasOwn(record, 'deleteSection');
  const hasScratchpad = Object.hasOwn(record, 'scratchpad');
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

  const section = record.section;
  const parsedSection = typeof section === 'string' ? section : undefined;
  if (
    hasSection &&
    (parsedSection === undefined || parsedSection.length === 0)
  ) {
    return {
      ok: false,
      field: 'section',
      reason: 'section must be a non-empty string',
    };
  }
  const value = record.value;
  const parsedValue = typeof value === 'string' ? value : undefined;
  if (hasValue && parsedValue === undefined) {
    return {
      ok: false,
      field: 'value',
      reason: 'value must be a string',
    };
  }
  const deleteSection = record.deleteSection;
  const parsedDeleteSection =
    typeof deleteSection === 'string' ? deleteSection : undefined;
  if (
    hasDeleteSection &&
    (parsedDeleteSection === undefined || parsedDeleteSection.length === 0)
  ) {
    return {
      ok: false,
      field: 'deleteSection',
      reason: 'deleteSection must be a non-empty string',
    };
  }
  const scratchpad = record.scratchpad;
  const parsedScratchpad =
    typeof scratchpad === 'string' ? scratchpad : undefined;
  if (hasScratchpad && parsedScratchpad === undefined) {
    return {
      ok: false,
      field: 'scratchpad',
      reason: 'scratchpad must be a string',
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
): MemoryState {
  const sections = { ...memory.sections };
  if (patch.section !== undefined && patch.value !== undefined) {
    sections[patch.section] = patch.value;
  }
  if (patch.deleteSection !== undefined) {
    delete sections[patch.deleteSection];
  }
  return {
    sections,
    scratchpad: patch.scratchpad ?? memory.scratchpad,
  };
}

/** Creates an empty memory state. */
export function emptyMemory(): MemoryState {
  return { sections: {}, scratchpad: '' };
}

/** Clears within-day notes while retaining cross-day memory sections. */
export function clearScratchpad(memory: MemoryState): MemoryState {
  return memory.scratchpad.length === 0
    ? memory
    : { ...memory, scratchpad: '' };
}

export interface MemoryPage {
  readonly items: readonly { readonly key: string; readonly value: string }[];
  readonly nextCursor: number | null;
}

/** Paginates memory sections without omission or duplication. */
export function paginateMemory(
  memory: MemoryState,
  cursor = 0,
  limit = 10,
): MemoryPage {
  const entries = Object.entries(memory.sections).sort(([a], [b]) =>
    a.localeCompare(b),
  );
  const items = entries.slice(cursor, cursor + limit).map(([key, value]) => ({
    key,
    value,
  }));
  const nextCursor = cursor + limit < entries.length ? cursor + limit : null;
  return { items, nextCursor };
}
