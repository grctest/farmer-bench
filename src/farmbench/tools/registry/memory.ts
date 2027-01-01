/** Defines agent tools for reading and updating the run's bounded memory store. */

import type {
  MemoryEntryPatch,
  MemorySection,
  MemoryState,
} from '../../engine/memory.ts';
import {
  applyMemoryPatch,
  emptyMemory,
  isMemorySection,
  MEMORY_ARCHIVE_ENTRY_LIMIT,
  MEMORY_ENTRY_CHARACTER_LIMIT,
  MEMORY_SCRATCHPAD_CHARACTER_LIMIT,
  MEMORY_SECTION_CHARACTER_LIMIT,
  MEMORY_SECTION_ENTRY_LIMIT,
  MEMORY_SECTIONS,
  memoryReminderView,
  paginateMemory,
  paginateMemoryArchive,
  paginateMemoryEntries,
  parseMemoryPatch,
  recallByRefs,
} from '../../engine/memory.ts';
import type { FarmState } from '../../engine/state/types.ts';
import type { OrderedToolDefinition } from '../registry-types.ts';

interface MemoryReferenceIndex {
  readonly knownIds: ReadonlySet<string>;
  readonly openIds: ReadonlySet<string>;
}

/** Memory reference index. */
function memoryReferenceIndex(state: FarmState): MemoryReferenceIndex {
  const knownIds = new Set<string>();
  const openIds = new Set<string>();
  const add = (id: string | undefined, isOpen = true) => {
    if (id !== undefined && id.length > 0) {
      knownIds.add(id);
      if (isOpen) {
        openIds.add(id);
      }
    }
  };

  for (const field of state.fields) {
    add(field.id);
    for (const zone of field.zones ?? []) add(zone.id);
  }
  for (const worker of state.labour?.workers ?? []) {
    add(worker.id, worker.employed);
  }
  for (const loan of state.finance.termLoans ?? []) {
    add(loan.id, loan.balanceCents > 0);
  }
  for (const scheduled of state.scheduled) add(scheduled.id);
  for (const notice of state.notices) add(notice.id);
  for (const event of state.events) add(event.id);
  for (const neighbour of state.neighbours ?? []) add(neighbour.id);
  for (const rule of state.automation?.rules ?? []) add(rule.id);
  for (const asset of state.extendedSystems?.automationAssets?.assets ?? []) {
    add(asset.id);
  }
  for (const workOrder of state.workOrders) {
    add(
      workOrder.id,
      workOrder.status !== 'complete' && workOrder.status !== 'cancelled',
    );
  }
  for (const contract of state.market?.contracts ?? []) {
    add(
      contract.id,
      contract.status === 'open' || contract.status === 'pending_payment',
    );
  }
  for (const contract of state.apiaryContracts ?? []) {
    add(contract.id, contract.status === 'accepted');
  }
  for (const agreement of state.leases?.agreements ?? []) {
    add(agreement.leaseId, !agreement.terminated);
  }
  for (const policy of state.insurance?.policies ?? []) {
    add(policy.policyId);
  }
  for (const parcel of state.land.parcels) add(parcel.parcelId);
  for (const machine of state.machinery.machines) {
    add(machine.machineId);
    add(machine.equipmentId);
  }
  for (const structure of state.structures) add(structure.id);
  for (const lot of state.inventory) add(lot.id);
  for (const herd of state.livestock) add(herd.id);
  for (const colony of state.apiary) add(colony.colony.id);

  return { knownIds, openIds };
}

/** Unknown memory references. */
function unknownMemoryReferences(
  entries: MemoryEntryPatch,
  knownIds: ReadonlySet<string>,
): readonly {
  readonly section: MemorySection;
  readonly entryId: string;
  readonly id: string;
}[] {
  const unknown: Array<{
    section: MemorySection;
    entryId: string;
    id: string;
  }> = [];
  for (const section of MEMORY_SECTIONS) {
    for (const [entryId, entry] of Object.entries(entries[section] ?? {})) {
      if (entry === null || !Array.isArray(entry['refs'])) {
        continue;
      }
      for (const id of entry['refs']) {
        if (typeof id === 'string' && !knownIds.has(id)) {
          unknown.push({ section, entryId, id });
        }
      }
    }
  }
  return unknown;
}

type MemoryReadQuery =
  | {
      readonly ok: true;
      readonly paginated: boolean;
      readonly archive: boolean;
      readonly section?: MemorySection;
      readonly entryId?: string;
      readonly cursor: number;
      readonly limit: number;
    }
  | {
      readonly ok: false;
      readonly field: string;
      readonly reason: string;
    };

