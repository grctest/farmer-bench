/** Defines agent tools for reading and updating the run's bounded memory store. */

import type { MemorySection, MemoryState } from '../../engine/memory.ts';
import {
  applyMemoryPatch,
  emptyMemory,
  isMemorySection,
  paginateMemory,
  paginateMemoryArchive,
  parseMemoryPatch,
} from '../../engine/memory.ts';
import type { OrderedToolDefinition } from '../registry-types.ts';

type MemoryReadQuery =
  | {
      readonly ok: true;
      readonly paginated: boolean;
      readonly archive: boolean;
      readonly section?: MemorySection;
      readonly cursor: number;
      readonly limit: number;
    }
  | {
      readonly ok: false;
      readonly field: string;
      readonly reason: string;
    };

function parseMemoryReadQuery(input: unknown): MemoryReadQuery {
  if (input === undefined) {
    return {
      ok: true,
      paginated: false,
      archive: false,
      cursor: 0,
      limit: 10,
    };
  }
  if (input === null || typeof input !== 'object' || Array.isArray(input)) {
    return {
      ok: false,
      field: 'query',
      reason: 'query must be an object',
    };
  }

  const record = input as Record<string, unknown>;
  const allowedFields = new Set(['section', 'archive', 'cursor', 'limit']);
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
  if (Object.keys(record).length === 0) {
    return {
      ok: true,
      paginated: false,
      archive: false,
      cursor: 0,
      limit: 10,
    };
  }

  const hasSection = Object.hasOwn(record, 'section');
  const section = record.section;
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

  const hasArchive = Object.hasOwn(record, 'archive');
  const archive = hasArchive ? record.archive : false;
  if (typeof archive !== 'boolean') {
    return {
      ok: false,
      field: 'archive',
      reason: 'archive must be a boolean',
    };
  }

  const hasCursor = Object.hasOwn(record, 'cursor');
  const cursor = hasCursor ? record.cursor : 0;
  if (
    typeof cursor !== 'number' ||
    !Number.isSafeInteger(cursor) ||
    cursor < 0
  ) {
    return {
      ok: false,
      field: 'cursor',
      reason: 'cursor must be a non-negative safe integer',
    };
  }

  const hasLimit = Object.hasOwn(record, 'limit');
  const limit = hasLimit ? record.limit : 10;
  if (
    typeof limit !== 'number' ||
    !Number.isSafeInteger(limit) ||
    limit <= 0 ||
    !Number.isSafeInteger(cursor + limit)
  ) {
    return {
      ok: false,
      field: 'limit',
      reason: 'limit must be a positive safe integer',
    };
  }

  return {
    ok: true,
    paginated: true,
    archive,
    ...(hasSection && parsedSection !== undefined
      ? { section: parsedSection }
      : {}),
    cursor,
    limit,
  };
}

function readMemory(
  memory: MemoryState,
  query: Extract<MemoryReadQuery, { readonly ok: true }>,
): unknown {
  if (!query.paginated) {
    return memory;
  }
  if (query.archive) {
    return paginateMemoryArchive(
      memory,
      query.cursor,
      query.limit,
      query.section,
    );
  }
  let selectedMemory = memory;
  if (query.section !== undefined) {
    const value = memory.sections[query.section];
    selectedMemory = {
      ...memory,
      sections: value === undefined ? {} : { [query.section]: value },
    };
  }
  return paginateMemory(selectedMemory, query.cursor, query.limit);
}

export const memoryToolEntries: readonly OrderedToolDefinition[] = [
  {
    order: 7,
    tool: {
      name: 'get_memory',
      domain: 'memory',
      action: 'get',
      phase: '*',
      description:
        'Return memory, section pages, or paginated archived values.',
      invoke: (state, args) => {
        const query = parseMemoryReadQuery(args);
        if (!query.ok) {
          return {
            state,
            code: 'MEMORY_SCHEMA_VIOLATION',
            data: { field: query.field, reason: query.reason },
          };
        }
        return {
          state,
          code: 'OK',
          data: readMemory(state.memory ?? emptyMemory(), query),
        };
      },
    },
  },
  {
    order: 77,
    tool: {
      name: 'update_memory',
      domain: 'memory',
      action: 'patch',
      phase: '*',
      description: 'Apply a validated memory delta patch.',
      invoke: (state, args) => {
        const parsed = parseMemoryPatch(args);
        if (!parsed.ok) {
          return {
            state,
            code: 'MEMORY_SCHEMA_VIOLATION',
            data: { field: parsed.field, reason: parsed.reason },
          };
        }
        const memory = state.memory ?? emptyMemory();
        const nextMemory = applyMemoryPatch(memory, parsed.patch, {
          yearIndex: state.clock.yearIndex,
          day: state.clock.day,
        });
        return {
          state: { ...state, memory: nextMemory },
          code: 'OK',
          data: nextMemory,
        };
      },
    },
  },
];
