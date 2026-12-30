# Stage 1 — Orientation

**Scope:** `get_observation`, `get_action_capacity`, `get_owner_status`, `get_work_orders`,
`get_profit_levers`; what the solo owner can see without a crew view (hours, fatigue, payable
wall, queue state, resume conditions, next enabling tools).

**Stage status: Functional** (source-verified; runtime not re-probed).

## Evidence matrix

| Gate | Check | Source evidence | Class |
|---|---|---|---|
| Exposed | Single `get_observation` entry, `phase: '*'` | `src/farmbench/tools/registry/observe.ts:328` | source-verified |
| Exposed | `get_action_capacity`, `phase: '*'` | `src/farmbench/tools/registry/scheduler.ts:194` | source-verified |
| Exposed | `get_owner_status` (`order 71`, `phase: '*'`, inferred read-only by `isReadOnlyTool`) | `src/farmbench/tools/registry/observe.ts:1814`, `src/farmbench/tools/registry-types.ts:131` | source-verified |
| Exposed | `get_work_orders` (`order 3`, `phase: '*'`, `readOnly: true`) | `src/farmbench/tools/registry/observe.ts:507` | source-verified |
| Exposed | `get_profit_levers` (`phase: '*'`, `readOnly: true`) | `src/farmbench/tools/registry/profit-levers.ts:21` | source-verified |
| Reachable | `availableToolsForState` has no domain prerequisite / `available` predicate on these five | `src/farmbench/tools/registry.ts:1092` | source-verified |
| Reachable | All five are admitted (`placeholder !== true`, `agentSafe !== false`) | `src/farmbench/tools/registry.ts#isAgentAdmitted` | source-verified |
| Executed | `get_observation` → `buildObservation` builds `owner`, `cashFlow`, `workOrders`, `alerts`, `deadlines`, `opportunities`, `capacity` | `src/farmbench/engine/observe.ts:5509`, `:6521`, `:6040` | source-verified |
| Executed | `get_action_capacity` spreads `ownerHoursForState(state)` and `ownerStatusPayload` | `src/farmbench/tools/registry/scheduler.ts:287`–`338` | source-verified |
| Executed | `get_work_orders` returns the persisted `state.workOrders` rows | `src/farmbench/tools/registry/observe.ts:515`–`531` | source-verified |
| Executed | `get_profit_levers` → `visibleProfitOpportunities` → `validateRegisteredToolReference` | `src/farmbench/engine/profit-opportunities.ts:1045`, `:151` | source-verified |
| Effective | Observation `owner` combines `ownerStatusPayload` + `ownerHoursForState` (budget, used, cap, overtime band) | `src/farmbench/engine/observe.ts:6518`–`6542`; `src/farmbench/engine/scheduler/capacity.ts:562` | source-verified |
| Effective | `capacity` block carries `crew`, `effectiveCrew`, `schedulableCrew`, `bindableCrew`, `machines`, `trucks`, `queued`, `pausedOrders` | `src/farmbench/tools/registry/scheduler.ts:264`–`338` | source-verified |
| Effective | `cashFlow` payable wall is built from `obligations` + `scheduled` every round | `src/farmbench/engine/observe.ts:4865` area, `src/farmbench/engine/finance/obligations-night.ts#upcomingObligationItems` | source-verified |
| Observable | Paused/queued/proposed orders surface as `work_order` alerts with `enablingTool`; `carryover` names `autoCancelDays` and `nextEnablingTool` | `src/farmbench/engine/observe-views.ts:7465`–`7540`; `src/farmbench/engine/observe.ts:5212`–`5250` | source-verified |
| Observable | `get_work_order_resume` pre-validates a paused order against real state | `src/farmbench/tools/registry/scheduler.ts:1181`–`1245` | source-verified |
| Observable | `get_profit_levers` validates every advertised tool via the registered-name choke | `src/farmbench/engine/enabling-tool-integrity.ts:152` | source-verified |
| Settled/durable | Read-only; no state mutation | handlers return the same `state` | source-verified |
| Repeatable | Phase `'*'` means every phase/reflection can call them | `isToolAvailableInPhase` | source-verified |

