# Findings and fixes

Severity scale: **High** = memory loss is silent in a documented-recoverable case;
**Medium** = recall can skip entries or loss is unobservable; **Low** = identity/no-op
issues. Every finding cites source symbols and caller chain. No runtime probe was executed
(`prompt_results/_rerun/RULES.md`).

## M1 (High) — Scratchpad overwrites are never archived

**Evidence.** `applyMemoryPatch` assigns `scratchpad: patch.scratchpad ?? memory.scratchpad`
with no archive append (`engine/memory.ts:635`). Only `clearScratchpad` archives, and only
when given an `archivedAt` stamp (`memory.ts:646-675`), from
`runner/phase-advance.ts#clearRunScratchpad` at day close (`phase-advance.ts:126-132`,
`179-186`). The docs claim "applyMemoryPatch archives every previous value it overwrites or
deletes" (`lat.md/agent-memory.md#Updates and patches`).

**Caller chain.** `update_memory` tool (`tools/registry/memory.ts:416-526`) →
`parseMemoryPatch` → `applyMemoryPatch`.

**Impact.** An agent that iterates on its scratchpad within a day silently loses every
earlier draft; the archive cannot recover them, contradicting the audit's core contract.

**Fix.** In `applyMemoryPatch`, when `patch.scratchpad` is defined and differs from
`memory.scratchpad`, append an archive entry (`section: 'notes'`, `entryId: 'scratchpad'`,
`value: memory.scratchpad`, `reason: 'overwritten'`, same `archivedAt`) before assigning.
Add a unit test with two writes in one day.

## M2 (Medium) — Archive pagination can skip entries after overflow

**Evidence.** `paginateMemoryArchive` uses an index cursor into the filtered archive
(`engine/memory.ts:743-765`), while `appendArchiveEntry` drops entries from the **front**
when the cap is exceeded (`memory.ts:50-61`). Entries have no sequence id
(`MemoryArchiveEntry`, `memory.ts:111-118`).

**Impact.** A caller paging with `nextCursor` across a mutation that overflows skips exactly
`dropped` entries; "pages the append-only history ... without omission" is false in that
interleaving. Identical values archived on the same day are also indistinguishable.

**Fix.** Add a monotonic `seq` (or archive id) to each entry and make the cursor
`seq`-based (`entries.filter(e => e.seq > cursor)`), so front-drops cannot shift the resume
point. Keep the index cursor as a deprecated alias if needed.

## M3 (Medium) — Archive overflow is not visible in the prompt

**Evidence.** The prompt memory payload is `{sections, scratchpad, entries}`
(`providers/prompt.ts:564-575`); `archive`/`archiveOverflowCount` are omitted.
`get_memory({archive:true})` exposes them (`tools/registry/memory.ts:311-328`), but that
requires the agent to ask.

**Impact.** Retention loss is recorded but not surfaced to the model, so a long season can
silently lose old notes unless the agent polls the archive.

**Fix.** Add `archiveLength` and `archiveOverflowCount` to the memory digest (or to
`memoryReminderView`), and mention the archive query in the memory tool hint.

## M4 (Low) — JSON.stringify change detection is key-order sensitive

**Evidence.** Structured overwrite detection compares `JSON.stringify(previousEntry)` with
`JSON.stringify(entry)` (`engine/memory.ts:607-618`); entries preserve caller key order
(`parseMemoryEntry`, `memory.ts:257-267`).

**Impact.** A semantically identical re-send with reordered keys archives a false overwrite, wasting the bounded archive.

**Fix.** Compare canonical hashes or sorted-key serializations; add a test that key order does not archive.

## M5 (Low) — `memory_snapshot` and `tasks` tables are write-only

**Evidence.** `persistTasksAndMemory` inserts into both tables
(`persistence/snapshot-storage.ts:291-319`), but no SELECT exists anywhere - only the
insert and cleanup deletes (`snapshot-storage.ts:44-57`; `persistence/run-store.ts:1088-1092`).
Restore reads `state_snapshot.state_json` only (`snapshot-storage.ts:352-377`).

**Impact.** Redundant storage that can drift silently; persistence of memory actually relies on `state_json`.

**Fix.** Either verify-read the redundant rows against `state_json` on restore (fail closed), or remove the writes.

## M6 (Low) - Paginators for sections/entries can skip on insertion between pages

**Evidence.** `paginateMemory` and `paginateMemoryEntries` use numeric offsets
(`engine/memory.ts:700-741`), while the doc claims paging "without omission or duplication" as notes are inserted (`lat.md/agent-memory.md`).

**Impact.** An insertion or deletion before the cursor between two calls skips or repeats an item.

**Fix.** Use a keyset cursor (last returned key/entryId) instead of an offset.
