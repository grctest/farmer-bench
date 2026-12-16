# Agent-memory archival-recall farmer — agent-readiness audit

Lens: an agent must be able to recover overwritten memory entries from the bounded archive, and overflow and scratchpad clearing must be honest and observable. Persona: an agent that overwrites its own notes repeatedly at a fixed seed, drives the archive past its limit, pages it back, and persists/restores the session.

**Verdict: READY-WITH-GAPS.** Overwritten and deleted section/entry values are archived with reason and stamp, the archive is bounded at 1,000 with a cumulative overflow count, pagination is stable and filter-first, and the whole memory object persists in snapshots. One gap: overwriting the scratchpad through `update_memory` is not archived, unlike every other overwrite.

## Stage documents

| # | Stage | Document | Headline |
|---|---|---|---|
| 1 | Archival recall | [01-archival-recall.md](01-archival-recall.md) | `paginateMemoryArchive` returns old values with reason/stamp and overflow. |
| 2 | Patch discipline | [02-patch-discipline.md](02-patch-discipline.md) | Structured/legacy forms are disjoint; identical rewrites add no churn. |
| 3 | Observable overflow | [03-observable-overflow.md](03-observable-overflow.md) | Oldest dropped at 1,000; `archiveOverflowCount` accumulates. |
| 4 | Scratchpad lifecycle | [04-scratchpad-lifecycle.md](04-scratchpad-lifecycle.md) | Night clear archives with a stamp; a scratchpad patch does not. |
| 5 | Persistence | [05-persistence.md](05-persistence.md) | Memory JSON is in the snapshot and the memory table. |

See [findings-and-fixes.md](findings-and-fixes.md).

## Evidence labels

**source-verified** = read in this checkout; **committed-artifact** = committed doc/artifact; **runtime-probed** = executed here (none; no targeted test was indispensable); **historical** = CHANGELOG/lat.md past change.
