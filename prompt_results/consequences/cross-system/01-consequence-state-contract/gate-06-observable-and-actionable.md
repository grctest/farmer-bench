# Gate 6 — Observable and actionable

**Required proof:** observation names cause, severity, affected ids, deadline and an `enablingTool` before loss is irreversible.

**Verdict: Partially functional** (source-verified). The observation pipeline validates tool references and ranks alerts, but two sampled consequences publish non-clearing or non-existent recovery hints (F-01-02, F-01-05), and a prior-year notice is dated in the current year (F-01-07).

## Trace tuple

| Trace element | Evidence |
|---|---|
| Public tool/action and schema | `get_observation` (`src/farmbench/tools/registry/observe.ts#observeToolEntries`, order 0) · `get_notices` · `get_herd_status` · `get_food_safety_status` (`src/farmbench/tools/registry/w3-read-tools.ts#w3ReadToolEntries`) |
| Registration and availability predicate | `src/farmbench/tools/registry.ts#TOOL_REGISTRY`; all are phase `'*'` reads |
| Handler | `src/farmbench/engine/observe.ts#buildObservation` (via `src/farmbench/tools/registry/observe.ts`) |
| Engine mutation | read-only; `src/farmbench/engine/observe-alerts.ts#noticeEnablingTool` normalizes notice hints and `#resolveEnablingTool` maps legacy aliases |
| Scheduler/Night caller | `src/farmbench/engine/observe.ts#buildObservation` is rebuilt per round by the provider loop; notices are written by Night systems |
| Persisted state | `NoticeState.enablingTool` · `AlertObservation.enablingTool` · `DeadlineObservation.enablingTool` |
| Observation/alert | `src/farmbench/engine/observe.ts#buildObservation` · `src/farmbench/engine/observe-alerts.ts#namedDeadlines`, `#herdDecisionProjection`, `#finalizeAlert` · `src/farmbench/providers/prompt.ts#buildDayPrompt` |
| Recovery action | the enabling tool named by the alert |
| Buyer/disposal gate | recovery hints resolve to registered tools via `src/farmbench/engine/enabling-tool-integrity.ts#validateRegisteredToolReference` |
| Ledger/NAV settlement | none (observation only) |
| Exact source symbol | `src/farmbench/engine/observe-alerts.ts#noticeEnablingTool`; `#namedDeadlines`; `src/farmbench/providers/prompt.ts#buildDayPrompt` |
| Evidence class | source-verified |

## What is verified

- `noticeEnablingTool` fills `enablingTool` from the explicit notice, the code map or the sales-alert map, then `resolveEnablingTool` maps legacy names; `finalizeAlert` re-validates the reference against the live registry and drops an invalid one (`src/farmbench/engine/observe-alerts.ts` lines 4562-4581, 4652-4672).
- `namedDeadlines` refuses to publish projections as deadlines (`projection:`, `weed_projection:`, `COMPACTION_PROJECTION_ID` filtered at lines 604-611) and validates each enabling tool (lines 612-623).
- `buildDayPrompt` ranks alerts (`alertPriority`), caps at `MAX_PROMPT_ALERTS = 25` with an 8-alert deadline floor, keeps enabling tools of retained alerts visible (`visibleToolNames`), and reports what was dropped (`alertsDropped`, `criticalAlertsDropped`, dropped deadline ids) instead of silently truncating (`src/farmbench/providers/prompt.ts` lines 221-225, 282-290, 321-344, 692-745, 927).

## Defects

- **F-01-05 (Medium):** `clear_honey_residue` succeeds with `enablingTool: 'honeyTradeBlocked'` (`src/farmbench/tools/registry/food-safety-residue-lab.ts` line 488). `honeyTradeBlocked` is an engine function (`src/farmbench/tools/livestock/registry-apiary-harvest.ts` line 36), not a registered tool, so the hint would fail `validateRegisteredToolReference` with `UNKNOWN_TOOL`; handler data is not passed through `finalizeAlert`, so the phantom hint reaches the agent.
- **F-01-02 (High):** the sale gate names `manage_livestock action:standstill_status` for `QUARANTINE_BLOCK` (`src/farmbench/engine/livestock-sale-gate.ts#livestockSaleEnablingTool`), but `standstill_status` is a read-only status action (`src/farmbench/tools/livestock/registry-livestock-followups.ts#standstillFollowup`). No tool clears a material-vector episode, so the disclosed recovery is not reachable.
- **F-01-07 (Low):** notice observations carry the correct `yearIndex` (`src/farmbench/engine/observe-views.ts` line 5192) but build `date` with `resolveDate(state.clock.yearIndex, notice.day, notice.phase)` (line 5194). A notice from a prior year is displayed with the current year's ISO date.

## Non-finding verified

- Caller-supplied grade/health/price attestation cannot reach settlement: `CALLER_ATTESTATION_ARG_KEYS` are echoed in `ignoredArgs` by `validateToolArgs` and by `src/farmbench/runner/dispatcher.ts#assertSourceDerivedArgs` (`src/farmbench/runner/tool-validation.ts` lines 77-105, 257-258, 317-326).
