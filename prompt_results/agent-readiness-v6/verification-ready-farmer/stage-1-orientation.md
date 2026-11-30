# Stage 1: orientation (verification-ready, v6 re-run)

**Verdict:** Functional (source-only). Audit control: seed 1 (recorded, not executed), `standard`, `standard`, 365 days / 1460 ticks; runtime not re-probed.

## Evidence matrix

| Gate | Public tool / symbol | Current source | Settlement / invariant | Evidence |
|---|---|---|---|---|
| Exposed | `get_lifecycle_duties`, `get_chain_audit`, `get_records_status`, `get_task_queue`, `get_observation` | `tools/registry/w3-read-tools.ts#w3ReadToolEntries`, `tools/registry/observability.ts#observabilityToolEntries` | read-only | source-verified |
| Reachable | `LIFECYCLE_CHAINS`, `allDuties`, `chainTimeCostMinutes` | `engine/lifecycle-chains.ts` (callers in `foundation.ts`, `care.ts`, `events.ts`, `w3-read-tools.ts`) | active-domain gating | source-verified |
| Observable | duty windows and deadlines before Night | `lifecycleChainNotices`, `chainSeasonStage` (`lifecycle-chains.ts`), `operationsLogAlerts` (`operations-log.ts`) | `buildObservation` (`engine/observe.ts`) | source-verified |

## Trace

`TOOL_REGISTRY` → `providerVisibleTools`/`exportToolSchemas` → `availableToolsForState` → the five orientation reads are registered in the w3-read, observability, foundation and scheduler groups. `LIFECYCLE_CHAINS`/`allDuties` publish each duty's window and enabling tool names; `chainSeasonStage` and `lifecycleChainNotices` feed `createEventSystem` (`engine/events.ts`), and `operationsLogAlerts` plus `buildObservation` surface missing rows, completed work lacking records and critical unreviewed tasks before Night. Reads distinguish published duties from filed evidence. No state mutation or invariant is at risk here.

Finding links: [V-04](../findings-and-fixes.md#v-04--chain-audit-read-and-write-are-split-across-helpers-in-one-registry-group).

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. **Partially functional** — still-open finding(s) V-04 map to this stage (see `findings-and-fixes.md`). Implementation context: New/relevant symbols: `src/farmbench/engine/delegation.ts#FOREMAN_CRITICAL_OVERRIDE_MIN_SCORE`, `src/farmbench/engine/reputation.ts#regulatorStandingView`.
Changed files: `src/farmbench/engine/delegation.ts`, `src/farmbench/engine/reputation.ts`, `src/farmbench/engine/workforce.ts`, `src/farmbench/engine/observe-alerts.ts`. Historical stage analysis above is retained; no runtime probe was run.
