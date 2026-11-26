# Stage 11 — Observation, status and next enabling tool

**Verdict:** Partially functional. Observation exposes skill, fatigue, morale, performance, herd care and many alerts, but it omits the assigned specialty, duty/diagnostic detail and enabling tools on due-health alerts.

## Evidence matrix

| Gate | Status | Claim | Evidence | Class |
|---|---|---|---|---|
| Exposed | Pass | `get_observation`, `get_herd_health_status`, `get_welfare_report`, `get_worker_performance`, `get_task_queue` exposed | `registry/observe.ts`; `registry/herd-health.ts:107`; `registry/animal-care.ts:526`; `registry/labor-performance.ts:111` | source-verified |
| Reachable | Pass | Reads callable in all phases (`phase:'*'` for `get_` tools) | `registry/herd-health.ts:112`; `registry/labor-performance.ts:114` | source-verified |
| Executed | Pass | `buildObservation` assembles crew readiness, herd care, alerts, deadlines, work orders, opportunities | `observe.ts:1669-2002`; `observe-views.ts:1917-2458` | source-verified |
| Effective | Partial | Specialty, assigned duties, diagnostic readings and stock-chore qualifications are not in the readiness view | `observe.ts:733-752`; `observe-views.ts:1917-1937` (SP-05) | source-verified |
| Observable + recoverable | Fail | `herdHealthAlerts` messages have no `call X` text or explicit enabling tool, so inference finds none | `herd-health-programme.ts:377-389`; `observe-views.ts:2164-2174` (SP-06) | source-verified |
| Settled + durable | Pass | Observation is derived from persisted state each round; no mutation | `observe.ts:1669`; `dispatcher.ts:847-853` | source-verified |
| Repeatable + economical | Partial | Read path repeatable; no runtime probe | — | source-verified |

## Full trace

**Public tool / action + exact schema.** `get_observation` (read-only, `mode` for delta), `get_herd_health_status` (`herdId`), `get_welfare_report` (`herdId`), `get_worker_performance` (`workerId`), `get_task_queue`, `get_delegation_status`, `get_worker_exposure`.

**Registration / availability predicate.** All read-only `get_` tools are phase-unrestricted (`phase:'*'`) and included in `providerVisibleTools` (`registry.ts:520-522`); the dispatcher permits reads at night (`dispatcher.ts:1014-1035`).

**Handler.** `buildObservation` (`observe.ts:1669`) delegates derived views to `observe-views.ts` (e.g. `buildCrewReadiness` around `:1917`, `herdCare` `:1938-1960`, alerts `:2127-2179`, deadlines `:2181+`). Tool handlers call it or project subsets (`registry/herd-health.ts:118-135`).

**Engine mutation.** None — observation is a pure projection, though `get_observation({mode:'delta'})` is routed through the dispatcher (`remediation-state.md:21`).

**Scheduler/Night caller.** Provider loop rebuilds observation per round; `invokeTool` projects result data with session context (`dispatcher.ts:847-853`); prompt pipeline keeps highest-severity alerts under truncation (`lat.md/remediation-state.md:21`).

**Persisted state + invariants.** Reads `state.labour`, `workerSeams`, `taskAssignments`, `livestock.healthProgramme`, `conditionScoreHistory`, `workOrders`, `notices`, `obligations`; no mutation; `assertStateInvariants` (`state/invariants.ts:89`) runs on tick/snapshot reads.

**Observation / alert.** `CrewReadinessObservation` fields (`observe.ts:733-752`): `workerId`, `role`, `skill`, `fatigue`, `certifications`, `spendLimitCents`, `qualifiedOperations` (filtered `WORK_ORDER_OPERATIONS`, all field ops), `managerId`, `morale`, `performance`, optional pay fields. No `specialty`, no `hours`, no duty/diagnostic readings. Alerts include `crew:review_backlog` (`observe-views.ts:2114`), `herdHealthAlerts` (`:2133`), `speciesChoreAlerts` (`:2139`), `standingDutyAlerts` (`:2145`), `herdWorkAlerts` (`:2158`). `herdHealthAlerts` message format `fec overdue Nd on H` with no enabling tool; inference at `:2164-2174` extracts `call X` or sales-specific hints, so none is added.

**Ledger / NAV settlement.** Observation surfaces `cashFlow` payable wall and NAV via terminal-basis rule (`lat.md/tools.md:22-24`); no posting.

**Exact source symbols.** `observe.ts#buildObservation:1669`, `#CrewReadinessObservation:733`, `#Observation:1540+`; `observe-views.ts:1917-1937,2127-2179`; `herd-health-programme.ts#herdHealthAlerts:377`, `#get_herd_health_status` handler `registry/herd-health.ts:107`; `registry/labor-performance.ts:111`; `dispatcher.ts#invokeTool:798`, `#invokeToolCore:881`; `registry.ts#availableToolsForState:498`, `#providerVisibleTools:520`.

**Evidence class.** **source-verified**. No runtime probe of prompt truncation or final rendered text.

## Findings

`SP-05` (Medium): specialty/hours/diagnostics absent from readiness view; `SP-06` (Medium): due-health alerts lack enabling tools; `SP-03` (High): misleading `verify_task` hint on failed tasks. See [findings-and-fixes.md](findings-and-fixes.md).
