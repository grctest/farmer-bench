# Stage 1 — Orientation — verification-ready farmer

## Stage verdict

Partially functional.

## Scope

Use `get_lifecycle_duties`, `get_chain_audit`, `get_records_status`, `get_task_queue` and `get_observation` to discover duty windows, missing rows, completed work lacking records, critical unreviewed tasks and enabling tools before Night.

## Evidence chain

| Link | Current source | Status | Evidence |
|---|---|---|---|
| Registry entry + phase | `get_lifecycle_duties` `w3-read-tools.ts:557`; `get_chain_audit` `foundation.ts:131`; `get_records_status` `records.ts` | Exposed | source-verified |
| Provider schema / fallback / aliases | duty/chain/dutyId aliases via fallback keys | Admits keys | source-verified |
| Dispatcher validation | `validateToolArgs`; `availableToolsForState` | Enforced | source-verified |
| Handler | `w3-read-tools.ts:567-593` composes `LIFECYCLE_CHAINS` and `chainTimeCostMinutes` | Real read | source-verified |
| Engine mutation | None (read-only) | N/A | source-verified |
| Scheduler / Night caller | `lifecycleChainNotices` in `events.ts:445` at Night | Runs | source-verified |
| Persisted state / invariants | chain rows via `chainAuditReport` | Guarded | source-verified |
| Observation | `chainAuditReport` in `verification.ts:559`; `operationsLogAlerts` in `operations-log.ts:265` | Partial | source-verified |
| Ledger / NAV / scoring | no cash at orientation | N/A | source-verified |

## Positive path

`get_lifecycle_duties` publishes chains with `seasonStage: chainSeasonStage(...)`, `totalMinutes: chainTimeCostMinutes(...)`, duties and enabling tools; `chainAuditReport` and `operationsLogAlerts` surface missing rows and record gaps.

## Negative / guard path

Chain-window deadlines are night-only via `lifecycleChainNotices`; `namedDeadlines` in `observe-alerts.ts` does not carry `chain_window`/`compliance_filing` entries for the three interactive phases, so the agent can miss a duty window until Night.

## Exact citations

- `src/farmbench/tools/registry/w3-read-tools.ts` (`:557`, `:567`)
- `src/farmbench/tools/registry/foundation.ts` (`:131`)
- `src/farmbench/engine/lifecycle-chains.ts#chainSeasonStage` (`:33`)
- `src/farmbench/engine/lifecycle-chains.ts#chainTimeCostMinutes` (`:473`)
- `src/farmbench/engine/events.ts` (`:445`)
- `src/farmbench/engine/operations-log.ts#operationsLogAlerts` (`:265`)

## Evidence labels

source-verified; no runtime probe.

## Stage findings

| ID | Severity | Finding |
|---|---|---|
| V-05 | Medium | No interactive-phase chain-window/compliance-filing deadline in observation. |
