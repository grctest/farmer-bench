# Findings and fixes

Severity-ranked. All findings are source-verified in this checkout; **no fixed-seed dispatcher probe was run** and no test command was executed. "Schema-constant inspection" means the derived `TOOL_REGISTRY` was read via a read-only import (no tool call, no model, no settlement), used only to confirm the static `fallbackInputSchema` derivation.

## F1 — HIGH: `get_memory`'s generated schema omits every archive/recall selector, so `paginateMemoryArchive` is unreachable from the agent tool surface

- **Where:** `src/farmbench/tools/registry.ts#fallbackInputSchema` / `#readToolArgKeys` (lines 435–465, 345–389) → generated `inputSchema`/`validationInputSchema` for `get_memory` (lines 844–905); `src/farmbench/tools/input-schema-fallbacks.json#tools.get_memory` (generic vocabulary lacking `archive`, `section`, `entry_id`, `refs`); enforced by `src/farmbench/runner/tool-validation.ts#validateToolArgs` (lines 252–327) and `src/farmbench/runner/dispatcher.ts#invokeToolCore` (line 1362).
- **Live-caller chain:** agent `get_memory({archive:true})` / `{section:'notes',entry_id:'x'}` / `{action:'recall',refs:[…]}` → `invokeToolCore` → `validateToolArgs` compiles the closed (`additionalProperties:false`) `validationInputSchema` → Ajv `VALIDATION_ERROR` returned at lines 1363–1380 → **handler never runs**. The intended chain `src/farmbench/tools/registry/memory.ts#readMemory` (lines 320–328) → `src/farmbench/engine/memory.ts#paginateMemoryArchive` (lines 742–763) is dead from the dispatcher.
- **Schema-constant inspection:** `get_memory` provider props = `["cursor","days","from_day","limit","to_day","year_index","zone_id"]`; validation props = same plus camel aliases; `additionalProperties: false`. `archive`, `section`, `entry_id`, `refs`, `action` all absent.
- **Why it matters:** the core contract — page archived values back by section and entry id with reason and stamp — cannot be exercised by an agent that conforms to the published schema. The only reachable route is the unfiltered full dump, which can be truncated at 512 KiB (`runner/dispatcher-transcript.ts#boundToolResultData`, `runner/limits.ts#MAX_TOOL_RESULT_BYTES`).
- **Fix:** in `src/farmbench/tools/registry/memory.ts#memoryToolEntries`, add a hand-written `inputSchema` to `get_memory` declaring `action` (enum incl. `recall`), `refs` (string array), `section` (`MemorySection` enum), `entry_id` (string), `archive` (boolean), `cursor`/`limit` (integers), `additionalProperties:false`; and add an `AUDITED_TOOL_ARG_KEYS['get_memory']` honoured entry in `src/farmbench/tools/input-schema-fallbacks.ts` (or extend `TOOL_ARG_KEYS_BY_NAME['get_memory']` in the JSON) so `tool-validation.ts#unsupportedToolArgs` does not reject them. A hand-written schema bypasses `fallbackInputSchema` (registry.ts lines 856–874).

## F2 — HIGH: `update_memory`'s schema hides/censors the documented patch arguments; `scratchpad`, `deleteSection`, `confirm_delete` are rejected and guarded deletes can never be confirmed

- **Where:** `src/farmbench/tools/registry.ts#fallbackInputSchema` / `#mutationToolArgKeys` (lines 435–465, 392–413); `input-schema-fallbacks.json#tools.update_memory`; `src/farmbench/tools/input-schema-fallbacks.ts#ALL_TOOL_ARG_KEYS` / `#VALIDATION_ARG_KEYS` (registry.ts lines 638–653); enforced at `runner/dispatcher.ts#invokeToolCore` line 1362.
- **Live-caller chain:** agent `update_memory({scratchpad:'…'})`, `{deleteSection:'notes'}`, or `{patch:{…},confirm_delete:true}` → `invokeToolCore` → `validateToolArgs` → Ajv on the closed domain-wide `validationInputSchema` → `VALIDATION_ERROR`; handler `tools/registry/memory.ts#update_memory` (lines 422–509) → `parseMemoryPatch` → `applyMemoryPatch` never runs.
- **Schema-constant inspection:** `update_memory` provider props = `["action","collateralValueCents","collateral_value_cents","limit","verb"]`. Its validation schema contains `patch`, `section`, `value`, `archive`, `entry_id`, `refs`, `cursor`, `limit` but **not** `scratchpad`, `deleteSection`, `confirm_delete` (confirmed absent from `raw.all` and all handler-key sets).
- **Why it matters:** (a) the documented within-day scratchpad write and legacy `deleteSection` are unreachable; (b) the `CONFIRM_REQUIRED` gate at `tools/registry/memory.ts` lines 491–499 (deletes >3 entries or any entry with an open ref) can never be satisfied, so those deletions are permanently blocked; (c) `patch`/`section`/`value` pass Ajv and are skipped by `unsupportedToolArgs` (not declared in provider `inputSchema`, tool-validation.ts line 151) but are invisible in the published schema, so a schema-conformant agent cannot discover the structured patch form.
- **Fix:** in `src/farmbench/tools/registry/memory.ts#memoryToolEntries`, add a hand-written `inputSchema` to `update_memory` declaring `patch` (object), `confirm_delete` (boolean), `section` (`MemorySection` enum), `value` (string), `deleteSection` (`MemorySection` enum), `scratchpad` (string), `additionalProperties:false`, and name the arguments in the description. Add honoured entries in `AUDITED_TOOL_ARG_KEYS['update_memory']` (`input-schema-fallbacks.ts`) and add `scratchpad`/`deleteSection`/`confirm_delete` to `ALL_TOOL_ARG_KEYS`/`VALIDATION_ARG_KEYS` (or use the hand-written `validationInputSchema`) so they survive both Ajv and the ignored-argument policy.

