# Stage 1 - Orientation

Fixed setup: seed 42, standard ruleset, standard opening scenario, 365-day
horizon. Runtime not re-probed. Evidence class: **source-verified**.

## Verdict

**Fully functional.** All five named reads exist once, are provider-visible
and phase-open, and they separate published duties (with enabling tools and
due days) from recorded evidence (audit rows, log gaps, task review state).

## Evidence matrix

| Gate | Public tool/action | Schema/registration | Handler | Mutation | Scheduler/Night caller | Persisted state/invariants | Observation/alert | Ledger/NAV | Exact source symbol | Class |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Exposed | `get_lifecycle_duties` | order 2.03, `observe`, `*`, readOnly | `lifecycleDutiesTool` | none | - | reads `chainAudit` | duties, tools, dueDay, status | - | `src/farmbench/tools/registry/w3-read-tools.ts:602-683` | source-verified |
| Exposed | `get_chain_audit` | order 134, `chains` | foundation dispatch | none | - | reads `chainAudit` | rows + summary + traceable | - | `src/farmbench/tools/registry/foundation.ts:197-203, 1134-1136` | source-verified |
| Exposed | `get_records_status` | order 99.2, `documents`, `*`, readOnly | records entry | none | - | reads operations log | coverage, last 20 entries, due | - | `src/farmbench/tools/registry/records.ts:57-92` | source-verified |
| Exposed | `get_task_queue` | delegation group | delegation entry | none | - | reads `taskAssignments` | queue view | - | `src/farmbench/tools/registry/delegation.ts:136` | source-verified |
| Exposed | `get_observation` | order 0, `*` | `observeToolEntries` | none | - | - | alerts, deadlines, notices | - | `src/farmbench/tools/registry/observe.ts:315`; `observe.ts#buildObservation` | source-verified |
| Observable | deadlines | - | - | - | - | - | duty `dueDay` = chain season end; records due alerts | - | `w3-read-tools.ts:665`; `operations-log.ts#operationsLogAlerts` | source-verified |

## Trace

- `get_lifecycle_duties` walks `LIFECYCLE_CHAINS` plus the unpublised
  `AQUACULTURE_SEASON_CHAIN`, joins each duty to the latest chain-audit row,
  and publishes `minutes`, `tools`, `consequence`, `status`, `dueDay`
  (the chain season end), `lastDay` and an `enablingTool`
  (`w3-read-tools.ts:604-683`). It labels the aquaculture chain
  `catalogPublished: false`.
- `get_chain_audit` returns `chainAuditReport(state)`: latest row per duty,
  complete/missing/waived totals and `traceable`
  (`chain-audit.ts:41-98`; `foundation.ts:1134-1136`).
- `get_records_status` returns `operationsLogCoverage`, the last 20 entries
  and `recordsDue` (`records.ts:57-92`), which is exactly the distinction
  between published duty and completed-but-unrecorded work.
- `get_task_queue` and `get_observation` expose unreviewed tasks and the
  alert/deadline wall; notices from the chain window are emitted on Night
  ticks and carried into the next read (`lifecycle-chains.ts:62-89`).

## Friction

- Duty deadlines are a single chain-level season end, not per-duty windows,
  so "before Night" visibility is coarse (`w3-read-tools.ts:665`).
- `get_records_status` shows only 20 entries, which is below the 120-entry
  retention and can hide a relevant row.
