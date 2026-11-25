# Stage 2 — Lifecycle duties — verification-ready farmer

## Stage verdict

Partially functional.

## Scope

Execute the actual tools named by each duty (e.g. `husbandry_task`, `assign_task`, domain actions); use `record_chain_audit` only with a valid `chainId`/`dutyId` and status; trace operator-minute/cash costs and Night notices. Do not invent a generic duty-execution tool.

## Evidence chain

| Link | Current source | Status | Evidence |
|---|---|---|---|
| Registry entry + phase | `record_chain_audit` `foundation.ts:163`, M/A/E; `get_lifecycle_duties` `w3-read-tools.ts:557` | Exposed | source-verified |
| Provider schema / fallback / aliases | `chainId`, `dutyId`, `status`, `evidenceTool`, `note` validated | Admits keys | source-verified |
| Dispatcher validation | `allDuties()`/`LIFECYCLE_CHAINS` validation `foundation.ts:753-777` | Enforced | source-verified |
| Handler | `recordChainAudit` `chain-audit.ts:95` | Real handler | source-verified |
| Engine mutation | bounded row append; chain time via `chainTimeCostMinutes` | Mutates | source-verified |
| Scheduler / Night caller | `lifecycleChainNotices` `events.ts:445`; `chainSeasonStage` | Runs | source-verified |
| Persisted state / invariants | chain audit rows; `assertStateInvariants` | Guarded | source-verified |
| Observation | `get_chain_audit` reports latest row per duty | Observable | source-verified |
| Ledger / NAV / scoring | duty minute cost published, not charged as cash | Partial | source-verified |

## Positive path

A valid `chainId`/`dutyId` pair passes `allDuties()` validation and `recordChainAudit` persists a bounded row; domain tools (e.g. `husbandry_task`) perform the real work and are named as duty tools.

## Negative / guard path

Invalid chain/duty pairs return a rejection listing `allowedChainIds`/`allowedDutyIds`. There is no generic duty-execution tool; the agent must call each advertised domain action. Production work does not automatically write a chain-audit row, so an agent that only works the field leaves a missing row.

## Exact citations

- `src/farmbench/tools/registry/foundation.ts#record_chain_audit` (`:163`)
- `src/farmbench/engine/chain-audit.ts#recordChainAudit` (`:95`)
- `src/farmbench/engine/lifecycle-chains.ts#allDuties` (`:428`)
- `src/farmbench/engine/lifecycle-chains.ts#lifecycleChainNotices` (`:62`)
- `src/farmbench/engine/events.ts` (`:445`)

## Evidence labels

source-verified; no runtime probe.

## Stage findings

| ID | Severity | Finding |
|---|---|---|
| V-01 | Medium | Production actions do not auto-record chain duty evidence. |