/** Parse memory read query. */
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
  const allowedFields = new Set([
    'section',
    'entry_id',
    'archive',
    'cursor',
    'limit',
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

  const hasEntryId = Object.hasOwn(record, 'entry_id');
  const entryId = record['entry_id'];
  if (hasEntryId && (typeof entryId !== 'string' || entryId.length === 0)) {
    return {
      ok: false,
      field: 'entry_id',
      reason: 'entry_id must be a non-empty string',
    };
  }
  if (hasEntryId && parsedSection === undefined) {
    return {
      ok: false,
      field: 'entry_id',
      reason: 'entry_id requires a section',
    };
  }

  const hasArchive = Object.hasOwn(record, 'archive');
  const archive = hasArchive ? record['archive'] : false;
  if (typeof archive !== 'boolean') {
    return {
      ok: false,
      field: 'archive',
      reason: 'archive must be a boolean',
    };
  }

  const hasCursor = Object.hasOwn(record, 'cursor');
  const cursor = hasCursor ? record['cursor'] : 0;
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
  const limit = hasLimit ? record['limit'] : 10;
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
    ...(hasEntryId && typeof entryId === 'string' ? { entryId } : {}),
    cursor,
    limit,
  };
}

function isStringArrayArg(value: unknown): value is readonly string[] {
  return (
    Array.isArray(value) &&
    value.every((item) => typeof item === 'string' && item.length > 0)
  );
}

type MemoryRecallQuery =
  | { readonly ok: true; readonly refs: readonly string[] }
  | { readonly ok: false; readonly field: string; readonly reason: string };

function parseMemoryRecallQuery(input: unknown): MemoryRecallQuery {
  const record =
    input !== null && typeof input === 'object' && !Array.isArray(input)
      ? (input as Record<string, unknown>)
      : {};
  const unknownField = Object.keys(record).find(
    (field) => field !== 'action' && field !== 'refs',
  );
  if (unknownField !== undefined) {
    return {
      ok: false,
      field: unknownField,
      reason: 'field is not supported',
    };
  }
  const refs = record['refs'];
  if (!isStringArrayArg(refs) || refs.length === 0) {
    return {
      ok: false,
      field: 'refs',
      reason: 'refs must be a non-empty string array',
    };
  }
  return { ok: true, refs };
}

