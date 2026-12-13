# Agent-memory-archival-recall farmer — audit report

Entity: an agent must be able to recover overwritten memory entries from the bounded
archive, and overflow and scratchpad clearing must be honest and observable.

- Prompt: `prompts/extra-prompts/information/17-agent-memory-archival-recall-farmer.md`
- Lens: memory loss must not be silent.
- Source root: `/workspace/farmer-bench/src/farmbench` (read-only audit).
- Fixed setup: `--seed 1` persona; no runtime probe was executed
  (**runtime not re-probed**, per `prompt_results/_rerun/RULES.md`).

## Overall verdict

**ready-with-findings.** The archive is real and bounded: every legacy-section or
structured-entry overwrite/delete appends a stamped `MemoryArchiveEntry`, the cap is 1,000
with a cumulative `archiveOverflowCount`, and `paginateMemoryArchive` filters by section and
entry id. Persistence keeps the whole `MemoryState` (including archive and overflow) inside
the canonical state snapshot, and the scratchpad clears only at a day boundary and is
archived when it does.

The gaps:

1. **Scratchpad overwrites are not archived.** `applyMemoryPatch` replaces
   `memory.scratchpad` with the patch value without appending the previous text, although
   the docs say every overwritten value is archived. Only `clearScratchpad` archives.
2. **Archive recall is index-cursor based over a list that can shrink from the front**
   (overflow drops the oldest). A cursor taken before an overflow skips entries, and
   archive entries have no stable sequence id to resume from. The "append-only history"
   claim is not exact.
3. **Overflow count is not surfaced in the daily prompt memory digest.** It is only visible
   if the agent explicitly pages the archive or reads full memory.
4. The dedicated `memory_snapshot` persistence table (and `tasks`) is written but never
   read; restore reconstructs memory from `state_json`.

## What works

- `MEMORY_ARCHIVE_ENTRY_LIMIT = 1000`; oldest-first drops with a returned drop count
  (`appendArchiveEntry`, `engine/memory.ts:39-61`), accumulated into
  `archiveOverflowCount` (`applyMemoryPatch`, `memory.ts:629-638`; `clearScratchpad`,
  `memory.ts:668-674`), and validated by `assertMemoryState`
  (`engine/state/invariants.ts:339-372`).
- Structured vs legacy patch forms are disjoint and validated (`parseMemoryPatch`,
  `memory.ts:349-540`).
- Identical rewrites create no archive churn for same-shaped values (string inequality /
  `JSON.stringify` comparison, `memory.ts:559-624`).
- Scratchpad clearing happens on a day boundary without reflection
  (`runner/phase-advance.ts:117-132`) or after reflection resolution
  (`phase-advance.ts:179-186`), and `update_memory` does not count as reflection
  (`runner/reflection.ts:180-184`, default false).
- `get_memory` exposes archive pages with filters and overflow
  (`tools/registry/memory.ts:311-328`).

## Documents

| File | Stage |
|---|---|
| [01-archival-recall.md](01-archival-recall.md) | Archive paging by section and entry id |
| [02-patch-discipline.md](02-patch-discipline.md) | Structured vs legacy forms, no-churn |
| [03-observable-overflow.md](03-observable-overflow.md) | Bounded archive and overflow count |
| [04-scratchpad-lifecycle.md](04-scratchpad-lifecycle.md) | Clearing, snapshotting, reflection |
| [05-persistence.md](05-persistence.md) | Persist/restore of sections, entries, archive |
| [findings-and-fixes.md](findings-and-fixes.md) | Severity-ranked findings and fixes |
| [verification.md](verification.md) | What was and was not verified |

Verdict scale: `ready` / `ready-with-findings` / `not-ready`.
