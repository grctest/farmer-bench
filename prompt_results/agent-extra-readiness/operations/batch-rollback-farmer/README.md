# Batch-rollback farmer — agent-readiness audit

Lens: **a failed batch restores every mutable seam that the snapshot actually captures.** Persona: an
AI agent playing a fixed-seed (`--seed 1`) 365-day season through the public tool surface, submitting
an intra-batch probe (early calls mutate grid + work-order state, a later call fails) and comparing the
same session's state immediately before and after the failed batch.

**Verdict: NOT-READY for this lens.** The snapshot/restore pair is real and the restore is complete
for the seams it captures, but `invokeBatch` never calls it: a failing step is returned as a normal
`{ ok:false }` envelope, the loop continues to later calls, and every mutation stays committed.
`restoreSessionMutable` is published through the dispatcher barrel but has no production caller.
Per the prompt's rule, a published helper with no live caller and an advisory-only record are findings,
not passes.

The working tree has **partially corrected the docs** since the prior audit: `lat.md/tools.md` now
states there is no batch-level rollback and that `restoreSessionMutable` is unused, and it relocates
the 12-call cap to the session layer. The correction is incomplete — `lat.md/tools.md:3` and
`lat.md/runner-internals.md#Session snapshots and perturbation` still promise transactional batches —
so the docs now contradict each other. See "Resolved since prior audit" in
[findings-and-fixes.md](findings-and-fixes.md).

## Stage documents

| # | Stage | Document | Headline |
|---|---|---|---|
| 1 | Orientation | [01-orientation.md](01-orientation.md) | Observation shows farm state; no session-state or batch-preview read. |
| 2 | Snapshot | [02-snapshot.md](02-snapshot.md) | 20 fields captured; grid deep-cloned, `run` by reference, several mutable seams omitted. |
| 3 | Batch execute | [03-batch-execute.md](03-batch-execute.md) | Every step re-enters the full guard chain in order; no batch call-count cap. |
| 4 | Failure trigger | [04-failure-trigger.md](04-failure-trigger.md) | A failure neither aborts nor skips later calls. |
| 5 | Restore | [05-restore.md](05-restore.md) | `restoreSessionMutable` restores all captured seams but is never called in production. |
| 6 | Grid residue | [06-grid-residue.md](06-grid-residue.md) | Grid clone/restore is correct but unreachable; `gridWorld.lastStats` is uncaptured. |
| 7 | Resume/carry-over residue | [07-resume-carryover-residue.md](07-resume-carryover-residue.md) | `run` by reference would revert carry-over; no in-batch mutation guard; not observable. |
| 8 | Evidence and settlement | [08-evidence-settlement.md](08-evidence-settlement.md) | `rolledBack`/`failedIndex` envelope fields are dead; docs contradict code. |

See [findings-and-fixes.md](findings-and-fixes.md) for severity-ranked findings (2 High, 3 Medium,
2 Low) and exact file/symbol fixes.

## Method and evidence labels

- **source-verified** — read directly in this checkout (`src/`, `lat.md/` as of this audit).
- **working-tree** — an uncommitted doc edit present in this checkout (verified with `git diff`).
- **committed-artifact** — committed doc/artifact.
- **historical** — prior report in this folder, stale `lat.md/.cache` snapshot, or UX e2e spec used only as a lead.
- **runtime-probed** — none. Per operator constraint no tests or fixed-seed dispatcher probe were run;
  runtime behavior was **not re-probed**. All findings rest on static file/symbol evidence with an
  explicit live-caller chain, as the prompt requires.

Read set: all non-test `lat.md/*.md` docs (excluding `plans/`, `deferred/`, `lat.md/tests/**`,
`lat.md/.cache/**`) plus root `README.md`, with focus on `runner-internals#Session snapshots and
perturbation`, `tools#Dispatcher sessions`, `scheduler#Carry-over and resume`, `design-decisions#
Immutable state`, `state-seams`, `persistence`, and `spatial-realism#Grid snapshots`.