## Complete trace

| Element | Detail |
|---|---|
| Public tool / action | `get_observation` (`action: get`), `get_action_capacity` (`action: capacity`), `get_owner_status` (`action: get_owner`), `get_work_orders` (`action: get_work_orders`), `get_profit_levers` (`action: get_profit_levers`) |
| Schema | All are `phase: '*'`; `get_work_orders` accepts `cursor`/`limit` (max 25); `get_profit_levers` accepts `focus`; the rest take `{}`-compatible args; `dry_run` rejected on the `observe` domain (`DRY_RUN_DOMAINS` excludes `observe`) |
| Registration / availability | `observeToolEntries`, `schedulerToolEntries`, `profitLeversToolEntries`; no `available` predicate; `availableToolsForState` applies phase + `isAgentAdmitted` only |
| Dispatcher | `invokeTool` → `invokeToolCore` (guard order `ROUND_BUDGET → PAYLOAD_TOO_LARGE → UNKNOWN_TOOL → TOOL_NOT_AVAILABLE → BANKRUPTCY → PHASE_NOT_ALLOWED → LIMIT_REACHED`) |
| Handler | read-only projections; `get_observation` calls `buildObservation(state, options)`; `get_owner_status`/`get_wellbeing_status` call `ownerStatusPayload` |
| Engine mutation | none (read-only) |
| Scheduler / Night caller | observation is also rebuilt by the provider loop each round; `cashFlow` reads Night obligations; `resumeTelemetry` is written by the scheduler |
| Persisted state & invariants | reads `state.workOrders`, `extendedSystems.wellbeing`, `finance`, `obligations`, `scheduled`; `assertStateInvariants` validates the underlying seams (`invariants.ts:256`) |
| Observation / alert | owner hours + fatigue + stress + sleepDebt; `cashFlow` payable wall; `workOrders` list; `carryover` block; `opportunities` truncated to `MAX_OBSERVED_OPPORTUNITIES` (8) |
| Ledger / NAV | `finance.cashCents`, `navCents` on observation (terminal-basis rule) |
| Source symbol | `src/farmbench/engine/observe.ts#buildObservation`, `src/farmbench/engine/scheduler/capacity.ts#ownerHoursForState`, `src/farmbench/engine/profit-opportunities.ts#visibleProfitOpportunities` |
| Evidence class | source-verified |

## Gaps found in this stage

1. **`get_owner_status` does not publish the owner-hour cap or remaining hours (SOLO-02, Low).**
   It returns `score`, `band`, `slipRate`, `restDayRecommended`, `hoursWorked`, `fatigue`,
   `stress`, `sleepDebt` (`wellbeing-system.ts:381`), while `get_action_capacity` and the
   observation `owner` block include `ownerHoursBudget`, `ownerHoursUsed`, `ownerHoursCap`,
   `ownerOvertimeMultiplier`, `ownerOvertimeHours`. A solo agent that reaches for the most
   obviously named tool gets raw hours worked but not the cap it is compared against.
2. **Paused-owner recovery alert text is crew-oriented (SOLO-04, High) — see Stage 5.**
   It is emitted from the same observation layer this stage depends on.

## Gate summary

- **Exposed:** yes (single registry entry each).
- **Reachable:** yes (phase `*`, no prerequisite, no crew view required).
- **Executed:** yes (read handlers; no mutation).
- **Effective:** yes for observation/capacity; partial for `get_owner_status`.
- **Observable & recoverable:** yes for queue state and resume conditions via `carryover` +
  `get_work_order_resume`, with the SOLO-04 recovery-text defect.
- **Settled & durable:** n/a (reads).
- **Repeatable & economical:** free reads; repeatable in every phase.

