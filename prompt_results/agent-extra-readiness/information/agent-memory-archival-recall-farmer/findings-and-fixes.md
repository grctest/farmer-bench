# Findings and fixes

Re-derived on 2026-12-29 from the current tree for
`prompts/extra-prompts/information/17-agent-memory-archival-recall-farmer.md`.

Evidence classes: `source-verified`, `engine-probed`, `dispatcher-probed`.
Seed-1 probes live in `probes/` and their outputs are cited per finding.

## F1 — Critical — `get_memory` schema drops `archive`, `section`, `entry_id`, `action` and `refs`, so archive recall and ref recall are unreachable

**Evidence**

- `probe-01-archive-recall-and-patch.seed1.out`:
  `get_memory {archive:true}` → `VALIDATION_ERROR` (additional property);
  `{archive:true, section:'plans'}` and `{..., entry_id:'p1'}` →
  `VALIDATION_ERROR` (2 and 3 additional properties);
  `{section:'plans'}` → `VALIDATION_ERROR`;
  `{action:'recall', refs:['F-001']}` → `VALIDATION_ERROR`;
  `{cursor:0, limit:50}` → `VALIDATION_ERROR` (`limit must be <= 25`).
  The directly invoked handler with the same args returns `OK` with 3 archive
  items and correct reasons.
- `probe-02-archive-overflow.seed1.out`:
  `get_memory {archive:true}` → `VALIDATION_ERROR`; the default `get_memory {}`
  returns all 1,000 archive entries.

**Live caller chain**

1. `src/farmbench/tools/registry/memory.ts#memoryToolEntries` defines
   `get_memory` without an `inputSchema`.
2. `src/farmbench/tools/registry.ts#TOOL_REGISTRY` builds the schema with
   `fallbackInputSchema` over `src/farmbench/tools/input-schema-fallbacks.json`
   (`tools.get_memory`: no `archive`, `section`, `entry_id`, `action`, `refs`).
3. `src/farmbench/tools/registry.ts#readToolArgKeys` keeps only keys in
   `READ_ARG_ALLOWLIST` or id-family keys matching the description. `archive`,
   `refs`, `entry_id` and `action` are dropped; the resulting exposed schema is
   only `cursor, days, from_day, limit, mode, to_day, year_index, zone_id`.
4. `src/farmbench/tools/registry.ts#isReadTool` matches `get_memory` (`/^get_/`),
   so `validationInputSchema` becomes `aliasExpandedSchema(inputSchema)` — the
   dispatcher rejects anything outside that closed set before the handler runs.

**Fix**

Give both memory tools an explicit `inputSchema` in
`src/farmbench/tools/registry/memory.ts#memoryToolEntries`, using
`schemaWithExtraArgs` from `src/farmbench/tools/registry/schema-extras.ts`
(the pattern already used by other tools), e.g. for `get_memory`:

```ts
import { schemaWithExtraArgs } from './schema-extras.ts';
// inside get_memory tool object:
inputSchema: schemaWithExtraArgs('get_memory', 'memory', {
  section: { type: 'string', enum: [...MEMORY_SECTIONS] },
  entry_id: { type: 'string', minLength: 1 },
  archive: { type: 'boolean' },
  action: { type: 'string', enum: ['recall'] },
  refs: { type: 'array', items: { type: 'string', minLength: 1 }, minItems: 1 },
  cursor: { type: 'integer', minimum: 0 },
  limit: { type: 'integer', minimum: 1, maximum: 200 },
}),
```

(and the equivalent explicit `inputSchema` for `update_memory`, see F2).
If the generated-schema path is preferred instead, add the missing keys to
`tools.get_memory` in `src/farmbench/tools/input-schema-fallbacks.json` **and**
add `archive`, `refs`, `entry_id` to `READ_ARG_ALLOWLIST` in
`src/farmbench/tools/registry.ts`, and keep `action` from being dropped when the
memory description no longer matches `/Actions?:/`.

**Regression scenario** (must pass after fix):

- Seed 1, two `update_memory` writes to `plans`, then
  `get_memory {archive:true}` returns `OK` with the overwritten value, reason
  `overwritten` and the clock stamp;
  `get_memory {archive:true, section:'plans', entry_id:'p1'}` filters to that
  entry; `get_memory {action:'recall', refs:['<known id>']}` returns matches.
- `probe-01` and `probe-02` must change from `VALIDATION_ERROR` to `OK`.

## F2 — Critical — `update_memory` rejects `deleteSection`, `scratchpad` and `confirm_delete`

**Evidence**

- `probe-01`: `update_memory {deleteSection:'notes'}`,
  `{scratchpad:'scratch text'}` and `{patch:{...}, confirm_delete:true}` all
  return `VALIDATION_ERROR` (`must NOT have additional properties`). Direct
  handler calls to `update_memory` with `deleteSection` / `scratchpad` return
  `OK`.
- `probe-05-confirm-delete-deadend.seed1.out`: deleting four `notes` entries
  returns `CONFIRM_REQUIRED`, then the confirming call with `confirm_delete:true`
  returns `VALIDATION_ERROR`; all four entries remain. The confirmation path is
  a dead end.

**Live caller chain**

- `src/farmbench/tools/registry/memory.ts#memoryToolEntries` (no `inputSchema`).
- `src/farmbench/tools/registry.ts#TOOL_REGISTRY` uses
  `validationSchemaFor('memory', true)` for the non-read tool; its property set
  comes from `VALIDATION_ARG_KEYS` (`src/farmbench/tools/registry.ts`), which has
  generic `section`, `value`, `patch` but not `deleteSection`, `scratchpad` or
  `confirm_delete`.
