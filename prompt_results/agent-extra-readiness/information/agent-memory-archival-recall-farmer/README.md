# Agent-memory archival & recall farmer — agentic readiness audit

Lens: **an agent must be able to recover overwritten memory entries from the
bounded archive, and overflow and scratchpad clearing must be honest and
observable.**

Prompt: `prompts/extra-prompts/information/17-agent-memory-archival-recall-farmer.md`
Seed: `1` (fixed). Evidence classes: `source-verified`, `engine-probed`,
`dispatcher-probed`. Re-probed 2026-12-29.

## Overall verdict

**NOT READY — the memory engine archives, bounds, stamps and persists
correctly, but the dispatcher tool boundary rejects the archive-recall and
scratchpad arguments, so an agent cannot exercise the documented contract.**

What works at source and in the seed-1 runtime:

- `applyMemoryPatch` archives every overwritten or deleted value with
  `reason` (`overwritten` / `deleted`) and the clock `archivedAt` stamp; an
  identical rewrite creates no archive churn (`probe-01`).
- `MEMORY_ARCHIVE_ENTRY_LIMIT` (1,000) is enforced, oldest entries drop first,
  and the cumulative `archiveOverflowCount` is surfaced
  (`probe-02`: 1005 legacy writes → 1,000 retained, overflow 4, oldest dropped).
- `clearScratchpad` clears at the day boundary and archives the old text under
  `notes` / `scratchpad` with reason `deleted` (`probe-03`).
- `update_memory` alone does not set `reflectionEligible` (`probe-03`).
- Sections, structured entries and the archive survive a run-store phase
  commit and a restored session can read them (`probe-04`).

Defects recorded in [findings-and-fixes.md](findings-and-fixes.md):

1. **Critical** — `get_memory` provider/dispatch schema drops `archive`,
   `section`, `entry_id`, `action` and `refs`; every archive page, section
   filter and ref-recall call returns `VALIDATION_ERROR`
   (`probe-01`, `probe-02`). The handler itself works when called directly.
2. **Critical** — `update_memory` rejects `deleteSection`, `scratchpad` and
   `confirm_delete`; the scratchpad cannot be written by an agent, and a
   bulk-delete confirmation is a dead end (`probe-01`, `probe-05`).
3. **Medium** — the only reachable `get_memory` shape returns the entire
   archive (all 1,000 entries) in one payload, so if the schema gap were
   bypassed the context cost would be unbounded by paging (`probe-02`).
4. **Low** — `lat.md/agent-memory.md` says scratchpad clearing fires on an
   `end_day` trigger; `end_day` is reflection-only and returns
   `NOT_IN_REFLECTION` outside the window — `advance_one_day` is the real day
   advance (`probe-03`).
5. **Low** — the scratchpad archive stamp records the *new* day (day 2), not
   the day the scratchpad text was live (day 1) (`probe-03`).

## Stage documents

| Stage | Document | Verdict |
|---|---|---|
| 1. Archival recall | [01-archival-recall.md](01-archival-recall.md) | **Fails** — engine pages correctly, dispatcher rejects `archive`/`entry_id`/`section` |
| 2. Patch discipline | [02-patch-discipline.md](02-patch-discipline.md) | Works in engine/partial — forms disjoint, no churn; `deleteSection`/`scratchpad`/`confirm_delete` unreachable |
| 3. Observable overflow | [03-observable-overflow.md](03-observable-overflow.md) | Engine works; overflow is visible only if the archive can be read |
| 4. Scratchpad lifecycle | [04-scratchpad-lifecycle.md](04-scratchpad-lifecycle.md) | Engine works; scratchpad write/clear not reachable; `end_day` doc drift |
| 5. Persistence | [05-persistence.md](05-persistence.md) | Works — sections, entries and archive round-trip through the run store |

## Supporting evidence

- [verification.md](verification.md) — source anchors, live-caller chains,
  probe summary, and the 365-day live-run limitation.
- [findings-and-fixes.md](findings-and-fixes.md) — severity-ranked findings with
  exact file/symbol-level fixes and regression scenarios.
- `probes/` — fixed-seed (`--seed 1`) probes and recorded outputs:
  - `probe-01-archive-recall-and-patch.seed1.{ts,out}`
  - `probe-02-archive-overflow.seed1.{ts,out}`
  - `probe-03-scratchpad-lifecycle.seed1.{ts,out}`
  - `probe-04-persistence.seed1.{ts,out}`
  - `probe-05-confirm-delete-deadend.seed1.{ts,out}`

## Method

- Evidence classes: `source-verified` for anchors and caller chains;
  `engine-probed` and `dispatcher-probed` for the seed-1 probe outputs.
- Every probe loads the real catalog via `loadCatalogBundle()` and starts from
  `createRun({ seed: '1', catalog })`; dispatcher probes use `createSession`
  and `invokeTool` from `src/farmbench/runner/dispatcher.ts`.
- No live model provider was invoked. No 365-day live run was executed (a
  simulated day costs ~10 s+); the committed seed-1 reference artifact
  (`docs/reference/scripted-year-baseline.json`) records only outcome, NAV and
  final state hash, so it provides no archival-memory evidence.
