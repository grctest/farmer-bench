/** Projects the run's bounded memory notebook, archive page and scratchpad for the Info desk. */
import {
  MEMORY_SECTIONS,
  type MemoryArchiveEntry,
  type MemoryState,
  paginateMemoryArchive,
} from '../benchmark.ts';
import type {
  MemoryArchiveDeskView,
  MemoryDeskView,
  MemorySectionDeskView,
  MemoryStampView,
} from '../protocol.ts';

// @lat: [[operator-dashboard#Human sessions and autonomy#Observation and desks]]
const ARCHIVE_PAGE_LIMIT = 20;
const ARCHIVE_VALUE_CHARACTER_LIMIT = 1000;
const SECTION_ENTRY_IDS_SHOWN = 10;
const LEGACY_TEXT_SHOWN = 400;

function stampOf(stamp: {
  readonly yearIndex: number;
  readonly day: number;
}): MemoryStampView {
  return { yearIndex: stamp.yearIndex, day: stamp.day };
}

function entryText(entry: MemoryArchiveEntry): string {
  if (typeof entry.value === 'string') return entry.value;
  return Object.entries(entry.value)
    .map(
      ([key, value]) =>
        `${key}: ${Array.isArray(value) ? value.join(', ') : String(value)}`,
    )
    .join('\n');
}

function archiveValue(entry: MemoryArchiveEntry): {
  readonly value: MemoryArchiveDeskView['value'];
  readonly truncated: boolean;
} {
  if (typeof entry.value === 'string') {
    return entry.value.length <= ARCHIVE_VALUE_CHARACTER_LIMIT
      ? { value: entry.value, truncated: false }
      : {
          value: `${entry.value.slice(0, ARCHIVE_VALUE_CHARACTER_LIMIT)}…`,
          truncated: true,
        };
  }
  const text = entryText(entry);
  return text.length > ARCHIVE_VALUE_CHARACTER_LIMIT
    ? {
        value: `${text.slice(0, ARCHIVE_VALUE_CHARACTER_LIMIT)}…`,
        truncated: true,
      }
    : { value: entry.value, truncated: false };
}

/** Bounded projection of the memory state: sections, one archive page, scratchpad. */
export function memoryDeskView(
  memory: MemoryState | undefined,
): MemoryDeskView {
  const state: MemoryState = memory ?? {
    sections: {},
    scratchpad: '',
    archive: [],
  };
  const archive = state.archive ?? [];
  const page = paginateMemoryArchive(state, 0, ARCHIVE_PAGE_LIMIT);
  const archivedCounts = new Map<string, number>();
  const latestStamps = new Map<string, MemoryStampView>();
  for (const entry of archive) {
    archivedCounts.set(
      entry.section,
      (archivedCounts.get(entry.section) ?? 0) + 1,
    );
    latestStamps.set(entry.section, stampOf(entry.archivedAt));
  }
  const sections: MemorySectionDeskView[] = MEMORY_SECTIONS.map((section) => {
    const entryIds = Object.keys(state.entries?.[section] ?? {}).sort();
    const legacy = state.sections[section] ?? '';
    const latestStamp = latestStamps.get(section);
    return {
      section,
      entryCount: entryIds.length,
      entryIds: entryIds.slice(0, SECTION_ENTRY_IDS_SHOWN),
      legacyChars: legacy.length,
      ...(legacy.length === 0
        ? {}
        : {
            legacyText:
              legacy.length <= LEGACY_TEXT_SHOWN
                ? legacy
                : `${legacy.slice(0, LEGACY_TEXT_SHOWN)}…`,
          }),
      ...(legacy.length <= LEGACY_TEXT_SHOWN ? {} : { legacyTruncated: true }),
      archivedCount: archivedCounts.get(section) ?? 0,
      ...(latestStamp === undefined ? {} : { latestStamp }),
    };
  });
  const scratchpadSnapshot = [...archive]
    .reverse()
    .find(
      (entry) => entry.section === 'notes' && entry.entryId === 'scratchpad',
    );
  return {
    sections,
    archive: page.items.map((entry) => {
      const projected = archiveValue(entry);
      return {
        section: entry.section,
        ...(entry.entryId === undefined ? {} : { entryId: entry.entryId }),
        value: projected.value,
        reason: entry.reason,
        stamp: stampOf(entry.archivedAt),
        truncated: projected.truncated,
      };
    }),
    archiveNextCursor: page.nextCursor,
    archiveTotal: archive.length,
    archiveOverflowCount: page.overflowCount ?? 0,
    scratchpad: state.scratchpad,
    scratchpadChars: state.scratchpad.length,
    ...(scratchpadSnapshot === undefined
      ? {}
      : { scratchpadSnapshot: stampOf(scratchpadSnapshot.archivedAt) }),
    enablingTool: 'get_memory',
    updateTool: 'update_memory',
  };
}
