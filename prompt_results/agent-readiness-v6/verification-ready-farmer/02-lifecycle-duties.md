# 02 — Lifecycle duties

**Stage scope.** An agent should be able to act on each duty through the tool names the duty publishes (`husbandry_task`, `assign_task`, domain tools, `record_chain_audit`), with operator-minute and cash costs, automatic duty records where they exist, and Night window notices.

**Configuration.** seed 1 (recorded, not run); ruleset `realism_v1`; opening `buildStartingState` standard day 1 year 0; horizon 365 days × 4 phases. Evidence classes: all **source-verified**; runtime not re-probed.

## Gate result

| Gate | Result |
|---|---|
| Exposed | Pass — each duty names registered tools (`walkChain` resolves every tool name in `LIFECYCLE_CHAINS`) |
| Reachable | Pass — the named tools exist; `husbandry_task` is gated by `available: state.livestock.length > 0` and `prerequisite: 'livestock'`, `assign_task` requires an employed worker and external labour |
| Executed | Partial — the named tools run, but beside the three value-added/livestock producer paths no duty tool auto-records chain evidence; `record_chain_audit` downgrades a caller `complete` claim to `missing` when state evidence is absent |
| Effective | Fail — `dutyEvidenceFor` only recognises completed work orders; 25+ of the 31 duties have no work-order producer, so the duty cannot become complete (VRF-01) |
| Observable / recoverable | Partial — `get_lifecycle_duties` publishes `minutes`, `tools`, `consequence`; the operator-minute cost is never charged to owner hours (VRF-13); no deadline alert before Night (VRF-10) |
| Settled / durable | Partial — chain-audit rows persist in `state.chainAudit.records` and are bounded; but not year-scoped (VRF-07) |
| Repeatable / economical | Fail — a clean-audit season is not reachable because `traceable` is never true (VRF-01) |

## Full trace

| Component | Public tool / schema | Registration and availability | Handler | Engine mutation | Scheduler / Night caller | Persisted state and invariants | Observation / alert | Ledger / NAV | Source symbol | Evidence |
|---|---|---|---|---|---|---|---|---|---|---|
| Duty catalogue | `get_lifecycle_duties` | `observabilityToolEntries` → registry; phase `*` | `lifecycleDutiesTool` | none (read) | none | reads `LIFECYCLE_CHAINS`, `chainAuditReport` | returns `seasonStage`, `minutes`, `dueDay`, `enablingTool` | none | `src/farmbench/tools/registry/w3-read-tools.ts:600`, `src/farmbench/engine/lifecycle-chains.ts:349` | source-verified |
| Duty execution (livestock care) | `husbandry_task` (`action=husbandry`) | `animalCareToolEntries`; domain `livestock`, phase `M/A/E`, `available: livestock.length > 0`, `prerequisite: livestock` | `manageHusbandry` | records care cost, health effect; no chain-audit write | tick / tool call | state livestock/ledger | notices via alerts | published care cost | `src/farmbench/tools/registry/animal-care.ts:370` | source-verified |
| Duty execution (chores) | `assign_task` (`action=assign`) | `laborToolEntries`; domain `labor`, phase `M/A/E`, available only with employed worker + external labour | `assignTask` | creates a `taskAssignment`, binds hours/fatigue/pay | Night delegation settlement | `state.taskAssignments`, `state.labour` | task queue / review backlog alert | wages accrue | `src/farmbench/tools/registry/labor.ts:1132` | source-verified |
| Chain duty evidence record | `record_chain_audit` (`action=record_chain_audit`; `chainId`, `dutyId`, `status`, optional `evidenceTool`, `note`) | `foundationToolEntries` placeholder table; domain `chains`, phase `*` | `invokeE2` → `recordChainAudit` | validates `allDuties`/chain pair and `evidenceTool`; recomputes `status` from `dutyEvidenceFor` | none (tool only) | `state.chainAudit.records` capped at `MAX_CHAIN_AUDIT_RECORDS` (64); `assertChainAudit` in invariants | `get_chain_audit` reports the actual persisted row | none | `src/farmbench/tools/registry/foundation.ts:1293`, `src/farmbench/engine/chain-audit.ts:165` | source-verified |
| Auto-record (value-added) | via `process_value_added_batch` | domain value-added tool | engine helper | `recordChainAudit(chain='value-added', duty='cleanout', evidenceTool='process_value_added_batch')` | tool call | only duty that can be evidence-true outside crop work orders (`valueAddedProductionEvidence`) | chain report | none | `src/farmbench/engine/value-added-processing.ts:1213` | source-verified |
| Auto-record (livestock follow-ups) | via `manage_livestock` follow-ups | — | follow-up handlers | calls `recordChainAudit` for `health`, `feed-water`, `breed`, `records` | tool call | `hasEvidence` is always false (no work-order evidence) → persisted status is `missing`; `records`/`breed` are rejected by the `evidenceTool` check (VRF-08) | chain report | none | `src/farmbench/tools/livestock/registry-livestock-followups.ts:120`, `:359`, `:486` | source-verified |
| Night window notices | — | `createEventSystem` (`systems.ts:237`, always constructed by the facade with `events`) | `createEventSystem.run` | `lifecycleChainNotices(LIFECYCLE_CHAINS, clock, noticeIds)` | Night tick | notices persisted on `state.notices`; deduped by `NOTICE-CHAIN-<chain>-<year>-<stage>` | `get_observation` maps `CHAIN_WINDOW_OPEN/CLOSING` → `get_lifecycle_duties` | none | `src/farmbench/engine/events.ts:962`, `src/farmbench/engine/lifecycle-chains.ts:62` | source-verified |
| Operator minutes | — | read only | — | `chainTimeCostMinutes` / duty `timeCostMinutes` | **no caller charges these minutes** | no state mutation | published in `get_lifecycle_duties` | none | `src/farmbench/engine/lifecycle-chains.ts:481` | source-verified |

## Findings in this stage

- **VRF-01 (Critical)** — most duties can never become `complete` because `dutyEvidenceFor` only accepts completed work orders (or value-added production). See [03-chain-audits.md](03-chain-audits.md).
- **VRF-08 (Medium)** — livestock follow-up auto-writes use a mismatched `evidenceTool`, so `recordChainAudit` returns state unchanged with no error or notice.
- **VRF-13 (Medium)** — `timeCostMinutes` is published but never charged: `chainTimeCostMinutes` is only called by two readouts, and no writer consumes duty minutes (so a duty has no operator-hour cost despite the advertisement).
- **VRF-10 (Medium)** — no deadline/completeness alert before Night.

## Runtime status

Not re-probed. The Night window notices were verified in source only: `lifecycleChainNotices` returns notices only when `clock.phase === 'night'` and the stage is `open`/`closing`, and the events tick system is constructed by the facade with `events` present.
