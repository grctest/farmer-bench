# 01 — Orientation

**Stage scope.** `get_lifecycle_duties`, `get_chain_audit`, `get_records_status`, `get_task_queue`, `get_observation` must disclose duty windows, missing chain rows, completed work lacking records, critical unreviewed tasks, and the next enabling tool — before Night.

**Configuration.** seed 1 (recorded, not run); ruleset `realism_v1`; opening `buildStartingState` standard day 1 year 0; horizon 365 days × 4 phases. Evidence classes: all **source-verified**; runtime not re-probed.

## Gate result

| Gate | Result |
|---|---|
| Exposed | Pass — all five reads are single registered entries, provider-visible, correct domain and phase |
| Reachable | Pass — all are phase `*` with no `available` gate and no prerequisite domain |
| Executed | Pass — each handler reads persisted state and returns it unchanged |
| Effective | Partial — reads distinguish "not audited"/`missing` from durable evidence, but `get_lifecycle_duties` gives every duty `dueDay = chain.seasonEndDay`, the same value (VRF-10) |
| Observable / recoverable | Partial — `get_observation` alerts on unrecorded completed work and critical unreviewed tasks, but not on unreviewed/absent chain-audit rows; no deadline alert before Night (VRF-10) |
| Settled / durable | n/a (reads only) |
| Repeatable / economical | Pass (idempotent reads) |

## Full trace

| Component | Public tool / schema | Registration and availability | Handler | Engine / persistence | Observation / alert | Ledger / NAV | Source symbol | Evidence |
|---|---|---|---|---|---|---|---|---|
| Lifecycle duty read | `get_lifecycle_duties` (`action=get_lifecycle_duties`, optional `chainId`/`chain_id`; generated schema) | `w3ReadToolEntries` → `observabilityToolEntries` → `TOOL_REGISTRY`; domain `observe`, phase `*`, `readOnly: true`, order 2.03 | `lifecycleDutiesTool` | reads `LIFECYCLE_CHAINS` + `AQUACULTURE_SEASON_CHAIN`, `allDuties`, `chainAuditReport`, `chainSeasonStage`, `chainTimeCostMinutes` | returns chain `seasonStage`, `totalMinutes`, per-duty `status`, `dueDay`, `enablingTool` | none | `src/farmbench/tools/registry/w3-read-tools.ts:603`, `src/farmbench/engine/lifecycle-chains.ts:349` | source-verified |
| Chain audit read | `get_chain_audit` (`action=get_audit`) | `foundationToolEntries` placeholder table → `invokeE2`; domain `chains`, phase `*` | `get_chain_audit` branch | `chainAuditReport(state)` → rows/records/summary/`traceable` | rows statuses + counts + last audit date | none | `src/farmbench/tools/registry/foundation.ts:208`, `src/farmbench/engine/chain-audit.ts:45` | source-verified |
| Records status read | `get_records_status` (`action`, optional `limit`; closed schema) | `recordsToolEntries`; domain `documents`, phase `*`, `readOnly: true`, order 99.2 | `get_records_status` | `operationsLogCoverage`, `recordsDue`, last 20 log entries | `coveragePct`, `due[]`, `entries[]` | none | `src/farmbench/tools/registry/records.ts:69`, `src/farmbench/engine/operations-log.ts:323`, `:328` | source-verified |
| Verification status read | `get_verification_status` (`action`) | `recordsToolEntries`; domain `documents`, phase `*`, `readOnly: true`, order 99.3 | `get_verification_status` | `verificationFieldsFor(state)`, `cleanAuditCreditCents(state)` | `checks`, `issues`, `missingRecords`, `auditReady`, `unmetPrerequisites` | none | `src/farmbench/tools/registry/records.ts:94`, `src/farmbench/engine/verification.ts:841` | source-verified |
| Task queue read | `get_task_queue` (`action`, optional `status`) | `delegationToolEntries`; domain `labor`, phase `*` (read-only by `get_` prefix), order 115 | `get_task_queue` | filters `state.taskAssignments` with defined status, last 50; `delegationView(state).supervisors` | task status/manager/review state; no critical-unreviewed aggregate (that lives in `get_observation`) | none | `src/farmbench/tools/registry/delegation.ts:139` | source-verified |
| Briefing observation | `get_observation` | `observeToolEntries`; domain `observe`, phase `*` | `buildObservation` | `observe-views.ts` alert fan-in incl. `operationsLogAlerts` and `reviewBacklogAlert` | alerts: `records:<workOrderId>` (medium) and `crew:review_backlog` (medium, `enablingTool: get_task_queue`); verification alert only when outcomes exist | none | `src/farmbench/engine/observe.ts:5509`, `src/farmbench/engine/observe-views.ts:7549`, `:7609`, `src/farmbench/engine/operations-log.ts:348` | source-verified |

## Schema / registry parity

- `get_lifecycle_duties`, `get_chain_audit` and `get_records_status` are generated through `fallbackInputSchema`; `chainId` is retained for the read tool through the description word "chain" (`src/farmbench/tools/registry.ts:352`).
- No duplicate registry entry: each name occurs once as a tool definition; aliases go through `ALIAS_TOOL_ENTRIES`.
- `availableToolsForState` applies phase (`isToolAvailableInPhase`, `src/farmbench/tools/registry-types.ts:148`), `available`, `prerequisite`, and the `LIVESTOCK_ONLY_TOOLS` gate; none of the five is hidden on the standard opening.

## Findings in this stage

- **VRF-10 (Medium)** — `get_observation` does not warn that chain-audit rows are missing or that a chain window is about to close; `get_lifecycle_duties` publishes `dueDay = chain.seasonEndDay` for every duty. The daily briefing is therefore silent about the persona's primary obligation unless the agent proactively calls `get_chain_audit` / `get_lifecycle_duties`.

## Runtime status

Not re-probed. No dispatcher run, seed-1 run or model session was executed.