- The exported `update_memory` schema likewise omits `section`, `value`,
  `patch`, `deleteSection`, `scratchpad` and `confirm_delete`, so a provider
  reading the advertised schema cannot even offer them.

**Fix**

Declare an explicit `inputSchema` for `update_memory` (same mechanism as F1)
containing:

- `patch`: object (nested section → entry id → entry or `null`),
- `confirm_delete`: boolean,
- `section`: enum `MEMORY_SECTIONS`,
- `value`: string with `maxLength: MEMORY_SECTION_CHARACTER_LIMIT`,
- `deleteSection`: enum `MEMORY_SECTIONS`,
- `scratchpad`: string with `maxLength: MEMORY_SCRATCHPAD_CHARACTER_LIMIT`.

With an explicit `inputSchema`, `TOOL_REGISTRY` validates against
`aliasExpandedSchema(inputSchema)` instead of the broad domain schema, so all
documented forms reach `parseMemoryPatch`. Alternatively add the three keys to
`VALIDATION_ARG_KEYS` and to the `tools.update_memory` fallback list, but the
explicit schema is the durable fix and also fixes discovery.

**Regression scenario**:

- Seed 1: `update_memory {scratchpad:'s'}` → `OK`, `get_memory {}` shows the
  scratchpad.
- Seed 1 with four notes: delete all four → `CONFIRM_REQUIRED`; repeat with
  `confirm_delete:true` → `OK`, entries gone, archive holds four `deleted`
  records.
- `update_memory {deleteSection:'notes'}` → `OK` and archives the legacy value
  with reason `deleted`.

## F3 — Medium — the reachable default `get_memory` response embeds the whole archive

**Evidence**

- `probe-02-archive-overflow.seed1.out`:
  `get_memory {}` returns `archiveLength: 1000` and
  `includesWholeArchive: true`.
- `src/farmbench/tools/registry/memory.ts#readMemory` returns the raw `memory`
  object when `query.paginated` is false (no query / empty query), and
  `MemoryState.archive` is a full array with no projection or cap.
- `lat.md/agent-memory.md#Archival` says an agent should "retrieve old notes
  linearly without loading them into the active prompt on every turn".

**Fix**

In `readMemory` (`src/farmbench/tools/registry/memory.ts`), when returning the
unpaginated summary, omit the archive (and expose only its length/overflow
count), e.g. `{ ...memory, archive: undefined, archiveLength: memory.archive?.length, archiveOverflowCount: ... }`;
keep the full array reachable only through `archive: true` once F1 lands.
Also consider removing the 25-item cap on `get_memory.limit` for archive pages
or raising it to the 200 used by other readers.

**Regression scenario**: after filling 1,000 archive entries,
`get_memory {}` payload contains no full archive array but reports its length
and `archiveOverflowCount`; `get_memory {archive:true}` pages it.

## F4 — Low — documentation drift: `end_day` is not the scratchpad-clearing trigger

**Evidence**

- `probe-03-scratchpad-lifecycle.seed1.out`: `end_day` at morning returns
  `NOT_IN_REFLECTION` (`"end_day only closes the reflection window"`); the
  day-changing clear happens on `advance_one_day` (scratchpad `""`, archive
  snapshot written).
- `lat.md/agent-memory.md#Scratchpad lifecycle` says clearing "fires only after
  the day actually changes and the phase closes without reflection — an
  `end_day` trigger, or a night close ...". The code path in
  `src/farmbench/runner/phase-advance.ts#advanceSessionPhase` still checks
  `triggerTool === 'end_day'`, which is only reachable from
  `advance_one_day` and reflection close.

**Fix**

Update the sentence in `lat.md/agent-memory.md#Scratchpad lifecycle` to name
`advance_one_day` (and the reflection-close `end_day` path) as the callers, and
align the parameter naming/comment in `phase-advance.ts#advanceSessionPhase` so
the trigger name no longer suggests the reflection-only `end_day` tool.

**Regression scenario**: doc grep plus `probe-03` reproduces both the
`NOT_IN_REFLECTION` rejection and the `advance_one_day` clear.

## F5 — Low — scratchpad archive stamp records the new day, not the day the note was live

**Evidence**

- `probe-03`: scratchpad written on day 1 is archived as
  `{section:'notes', entryId:'scratchpad', value:'scratch-day-1',
  reason:'deleted', archivedAt:{yearIndex:0, day:2}}`.
- `src/farmbench/runner/phase-advance.ts#clearRunScratchpad` stamps from
  `run.state.clock`, and `advanceSessionPhase` calls it on the already-advanced
  state (`advanced`) after `endPhase` crossed midnight.

**Fix**

Pass the pre-advance clock into `clearRunScratchpad` (add a `stamp` option, and
in `advanceSessionPhase` supply `completedClock` for the stamp while still
clearing on `advanced`). That records the day the discarded note was live.

**Regression scenario**: seed 1, scratchpad written on day 1, `advance_one_day`
→ archive entry `archivedAt.day === 1`.

## Notes (not defects)

- Passive tick changes make `reflectionEligible` true after a phase advance
  (observed `false → true` on seed-1 morning → afternoon in `probe-03`). That is
  consistent with `recordReflectionActivity`'s documented event/notice/posting
  triggers, but it means the "night close without reflection" clear path is
  uncommon in practice; the clear still happens through `advance_one_day`.
- `update_memory` alone does not count as reflection (confirmed in `probe-03`:
  `reflectionEligible` stayed `false`), matching
  `src/farmbench/runner/reflection.ts#recordMemoryWriteActivity`.
- No source, test, catalog or `lat.md` files were modified by this audit.
