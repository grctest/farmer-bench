# Stage 1 — Archival recall

Can each overwritten value be paged back with its reason and stamp via
`paginateMemoryArchive`?

**Mostly, with an identity/cursor caveat.**

## Record shape

`MemoryArchiveEntry` carries `section`, optional `entryId`, `value` (legacy string or
structured `MemoryEntry`), `archivedAt: {yearIndex, day}`, and `reason`
(`overwritten | deleted`) (`engine/memory.ts:111-118`). Every archive append goes through
`appendArchiveEntry`, which stamps nothing itself but receives the fully formed entry
(`memory.ts:50-61`).

## Producers

- Legacy section overwrite/delete: `applyMemoryPatch` (`memory.ts:559-582`).
- Structured entry overwrite/delete: `applyMemoryPatch` (`memory.ts:583-628`).
- Scratchpad at day close: `clearScratchpad(memory, archivedAt)` (`memory.ts:646-675`),
  called by `runner/phase-advance.ts#clearRunScratchpad` (`42-62`, called at `126-132` and
  `179-186`).

## Read path

`paginateMemoryArchive(memory, cursor, limit, section?, entryId?)` filters first, then
slices and returns `nextCursor` plus the cumulative `overflowCount`
(`memory.ts:743-765`). `get_memory` routes `archive: true` to it with parsed filters
(`tools/registry/memory.ts:311-328`).

## Defects

1. **Scratchpad overwrites are not archived.** `applyMemoryPatch` sets
   `scratchpad: patch.scratchpad ?? memory.scratchpad` (`memory.ts:635`) with no archive
   append for the old text. An agent that rewrites its scratchpad mid-day loses the old
   text irrecoverably, contradicting "archives every previous value it overwrites"
   (`lat.md/agent-memory.md#Updates and patches`). See M1.
2. **Index cursor over a shrinking list.** `cursor` is an offset into the *filtered*
   archive (`memory.ts:751-757`). When the archive is at its cap, a new append drops the
   oldest entry, shifting every index down by one; a page taken with `nextCursor = 10`
   after a drop skips the entry that moved from index 10 to 9. There is no monotonic
   sequence number on entries, so a caller cannot resume by identity. The doc's
   "append-only history ... without omission" is only true if nothing is archived between
   pages. See M2.
3. **Ambiguous entry identity for scratchpad snapshots.** A day-close scratchpad snapshot
   is stored as `section: 'notes'`, `entryId: 'scratchpad'`, reason `deleted`
   (`memory.ts:657-667`), the same coordinates a deleted structured `notes/scratchpad`
   entry would have; only the value's runtime type distinguishes them.

**Runtime not re-probed.**
