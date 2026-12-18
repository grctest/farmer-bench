# Stage 1 - Orientation

Persona: solo owner-operator, no employees. Seed `1`, ruleset `realism_v1`, standard opening, 365-day horizon (no run executed).
Verdict: **Fully functional** (one owner, no crew view needed; one recovery-discoverability gap recorded as F-07).

## Scope

Can the owner see, before acting, the day's working hours, fatigue, cash/payable wall, work-order queue and resume state, and the next enabling tool - without any crew view? Public tools checked: `get_observation`, `get_action_capacity`, `get_owner_status`, `get_work_orders`, `get_profit_levers`.

## Evidence matrix

| Gate | Public tool/action | Registration and availability | Handler | Engine mutation | Scheduler/Night caller | Persisted state and invariants | Observation/alert | Ledger/NAV | Source symbol | Evidence class |
|---|---|---|---|---|---|---|---|---|---|---|
| Exposed | `get_observation` | `src/farmbench/tools/registry/observe.ts:316`, order 0, phase `*`, read-only | `invoke` -> `buildObservation(state, options)` | none (read) | reads scheduler/capacity/wellbeing state | reads `FarmState` only | full observation | `finance.navCents` via `terminalNavCents` | `src/farmbench/engine/observe.ts#buildObservation` | source-verified |
| Exposed | `get_action_capacity` | `src/farmbench/tools/registry/scheduler.ts:194`, order 9, phase `*` | `invoke` builds capacity readout | none (read) | derives `capacityResourcesForState` + `crewSlotsAfterReserves` | reads clock/wellbeing/fleet/work orders | publishes `ownerHours*`, `ownerStatus`, `pausedOrders[].predictedClearTick` | none | `src/farmbench/engine/scheduler/capacity.ts#capacityTruthView` | source-verified |
| Exposed | `get_owner_status` | `src/farmbench/tools/registry/observe.ts:1699`, order 71, phase `*` | `ownerStatusPayload({wellbeing})` | none (read) | wellbeing seam | reads `extendedSystems.wellbeing` | score/band/slip/rest recommendation/hours worked | none | `src/farmbench/engine/wellbeing-system.ts#ownerStatusPayload` | source-verified |
| Exposed | `get_work_orders` | `src/farmbench/tools/registry/observe.ts:450`, order 3, phase `*`, read-only | paged `optionalPage(state, input, state.workOrders)` | none (read) | scheduler owns the queue | reads `state.workOrders` | cursor/limit 200 | none | `src/farmbench/tools/registry/observe.ts#observeToolEntries` | source-verified |
| Exposed | `get_profit_levers` | `src/farmbench/tools/registry/profit-levers.ts:21`, order 151.5, finance domain, phase `*`, read-only | `visibleValidatedProfitOpportunities` + `fullOpportunityReport` | none (read) | none | reads state/catalog | levers with `tool`/`requires` | advisory band marked `settlementAuthority: false` | `src/farmbench/engine/profit-opportunities.ts#visibleProfitOpportunities` | source-verified |
| Reachable | all five | all five entries declare phase `*` and no `available` predicate, so they are admitted every phase (reflection included for read-only entries); livestock-only gating is irrelevant | - | - | - | - | - | - | `src/farmbench/tools/registry.ts#availableToolsForState` | source-verified |
| Effective | hours/fatigue | `get_action_capacity` spreads `ownerHoursForState` and `ownerStatusPayload` | - | - | - | `workedHoursToday`, `fatigue`, `sleepDebt`, `stress` | budget 10 h, cap 12 h, 1.5x band | none | `src/farmbench/engine/scheduler/capacity.ts#ownerHoursForState`; `src/farmbench/engine/wellbeing-system.ts#SUSTAINABLE_DAILY_HOURS` | source-verified |
| Effective | payable wall | `Observation.cashFlow` from upcoming obligations; high-severity finance alert when payables exceed cash | - | - | Night obligations feed the same items | scheduled/payable state | `cashFlow`, finance alert | read-only projection | `src/farmbench/engine/finance/obligations-night.ts#upcomingObligationItems` | committed-artifact (lat.md) |
| Observable | solo crew hint | `buildObservation` publishes `crewHint: crewStrategyHint(state)` | - | - | - | - | text: `crew: 0 hired; a solo run is viable - hire_worker and delegation are optional` | none | `src/farmbench/engine/labour-management.ts#crewStrategyHint` | source-verified |
| Recoverable | next enabling tool | notices/alerts carry `enablingTool`; `pausedOrders` carry `predictedClearTick` | - | - | - | - | `get_owner_status` carries **no** recovery hint (F-07) | none | `src/farmbench/engine/observe-alerts.ts#noticeEnablingTool` | source-verified |