## F3 — MEDIUM: scratchpad overwrite through `applyMemoryPatch` is not archived (silent memory loss)

- **Where:** `src/farmbench/engine/memory.ts#applyMemoryPatch` line 633 (`scratchpad: patch.scratchpad ?? memory.scratchpad`), versus `lat.md/agent-memory.md#Updates and patches` ("archives every previous value it overwrites or deletes").
- **Live-caller chain:** `tools/registry/memory.ts#update_memory` (lines 422–509) → `parseMemoryPatch` (line 423) → `applyMemoryPatch(memory, parsed.patch, {yearIndex, day})` (lines 501–504). (Currently gated by F2; becomes live as soon as `scratchpad` is declared.)
- **Why it matters:** the only memory-loss path in `applyMemoryPatch` that is silent; an overwritten scratchpad note cannot be recalled from the archive.
- **Fix:** when `patch.scratchpad !== undefined && patch.scratchpad !== memory.scratchpad`, append `{section:'notes', entryId:'scratchpad', value: memory.scratchpad, archivedAt, reason:'overwritten'}` via the existing `archiveValue(...)` helper before line 633, accumulating overflow as in `clearScratchpad` (lines 653–672).

## F4 — LOW: identical structured rewrite with reordered keys churns the archive

- **Where:** `src/farmbench/engine/memory.ts#applyMemoryPatch` line 607 (`JSON.stringify(previousEntry) !== JSON.stringify(entry)`) and `#parseMemoryEntry` lines 255–265 (preserves caller key order).
- **Why it matters:** the documented "identical re-write creates no churn" fails when the caller sends the same fields in a different order, producing spurious archive entries and consuming the 1,000-entry bound.
- **Fix:** compare with `src/farmbench/core/canonical.ts#canonicalStringify` (sorts keys; lines 198–199, 217) instead of `JSON.stringify`.

## F5 — LOW: archive has no byte budget

- **Where:** `src/farmbench/engine/memory.ts#MEMORY_ARCHIVE_ENTRY_LIMIT` = 1,000 (line 46) with up to 4,000-char legacy values; `src/farmbench/persistence/snapshot-storage.ts#persistTasksAndMemory` lines 321–329 re-serializes the whole memory object on every commit.
- **Why it matters:** a long run's snapshots can grow by megabytes; bounded by count, not size. Observability is intact.
- **Fix:** add a total character/byte cap to `appendArchiveEntry` and publish it in `get_memory`'s description and `lat.md/agent-memory.md#Archival`.

## F6 — LOW: archive cursor semantics under overflow are undocumented

- **Where:** `src/farmbench/engine/memory.ts#paginateMemoryArchive` lines 749–755 (numeric cursor over a filtered array) vs `#appendArchiveEntry` lines 53–64 (oldest dropped).
- **Why it matters:** a held cursor is only valid for the retained suffix; retained entries are not actually skipped because only the oldest drop, but callers cannot rely on this from the docs.
- **Fix:** document suffix-only cursor validity in `lat.md/agent-memory.md#Archival` or key pages by archive entry identity.

## Resolved since prior audit

The prior report in this folder (treated as a historical lead only) contained four findings. Source verification in the current checkout yields:

- **Prior F1 (MEDIUM, scratchpad overwrite not archived) — STILL OPEN.** Confirmed at `memory.ts#applyMemoryPatch` line 633; kept as F3 above, with an added reachability caveat (F2).
- **Prior F2 (LOW, overflow count only visible when archive is paged) — RESOLVED / NOT A GAP.** `get_memory` no-arg returns the full `MemoryState` including `archiveOverflowCount` (`tools/registry/memory.ts` lines 317–318, 398–410); `paginateMemoryArchive` returns `overflowCount` (`memory.ts` line 759); and the operator desk surfaces `archiveOverflowCount` (`src/_elysia/app/src/sessions/memory-desk.ts` line 119). Loss is observable without a filtered archive query. (The separate inability to *page* the archive is now F1.)
- **Prior F3 (LOW, archive size can occupy megabytes) — STILL OPEN.** Kept as F5.
- **Prior F4 (LOW, cursor semantics under overflow implicit) — STILL OPEN.** Kept as F6.
- **Newly discovered this re-run (missed by the prior audit):** F1 and F2 — the generated tool schemas block the archival-recall and patch arguments at the dispatcher boundary. These are the highest-severity findings and change the prior "READY-WITH-GAPS" verdict to **NOT READY**.

## Verdict

The engine-level archival contract holds for sections, structured entries, overflow and persistence, with one silent-loss exception (F3) and two low-level hygiene issues (F4–F6). However, the agent cannot reach `paginateMemoryArchive`, cannot write the scratchpad, and cannot confirm a guarded delete because of the schema-generation gap (F1–F2). Fixing F1–F2 first is required before the loop can be exercised by an agent; F3 must be fixed before scratchpad rewrites are honest.
