# 1. Archival recall

## Scope

Can each overwritten value be paged back with its reason and stamp via
`paginateMemoryArchive`?

Contract: `lat.md/agent-memory.md#Archival` and
`lat.md/engine-support.md#Memory and physics`.

## What the contract says

- `MEMORY_ARCHIVE_ENTRY_LIMIT` keeps the newest 1,000 overwritten or deleted
  values (`src/farmbench/engine/memory.ts#MEMORY_ARCHIVE_ENTRY_LIMIT`).
- Every removal funnels through `appendArchiveEntry`, stamped with section,
  optional `entryId`, `reason` (`overwritten` | `deleted`) and `archivedAt`
  year/day (`src/farmbench/engine/memory.ts#appendArchiveEntry`).
- `paginateMemoryArchive` pages history in stable cursor order, optionally
  filtered by section and entry id, and reports the cumulative overflow count
  (`src/farmbench/engine/memory.ts#paginateMemoryArchive`).
- `get_memory` is the reader that exposes these paginators
  (`src/farmbench/tools/registry/memory.ts#memoryToolEntries`).

## What actually happens (seed 1)

`probes/probe-01-archive-recall-and-patch.seed1.ts` (clock day 1):

1. Legacy overwrite `plans: "plan A"` → `"plan B"` produced
   `{section:'plans', value:'plan A', reason:'overwritten', archivedAt:{yearIndex:0, day:1}}`.
2. Structured overwrite `plans.p1` `{text:'alpha'}` → `{text:'beta'}` produced
   `{section:'plans', entryId:'p1', value:{text:'alpha'}, reason:'overwritten', archivedAt:{yearIndex:0, day:1}}`.
3. Structured delete produced `{..., reason:'deleted'}`.
4. Calling `get_memory` with `{archive:true}` through the dispatcher returns
   `VALIDATION_ERROR` (`must NOT have additional properties`).

The engine-level pager and the handler-level `get_memory` path are correct:

- Direct `findTool('get_memory').invoke(state, {archive:true, cursor:0, limit:25})`
  returns `code: "OK"` with all 3 items in order and reasons
  `["overwritten","overwritten","deleted"]`.
- Direct `paginateMemoryArchive(memory, 0, 25)` returns the same items with
  `nextCursor: 25` when more remain and `overflowCount` when present
  (`probe-02`).

## Why recall fails for an agent

The dispatch validation rejects the arguments before the handler runs:

| Call through `invokeTool` | Result |
|---|---|
| `get_memory { archive: true }` | `VALIDATION_ERROR` — additional property |
| `get_memory { archive: true, section: 'plans' }` | `VALIDATION_ERROR` — 2 additional properties |
| `get_memory { archive: true, section: 'plans', entry_id: 'p1' }` | `VALIDATION_ERROR` — 3 additional properties |
| `get_memory { section: 'plans' }` | `VALIDATION_ERROR` — additional property |
| `get_memory { action: 'recall', refs: ['F-001'] }` | `VALIDATION_ERROR` — 2 additional properties |
| `get_memory { cursor: 0, limit: 50 }` | `VALIDATION_ERROR` — `limit must be <= 25` |

Root cause (live caller chain):

- `src/farmbench/tools/registry/memory.ts#memoryToolEntries` declares no
  `inputSchema` for `get_memory`.
- `src/farmbench/tools/registry.ts#TOOL_REGISTRY` therefore builds the schema
  with `fallbackInputSchema` from `src/farmbench/tools/input-schema-fallbacks.json`
  (`tools.get_memory` has no `archive`, `section`, `entry_id`, `action` or
  `refs` keys).
- `src/farmbench/tools/registry.ts#readToolArgKeys` then filters the generated
  keys through `READ_ARG_ALLOWLIST`, which has `cursor` and `limit` (and
  `section`, but the fallback list never contained `section`), and drops
  `archive`, `refs`, `entry_id` and `action`.
- `get_memory` matches `isReadTool` (`/^get_/`), so the dispatcher validates
  against `aliasExpandedSchema(inputSchema)` — exactly the closed schema that
  dropped the keys.

The observable schema properties are:
`cursor, days, from_day, limit, mode, to_day, year_index, zone_id`.

`get_memory {}` still returns the whole memory object (including `archive`), so
the data exists in the response but cannot be *paged* or *filtered*; see
[03-observable-overflow.md](03-observable-overflow.md) for the payload size.

## Status

- Evidence: `source-verified` + `dispatcher-probed` (`probe-01`).
- Outcome: **Fails at the dispatcher boundary** — archive pagination,
  section/entry-id filtering and ref recall are unreachable; engine-level
  behaviour is correct.
- Fix: see F1 in [findings-and-fixes.md](findings-and-fixes.md).