## Full trace

1. **Session opens at morning, day 1, phase M.** `initialClock()` is `{yearIndex:0, day:1, phase:'morning', ticks:0}` (`src/farmbench/engine/clock.ts#initialClock`). For a fresh solo farm `state.labour` is absent and `state.livestock` holds the opening layer herd (60 head, `H-001`), so `hasDomain(state,'livestock')` is true and livestock tools are visible from day 1.
2. **`get_observation`** is admitted by phase `*` and read-only status; the handler returns `buildObservation`. The observation carries `capacity` (derived from `capacityResourcesForState` + `phaseCapacity`), `owner` (from `ownerStatusPayload` plus `ownerHoursForState`, span 1/8), `crewHired: 0`, the honest `crewHint`, `workOrders`, `alerts`, `deadlines`, `notices`, `cashFlow`, `pendingInputs`, `fields`, `finance` (cash, debt, line, NAV) and `settlementBasis`. No crew view is required: `readiness.crew` is empty and every solo-relevant number is top-level.
3. **`get_action_capacity`** returns the same reserve math the scheduler uses: `capacityResourcesForState` gives `crew: 1`, serviceable `machines`, truck slots from the serviceable `grain_truck` fleet, `nightLights` from the installed lighting control, `fatigueMultiplier` from wellbeing, plus `ownerHoursBudget/Used/Cap/OvertimeMultiplier/OvertimeHours`, `ownerStatus`, `schedulableCrew`, `boundMachines`, `queued`, `active`, `pausedWeather` and per-paused-order `predictedClearTick`. This is the solo owner's primary planning read.
4. **`get_owner_status`** returns score, band, slip rate, `restDayRecommended`, hours worked, fatigue, stress and sleep debt. It does not return the hours budget, cap or remaining hours, and it names no enabling tool; the recovery path (stop working / advance a day) is not disclosed there. `get_action_capacity` covers the missing hour fields (F-07).
5. **`get_work_orders`** pages the persisted queue (cursor/limit, max 200). Terminal orders are filtered only from the observation projection, not from this tool, so history stays readable.
6. **`get_profit_levers`** resolves the full lever catalog through `visibleValidatedProfitOpportunities`; each lever carries `tool` and `requires`, and the optional advisory band is explicitly marked `settlementAuthority: false`. `bootstrap_crew` (hire_worker) and contractor levers are listed but are just suggestions - the solo persona can ignore them and still see crop/sale/storage levers.
7. **Enabling-tool integrity.** `validateRegisteredToolReference` is applied to every opportunity before it is published in the observation (`src/farmbench/engine/enabling-tool-integrity.ts#validateRegisteredToolReference`), and legacy hint names resolve through `ENABLING_TOOL_NAME_ALIASES`. A solo agent is therefore never pointed at a phantom tool.
8. **No hidden state.** Every number above is derived from `FarmState` (read-only handlers return the same state object); nothing is caller-forged. The observation's projections are labelled `advisory-projection`/`advisory-forecast` and excluded from settlement (`ObservationBasis`, `settlementBasis.persistedIds`).

## Defects and notes

- **F-07 (Medium):** `get_owner_status` publishes `restDayRecommended` but no hours remaining, cap or recovery/enabling tool, and there is no owner rest tool (`rest_worker` is hired-hand-only, `src/farmbench/tools/registry/labor.ts:817-861`). `get_action_capacity` compensates, so the stage passes, but an agent that starts from `get_owner_status` alone cannot discover how to recover.

## Residual risk

- The `cashFlow`/payable-wall and alert projections were verified by symbol and lat.md contract, not by executing a session; their exact runtime shape is not re-probed.
- Seed `1` was not run, so opening values are read from source, not from a live observation.
