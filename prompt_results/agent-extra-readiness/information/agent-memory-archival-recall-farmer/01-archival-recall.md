# Stage 1 — Archival recall

**Question:** can each overwritten value be paged back with its reason and stamp via `paginateMemoryArchive`?

**Contract:** `lat.md/agent-memory.md#Archival` — "Old memory entries are archived under a bounded cap instead of being lost." `paginateMemoryArchive` "pages the append-only history in stable cursor order (10 items by default), optionally filtered by section and entry id, and includes that cumulative overflow count in the response." `lat.md/agent-memory.md#Agent memory` — "The `memory` tool echoes the limits in its schema description, so agents can read the caps without guessing."

## What works (source-verified)

- `src/farmbench/engine/memory.ts#applyMemoryPatch` (lines 541–637) archives an overwritten legacy section (line 560), a deleted section (line 572), an overwritten structured entry via `JSON.stringify` comparison (lines 605–616), and a deleted entry (lines 592–600). Each stamp carries `section`, optional `entryId`, `value`, `archivedAt` and `reason: 'overwritten' | 'deleted'` (`MemoryArchiveEntry`, lines 114–121).
- `src/farmbench/engine/memory.ts#paginateMemoryArchive` (lines 742–763) filters by `section`/`entryId` **before** slicing, returns `items`, `nextCursor`, and the cumulative `overflowCount` (lines 749–762) — matching the documented "filters apply before slicing" contract.
- The tool handler wires the read path: `src/farmbench/tools/registry/memory.ts#readMemory` routes `query.archive` to `paginateMemoryArchive` (lines 320–328), and `get_memory` returns `reminders` plus the page (lines 406–410).
- `get_memory` with **no arguments** returns the whole `MemoryState` (lines 317–318 `readMemory` returns `memory` when `!query.paginated`; lines 398–410 spread it into `data`), so the raw `archive` array is bluntly readable, including reason/stamp fields, subject to the 512 KiB result cap (`dispatcher-transcript.ts#boundToolResultData`, `runner/limits.ts#MAX_TOOL_RESULT_BYTES`).

## What is broken or missing

- **HIGH — the documented paging/recall path is unreachable from the agent tool surface.** The generated closed schema for `get_memory` does not declare `archive`, `section`, `entry_id`, `refs`, or `action`. Live caller chain:
  - `src/farmbench/runner/dispatcher.ts#invokeToolCore` calls `validateToolArgs(tool, normalizedArgs ?? {})` at line 1362 before any handler runs; a failure returns `VALIDATION_ERROR` (lines 1363–1380).
  - `src/farmbench/runner/tool-validation.ts#validateToolArgs` (lines 252–327) compiles the tool's closed `validationInputSchema` with `additionalProperties: false`.
  - `src/farmbench/tools/registry.ts#TOOL_REGISTRY` (lines 844–905) generates that schema for schema-less tools via `fallbackInputSchema` → `readToolArgKeys`. Because `get_memory` matches `isReadTool`/`^get_` (registry.ts line 330), its `validationInputSchema` is `aliasExpandedSchema(inputSchema)` — the same narrow read schema.
  - `src/farmbench/tools/input-schema-fallbacks.json#tools.get_memory` lists only a generic vocabulary (`action`, `animal_id`, …, `cursor`, `limit`, `year_index`, `zone_id`, …) — no `archive`, `section`, `entry_id`, `refs`. `mutationToolArgKeys`/`readToolArgKeys` further drop `action` because the description contains no `Actions:` token (registry.ts lines 359–362).
  - Schema-constant inspection confirms `get_memory` provider props are `["cursor","days","from_day","limit","to_day","year_index","zone_id"]` and validation props the same plus camel aliases, `additionalProperties: false`. Therefore `get_memory({archive:true})`, `{section:'notes',entry_id:'x'}`, and `{action:'recall',refs:[...]}` are all rejected before `tools/registry/memory.ts#readMemory` → `paginateMemoryArchive` can run. The engine read path is correct but dead from the dispatcher.
  - The blunt no-arg full dump is the only reachable recall route; it cannot filter/page and can be truncated at 512 KiB, so a large archive is not reliably recoverable through the contract's intended interface.
- **LOW — cursor semantics under overflow are implicit** (prior F4): `paginateMemoryArchive` slices a filtered array by numeric cursor while `appendArchiveEntry` can drop the oldest records between calls; a held cursor is only valid for the retained suffix. Retained entries are not actually skipped because only the oldest drop, but the behavior is undocumented.

## How to fix

- In `src/farmbench/tools/registry/memory.ts#memoryToolEntries`, give `get_memory` a **hand-written `inputSchema`** declaring `action` (enum including `recall`), `refs` (string array), `section` (enum `MemorySection`), `entry_id` (string), `archive` (boolean), `cursor`/`limit` (integers), with `additionalProperties: false`. A hand-written schema bypasses `fallbackInputSchema`/`readToolArgKeys` (registry.ts lines 856–874).
- Register those keys as honoured so the ignored-argument policy does not reject them: add an `AUDITED_TOOL_ARG_KEYS['get_memory']` honoured entry in `src/farmbench/tools/input-schema-fallbacks.ts` (lines 363+) citing `tools/registry/memory.ts#parseMemoryReadQuery`/`#parseMemoryRecallQuery`, or extend `TOOL_ARG_KEYS_BY_NAME['get_memory']` in `input-schema-fallbacks.json`.
- Document in `lat.md/agent-memory.md#Archival` that cursors are valid only for the retained suffix, or key archive pages by entry identity rather than a positional cursor.

## Evidence

- source-verified: `memory.ts` lines 114–121, 541–637, 742–763; `tools/registry/memory.ts` lines 313–351, 358–413; `runner/dispatcher.ts` lines 1361–1381; `runner/tool-validation.ts` lines 252–327; `tools/registry.ts` lines 330, 435–465, 844–905; `input-schema-fallbacks.json#tools.get_memory`.
- schema-constant inspection: derived `TOOL_REGISTRY` `get_memory` props as quoted above (no tool call, no model, no settlement).
- committed-doc: `lat.md/agent-memory.md#Archival`, `#Agent memory`.
