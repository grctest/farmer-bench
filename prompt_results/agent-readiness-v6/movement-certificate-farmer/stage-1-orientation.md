# Stage 1 - Orientation

Are premises ids, movement history, certificates, paging cursors and active standstill clocks visible before a move or sale?

Evidence class: **source-verified**. Runtime **not re-probed**.

## Trace

| Gate | Public tool/action and schema | Registration / availability | Handler | Engine mutation | Night caller | Persisted state | Observation / alert | Ledger / NAV | Exact symbol | Evidence |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Observation | `get_observation` | `observe.ts#observeToolEntries` order 0 | `buildObservation` | none | - | - | alerts, deadlines, notices, herd summaries | none | `src/farmbench/engine/observe.ts#buildObservation` | source-verified |
| Herd status | `get_herd_status herd_id detail cursor limit` | `foundation.ts` order 1, phase `*` | herd view | none | - | premises, disease, quarantine, withdrawal, movements count, certificates | standstill fields | none | `src/farmbench/tools/registry/foundation.ts#foundationToolEntries` | source-verified |
| Movements | `get_livestock_movements herd_id cursor limit` | `foundation.ts` entry, paged | `movementPage(herd, cursor, limit)` | none | - | reads `herd.movements` | rows with kind/head/date/certificate/premises/animalIds, `nextCursor`, `total` | - | `src/farmbench/engine/livestock-movements.ts#movementPage`, `#HERD_MOVEMENT_PAGE` (50) | source-verified |
| Standstill | `manage_livestock action=standstill_status` | livestock group | `standstillStatus(herd)` | none | - | reads `herd.disease` | `active`, `pathogen`, `daysRemaining`, `reportable`, `movementBlocked` | - | `src/farmbench/engine/livestock-reportable.ts#standstillStatus` | source-verified |
| Chain audit | `get_chain_audit` | `foundation.ts` order 134, domain `chains` | `chainAuditReport(state)` | none | - | reads `state.chainAudit.records` | duty rows and summary | - | `src/farmbench/engine/chain-audit.ts#chainAuditReport` | source-verified |

## Assessment

The persona's pre-move reads all exist: movement rows with certificate ids and cursor paging, premises ids on the herd, a standstill read, and the chain-audit report. No finding at this stage.