function readMemory(
  memory: MemoryState,
  query: Extract<MemoryReadQuery, { readonly ok: true }>,
): unknown {
  if (!query.paginated) {
    const { archive, ...summary } = memory;
    return {
      ...summary,
      archiveLength: archive?.length ?? 0,
      ...(memory.archiveOverflowCount === undefined
        ? {}
        : { archiveOverflowCount: memory.archiveOverflowCount }),
    };
  }
  if (query.archive) {
    return paginateMemoryArchive(
      memory,
      query.cursor,
      query.limit,
      query.section,
      query.entryId,
    );
  }
  if (
    query.section !== undefined &&
    (query.entryId !== undefined ||
      memory.entries?.[query.section] !== undefined)
  ) {
    return paginateMemoryEntries(
      memory,
      query.section,
      query.cursor,
      query.limit,
      query.entryId,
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

// @lat: [[tool-catalog#Tool catalog#Observation and memory]]
// @lat: [[agent-memory#Agent memory]]
/** Shared memory tool entries constant used across memory calculations. */
export const memoryToolEntries: readonly OrderedToolDefinition[] = [
  {
    order: 7,
    tool: {
      name: 'get_memory',
      domain: 'memory',
      action: 'get',
      phase: '*',
      description: `Return memory, filtered section or entry pages, or archived values. Each section keeps at most ${MEMORY_SECTION_ENTRY_LIMIT} entries and ${MEMORY_SECTION_CHARACTER_LIMIT} legacy characters; the scratchpad keeps ${MEMORY_SCRATCHPAD_CHARACTER_LIMIT} characters, each entry ${MEMORY_ENTRY_CHARACTER_LIMIT} characters, and the archive retains the newest ${MEMORY_ARCHIVE_ENTRY_LIMIT} overwritten/deleted values with an overflow count.`,
      inputSchema: {
        type: 'object',
        additionalProperties: false,
        properties: {
          section: { type: 'string', enum: [...MEMORY_SECTIONS] },
          entry_id: { type: 'string', minLength: 1 },
          archive: { type: 'boolean' },
          action: { type: 'string', enum: ['recall'] },
          refs: {
            type: 'array',
            items: { type: 'string', minLength: 1 },
            minItems: 1,
          },
          cursor: { type: 'integer', minimum: 0 },
          limit: { type: 'integer', minimum: 1, maximum: 200 },
        },
      },
      invoke: (state, args) => {
        const argsRecord =
          args !== null && typeof args === 'object' && !Array.isArray(args)
            ? (args as Record<string, unknown>)
            : {};
        if (argsRecord['action'] === 'recall') {
          const recallQuery = parseMemoryRecallQuery(argsRecord);
          if (!recallQuery.ok) {
            return {
              state,
              code: 'MEMORY_SCHEMA_VIOLATION',
              data: { field: recallQuery.field, reason: recallQuery.reason },
            };
          }
          return {
            state,
            code: 'OK',
            data: {
              hits: recallByRefs(
                state.memory ?? emptyMemory(),
                recallQuery.refs,
              ),
            },
          };
        }
        const query = parseMemoryReadQuery(args);
        if (!query.ok) {
          return {
            state,
            code: 'MEMORY_SCHEMA_VIOLATION',
            data: { field: query.field, reason: query.reason },
          };
        }
        const memory = state.memory ?? emptyMemory();
        const result = readMemory(memory, query);
        const payload =
          result !== null &&
          typeof result === 'object' &&
          !Array.isArray(result)
            ? (result as Record<string, unknown>)
            : {};
        return {
          state,
          code: 'OK',
          data: { ...payload, reminders: memoryReminderView(memory) },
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
      description: `Apply a validated structured memory patch or legacy string update. Rejects values above the ${MEMORY_SECTION_ENTRY_LIMIT}-entry, ${MEMORY_SECTION_CHARACTER_LIMIT}-character section, ${MEMORY_ENTRY_CHARACTER_LIMIT}-character entry and ${MEMORY_SCRATCHPAD_CHARACTER_LIMIT}-character scratchpad limits without mutating memory; archives drop oldest values beyond ${MEMORY_ARCHIVE_ENTRY_LIMIT}.`,
      inputSchema: {
        type: 'object',
        additionalProperties: false,
        properties: {
          patch: { type: 'object' },
          confirm_delete: { type: 'boolean' },
          section: { type: 'string', enum: [...MEMORY_SECTIONS] },
          value: {
            type: 'string',
            maxLength: MEMORY_SECTION_CHARACTER_LIMIT,
          },
          deleteSection: { type: 'string', enum: [...MEMORY_SECTIONS] },
          scratchpad: {
            type: 'string',
            maxLength: MEMORY_SCRATCHPAD_CHARACTER_LIMIT,
          },
        },
      },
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
        const referenceIndex = memoryReferenceIndex(state);
        const unknownReferences = unknownMemoryReferences(
          parsed.patch.entries ?? {},
          referenceIndex.knownIds,
        );
        if (unknownReferences.length > 0) {
          return {
            state,
            code: 'UNKNOWN_ID',
            data: { refs: unknownReferences },
          };
        }
        const capacityFailure = MEMORY_SECTIONS.map((section) => {
          const updates = parsed.patch.entries?.[section];
          if (updates === undefined) {
            return undefined;
          }
          const existing = Object.keys(memory.entries?.[section] ?? {});
          const existingSet = new Set(existing);
          const added = Object.keys(updates).filter(
            (entryId) => !existingSet.has(entryId) && updates[entryId] !== null,
          );
          if (existing.length + added.length <= MEMORY_SECTION_ENTRY_LIMIT) {
            return undefined;
          }
          return {
            section,
            currentCount: existing.length,
            limit: MEMORY_SECTION_ENTRY_LIMIT,
            entryIds: existing,
          };
        }).find((failure) => failure !== undefined);
        if (capacityFailure !== undefined) {
          return {
            state,
            code: 'MEMORY_SECTION_FULL',
            data: capacityFailure,
          };
        }

        const deletions = MEMORY_SECTIONS.flatMap((section) =>
          Object.entries(parsed.patch.entries?.[section] ?? {})
            .filter(
              ([entryId, value]) =>
                value === null &&
                Object.hasOwn(memory.entries?.[section] ?? {}, entryId),
            )
            .map(([entryId]) => ({ section, entryId })),
        );
        const referencedDeletions = deletions.filter(({ section, entryId }) => {
          const entry = memory.entries?.[section]?.[entryId];
          return (
            entry !== undefined &&
            Array.isArray(entry['refs']) &&
            entry['refs'].some(
              (id) => typeof id === 'string' && referenceIndex.openIds.has(id),
            )
          );
        });
        if (
          (deletions.length > 3 || referencedDeletions.length > 0) &&
          !parsed.patch.confirmDelete
        ) {
          return {
            state,
            code: 'CONFIRM_REQUIRED',
            data: { deletions, referencedDeletions },
          };
        }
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
