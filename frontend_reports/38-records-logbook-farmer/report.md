# The records-and-logbook farmer

## Verdict
Playable with manual fallback: the records, filing, verification and chain-audit tools are all in Manual, but Guided Farm has no recordkeeping action, coverage view or due-filing surface, so an evidence-first playthrough is expert-only.

## Player loop
1. Read records coverage, retained entries, due work and filing deadlines before an audit samples them.
2. File a log entry for every recordable action with actor, action, target and note.
3. Close coverage gaps: compare completed work orders to filed entries and backfill where allowed.
4. File required reports (NMP/MMP) on the current clock; avoid lateness penalties.
5. Run verification, chain audits and document closure; fix missing-record findings.
6. Reconcile avoided penalties, audit credit, rework and fees over the season.

## Required actions
- Orientation: `get_records_status`, `get_observation`, `get_upcoming_obligations`.
- Filing: `file_log_entry` (actor, action, target, note).
- Gap closure: `verify_field` with auto-recorded work orders; compare with ordinary completion.
- Filings: `file_report`, `get_nmp_status`, `get_mmp_status`.
- Verification: `record_chain_audit`, `get_chain_audit`, `get_records_status`.
- Documents: `close_program_documents`.

## UX coverage
| Action | Guided Farm | Manual | AI | Gap |
|---|---|---|---|---|
| `get_records_status` | Missing | Yes (read-only, inbox) | Job only | No coverage/gap dashboard anywhere |
| `file_log_entry` | Missing | Yes (free text) | Job only | No "file this completed chore" flow |
| Work-order gap closure | Missing | Partial (work order list is read-only text) | Job only | Completed work orders are not linked to log entries |
| `file_report` | Missing | Yes | Job only | No requirement discovery or deadline view |
| `get_nmp_status` / `get_mmp_status` | Missing | Yes (inbox) | Job only | No status cards |
| `get_upcoming_obligations` | Partial (Journal deadlines) | Yes | Job only | No enabling tool in Guided |
| `verify_field` | Missing | Yes, free-text field id | Job only | No verification checklist |
| `record_chain_audit` / `get_chain_audit` | Missing | Yes, free-text duty ids | Job only | No duty status list |
| `close_program_documents` | Missing | Yes | Job only | No document closure flow |

## Critical gaps
1. **The persona has zero Guided Farm coverage.** The catalog (`src/_astro/src/game/action-catalog.ts:41`) contains no records, filing, verification or audit action.
2. **No coverage view.** Records coverage and due work are only returned as raw inbox text; there is no "X of Y recordable actions documented" or list of unfiled work.
3. **Manual filing is free text.** The player must remember which work order, target and actor to cite; no row in the work-order list offers "File entry".
4. **No deadline-to-filing link.** Guided deadlines show kind/days/amount (`src/_astro/src/components/game/journal-panel.tsx:261-285`) but not the filing tool, and Manual's deadline chips are the only shortcut.
5. **No audit-readiness view.** Chain audit duties, verification findings and missing-record rework are separate raw tools; nothing aggregates them before an inspection.
6. **The AI cockpit is generic** and cannot be configured for a records persona or steered (`src/_astro/src/islands/AIScreen.tsx`).

## Recommended UX
1. Add a **Records** card to Guided: coverage percentage, unfiled completed work orders with "File entry", due filings with deadlines, and audit-readiness status.
2. Auto-file eligible completed work orders (or offer a one-click batch) and show the resulting entries in a retained log list.
3. Turn deadlines into rows with a "File now" action that opens the correct form prefilled.
4. Add a **Verification** panel: run verification on a field, show findings and priced rework, and link each finding to the fix.
5. Add a **Chain audit** list of duties with status and a record action per duty.
6. Add a documents/program closure checklist.
7. Expose duty ids and work orders as entity options in Manual.

## Priority
P1 - High. Recordkeeping underpins every other enterprise, and the generic path is entirely absent from Guided while all tools already exist.

## Acceptance script
1. Start a fixed-seed 365-day farm.
2. Guided: open Records and verify coverage, unfiled work and due filings.
3. Complete a work order, then file its entry from the Records card; verify coverage increases and the entry is retained.
4. File an NMP/MMP report before its deadline and verify no penalty posts; file another late and verify the penalty appears once.
5. Run verification on a field with a missing record; verify the finding is shown with its priced rework and a fix action.
6. Record a chain audit duty and verify it appears with status in the audit list.
7. Close a program's documents and verify the checklist completes.
8. Manual: confirm duty and work-order pickers exist.
9. AI: launch a generic run and confirm no records-persona configuration or intervention exists.

## Core dependencies (out of scope)
- M-38-1: `allDueRecords` matches by action/targetId only, so one log entry can clear several work orders (Medium).
- M-38-3 is intentional design; do not re-report.
- All required tools exist in `TOOL_REGISTRY`.
