# Stage 1 — Orientation (`manage_herd_work action=status`, `get_herd_status`, `get_welfare_report`, `track_condition`)

**Stage verdict: Partially functional.** Reads are live and cover sessions, resistance, fridge, efficacy, weights, condition and drench history; the `status` result does not itself name the next session or its enabling tool (HWM-07). All claims below are **source-verified**; runtime not re-probed.

## Evidence matrix

| Gate | Status | Exact source symbol | Evidence class | Notes |
| --- | --- | --- | --- | --- |
| Exposed | Pass | `src/farmbench/tools/registry/herd-work.ts#herdWorkToolEntries`; `src/farmbench/tools/registry.ts#TOOL_REGISTRY` (spread at line 142) | source-verified | Exactly one `manage_herd_work` entry (order 116.1, domain `livestock`, action `manage_herd_work`, phase `M/A/E`); no placeholder/shadow entry. |
| Exposed (schema caveat) | Fail for full arg surface | `src/farmbench/tools/registry.ts#fallbackInputSchema`, `#mutationToolArgKeys`; `src/farmbench/providers/prompt.ts#CORE_TOOL_ARGUMENTS` | source-verified | Exported properties reduce to described words (`herd_id`, `session_id`, `product_id`, `action`, `verb`, `dry_run`); `kind`/`day`/FEC args are absent; cheat-sheet is `['herdId','sessionId']` (HWM-03). |
| Reachable | Pass | `src/farmbench/tools/registry.ts#availableToolsForState`, `#LIVESTOCK_ONLY_TOOLS` | source-verified | `manage_herd_work` gated by `hasDomain(state,'livestock')`; no `available`/`prerequisite` on the entry; dispatcher phase/state gates at `src/farmbench/runner/dispatcher.ts#invokeToolCore`. |
| Executed | Pass | `src/farmbench/tools/registry/herd-work.ts#herdWorkToolEntries` `case 'status'` | source-verified | `status` is a pure read returning `sessions`, `drenchResistance`, `lastDrenchProduct`, `fridgeTempC`, `fridgeExcursions`, `vaccineEfficacy`, and `alerts` (IDs only). |
| Effective | Partial | same as above; `src/farmbench/tools/registry/foundation.ts#herdStatus` | source-verified | Values come from `herdWorkFor(state)` and `vaccineEfficacy`, not caller labels; but no next-session/action hint is returned (HWM-07). |
| Observable and recoverable | Partial | `src/farmbench/engine/herd-work.ts#herdWorkAlerts`; `src/farmbench/engine/observe-views.ts#allAlerts` (line 5073); `src/farmbench/engine/observe.ts#buildObservation` herd-work view (lines 665–686) | source-verified | Full alerts (with `enablingTool: 'manage_herd_work'`) and a bounded `herdWork` view are published; `status` returns only `alert.id`; `namedDeadlines` omits herd-work sessions (HWM-07). |
| Settled and durable | Pass (read-only) | `src/farmbench/engine/state/invariants-extra.ts#assertHerdWorkState` | source-verified | Read tools do not mutate; session caps, unique ids, fridge bounds, resistance bounds are invariant-checked when the seam exists. |
| Repeatable and economical | Pass | `src/farmbench/tools/registry/animal-care.ts#getWelfareReport`, `#trackCondition` | source-verified | `get_welfare_report` derives score/band and `bcsTrend`; `track_condition mode=start|stop` seeds/clears bounded 14-entry history; repeatable reads, no cash effect. |

## Complete trace

**Public tool/action and exact schema (source-verified).** `manage_herd_work` accepts `action` or `verb` via `stringArgAny`; `status` needs no other argument. Registry entry is generated-schema (no declared `inputSchema`), so its provider surface is `fallbackInputSchema` narrowed by `mutationToolArgKeys` (`src/farmbench/tools/registry.ts#fallbackInputSchema`); dispatch validation uses the broad domain schema `validationSchemaFor('livestock', true)` (`#validationSchemaFor`) plus `normalizeToolArgKeys` (`src/farmbench/tools/registry-types.ts#normalizeToolArgKeys`). `get_herd_status` declares `herd_id`, `detail` (`herd|cohort|individual`), `cursor`, `limit≤25` (`src/farmbench/tools/registry/foundation.ts#PLACEHOLDER_TOOLS`). `get_welfare_report` (`src/farmbench/tools/registry/animal-care.ts`, order 91) accepts `herdId`. `track_condition` (order 91.5) accepts `herdId`, `mode=start|stop`, `available: state.livestock.length>0`, `prerequisite:'livestock'`, phase `M/A/E`.

**Registration and availability predicate (source-verified).** `TOOL_REGISTRY` uniqueness is asserted at `src/farmbench/tools/registry.ts#TOOL_BY_NAME`; `providerVisibleTools` filters via `isAgentAdmitted`; `availableToolsForState` admits `manage_herd_work` only when livestock domain is active. Dispatcher adds phase lock, `LIVESTOCK_ONLY_TOOLS` domain gate, and 3-strike call lock (`src/farmbench/runner/dispatcher.ts#invokeToolCore`).

**Handler (source-verified).** `case 'status'` calls `herdWorkFor(state)`, then `vaccineEfficacy(state)` and `herdWorkAlerts(state).map(a=>a.id)`. `herdStatus` in foundation.ts calls `herdWorkFor(state)` and publishes per-herd `drench.resistance`, `drench.lastProduct`, `fridge.tempC`, `fridge.excursions`. `get_welfare_report` calls `herdWelfare(state, herd)` and `bcsTrend(herd.conditionScoreHistory)`. `track_condition` seeds `herd.conditionScoreHistory` with `[conditionScore]` when available, else `[]`, and returns `bcsTrend(seeded)`.

**Engine mutation (source-verified).** None for reads; `track_condition mode=start|stop` replaces only `livestock[i].conditionScoreHistory`.

**Scheduler/Night caller (source-verified).** `herdWorkAlerts` is merged into `allAlerts` at `src/farmbench/engine/observe-views.ts:5073`; the Night cold-chain writer is `advanceHerdWorkNight` via `src/farmbench/engine/labor-system.ts#runNightDomainPasses` (line 547).

**Persisted state and invariants (source-verified).** `HerdWorkState` augmentation at `src/farmbench/engine/herd-work.ts#HerdWorkState`; `assertHerdWorkState` at `src/farmbench/engine/state/invariants-extra.ts#assertHerdWorkState` checks `sessions.length≤24`, unique ids, closed kinds, non-negative cost, day 1..365, direct-chore usage, `0≤fridgeTempC≤40`, `fridgeExcursions≥0`, `0≤resistance≤1`.

**Observation/alert (source-verified).** `buildObservation` publishes `herdWork` with `enablingTool:'manage_herd_work'` and up to 24 sessions / 64 resistance entries. `herdWorkAlerts` names due sessions and fridge excursions with `enablingTool:'manage_herd_work'`.

**Ledger/NAV settlement (source-verified).** No postings for `status`/`get_*`; `track_condition` posts no ledger entry. NAV read path is `src/farmbench/engine/scoring.ts#computeNav`; no herd-work observation contributes a NAV bucket directly.

**Exact source symbols (source-verified).** `herdWorkFor`, `vaccineEfficacy`, `herdWorkAlerts`, `herdStatus`, `herdWelfare`, `bcsTrend`, `track_condition`, `assertHerdWorkState`.

**Related findings.** HWM-03 (schema/cheat-sheet), HWM-07 (no next-session hint / missing named deadline).
