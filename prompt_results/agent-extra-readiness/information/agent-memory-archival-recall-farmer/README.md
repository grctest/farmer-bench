# Agent-memory archival-recall farmer — agent-readiness audit (re-run)

**Lens:** an agent must be able to recover overwritten memory entries from the bounded archive, and overflow and scratchpad clearing must be honest and observable — i.e. memory loss must never be silent.

**Persona:** an agent that overwrites its own notes repeatedly at a fixed seed (e.g. `--seed 1`), drives the archive past its 1,000-entry limit, pages it back by section and entry id, and persists/restores the session. Per operator constraint, **no live model provider was called and no fixed-seed dispatcher probe was run**; runtime behavior was not re-probed. Findings are derived from current source and docs.

## Verdict: NOT READY

The **engine** contract largely holds: `applyMemoryPatch` archives overwritten/deleted sections and structured entries, `appendArchiveEntry` bounds the archive at 1,000 and reports cumulative overflow, `paginateMemoryArchive` is stable and filter-first, `clearScratchpad` snapshots into `notes/scratchpad` when stamped, and the whole `MemoryState` (including archive and overflow) is serialized into every snapshot.

But the **agent-facing tool surface breaks the loop before the engine is reached**:

- `get_memory`'s generated closed schema does not declare `archive`, `section`, `entry_id`, `refs`, or `action`, so the dispatcher rejects exactly the arguments needed to page or recall the archive (`VALIDATION_ERROR`).
- `update_memory`'s generated schema declares none of `patch`, `scratchpad`, `deleteSection`, or `confirm_delete`; `scratchpad`/`deleteSection`/`confirm_delete` are rejected outright, and guarded deletions can never be confirmed. The provider-visible schema lists only `action`, `collateralValueCents`, `collateral_value_cents`, `limit`, `verb`.

So an agent conforming to the published tool schemas cannot drive archival recall, cannot write the scratchpad, and cannot confirm a guarded delete. Two engine-level gaps remain: a scratchpad overwrite through `applyMemoryPatch` is not archived, and an identical structured rewrite with reordered keys churns the archive.

## Stage documents

| # | Stage | Document | Headline |
|---|---|---|---|
| 1 | Archival recall | [01-archival-recall.md](01-archival-recall.md) | `paginateMemoryArchive` is correct and wired, but `get_memory`'s schema rejects `archive`/`section`/`entry_id`/`refs`/`action`, blocking the read path. |
| 2 | Patch discipline | [02-patch-discipline.md](02-patch-discipline.md) | Structured/legacy forms are disjoint in the engine, but the tool schema hides them and key-order rewrites churn the archive. |
| 3 | Observable overflow | [03-observable-overflow.md](03-observable-overflow.md) | Oldest dropped at 1,000 and `archiveOverflowCount` is honest and visible (prior gap resolved). |
| 4 | Scratchpad lifecycle | [04-scratchpad-lifecycle.md](04-scratchpad-lifecycle.md) | Day-boundary clear is correct; a scratchpad patch is unarchivable and now also unreachable at dispatch. |
| 5 | Persistence | [05-persistence.md](05-persistence.md) | Sections, entries, archive and overflow survive persist/restore. |

See [findings-and-fixes.md](findings-and-fixes.md) for severity-ranked findings and exact file/symbol fixes, including a "Resolved since prior audit" subsection.

## Evidence labels

- **source-verified** — read in this checkout (engine, tool registry, dispatcher, persistence, invariants).
- **schema-constant inspection** — the derived `TOOL_REGISTRY` schema constants were printed via a read-only import (no tool call, no model, no settlement, no test runner). Used only to confirm the static `fallbackInputSchema` derivation.
- **committed-doc** — cited `lat.md`/`README.md` contract.
- **runtime-probed** — none (no dispatcher probe; no `bun test`, per operator constraint).
- **historical** — CHANGELOG / prior report in this folder, treated as a lead only.
