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
