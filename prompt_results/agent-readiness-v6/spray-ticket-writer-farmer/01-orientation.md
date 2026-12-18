# Stage 1 — Orientation

**Stage verdict: Partial.** The four grounding tools are registered, provider-visible and callable in every phase. Ticket inputs and stop status are visible before booking in principle, but the stop-status preview (a) leaks exact future weather and (b) cannot carry the very arguments (`stopRule`, `completionDay`) its description advertises, and a `completionDay > 365` becomes a harness-classified exception.

**Audit frame:** seed 1 (recorded, not executed); `standard` ruleset (`configId: 'standard'`); default owner-only opening from `buildStartingState`; 365-day / 1,460-tick horizon, 4 phases/day. **Runtime behavior not re-probed.**

## Evidence matrix

| Concern | Public tool / action & schema | Registration & availability | Handler | Engine mutation | Scheduler / Night caller | Persisted state & invariants | Observation / alert | Ledger / NAV | Exact source symbol | Evidence class |
|---|---|---|---|---|---|---|---|---|---|---|
| Farm / crop stage, neighbours, inventory | `get_observation` (no args beyond paging/detail); `get_field_status` (`fieldId`/`field_id`) | `observe.ts#observeToolEntries` order 0; `observability.ts#getFieldStatus` order 1.5; both phase `'*'`, readOnly | buildObservation + field projection | none (read) | none | reads persisted fields/inventory; `assertStateInvariants` guards reads | primary observation surface | read-only; NAV via `get_nav_breakdown` | `src/farmbench/engine/observe.ts#buildObservation`; `tools/registry/observe.ts:316`; `tools/registry/observability.ts:498` | source-verified |
| Scouting | `scout_field` (field id, optional scope) | `field-work.ts#fieldWorkToolEntries` order 699 region, phase M/A/E, provider-visible | scouting handler | appends bounded `field.scoutingHistory` | read at spray completion via `hasRecentScouting` | `field.scoutingHistory`; `assertSensingMarketingWaterState` caps entries | scouting factor reaches efficacy | none direct | `tools/registry/field-work.ts:699`; `engine/crop-interventions.ts#sprayCoverageEfficacy` (scoutingFactor) | source-verified |
| Trafficability / work window | `get_field_status` workWindow slice; `manage_work_windows` (enabling tool) | observability entries, phase `'*'` | `assessWorkWindow` | none (read of Night-cached seam) | `advanceWorkWindowNight` caches upcoming day | `state` work-window seam; `assertAdvancedSystemsState` | codes `LIGHTNING_WINDOW`/`SMOKE_RESTRICTED`/`TRAFFICABILITY`/`OK` with enabling tool | none | `lat.md/weather.md#Work windows`; `engine/work-windows.ts#assessWorkWindow` | source-verified + committed-artifact |
| Stop status before booking | `get_spray_stop_status` — description promises `fieldId`/`field_id`, `completionDay`/`completion_day`, `stopRule` with `windKphMax`/`rainRisk` | `observability.ts#getSprayStopStatus` order 1.96, `domain:'observe'`, `phase:'*'`, `readOnly:true`, in `observabilityToolEntries:2921`; no `available` gate | reads field, `assessWorkWindow(state, field.trafficable)`, then `sprayStopBreach({effectData:{stopRule}, weather: weatherForSprayStop(...)})` | none (read) | none | reads persisted field/clock | result carries `workWindow.spray`, formatted rule, `breach`, `enablingTool`; on breach points at `manage_work_windows`, otherwise `spray_field` | none | `tools/registry/observability.ts:2815-2898` | source-verified |
| Visible qualified operators | get_* status + `get_action_capacity` / workforce roster | observe/registry groups, phase `'*'` | projections | none | scheduler shares capacity via `createSchedulerSystem` | `state.labour.workers`, `workerSeams` | `readiness` view publishes role/skill/fatigue/cert | none | `lat.md/tools.md#Observations`; `engine/scheduler/index.ts#createSchedulerSystem` | source-verified + committed-artifact |

## Complete trace

**Exposed.** `get_field_status` (`observability.ts:498`), `get_spray_stop_status` (`:2815`, order 1.96) and `get_observation` (`observe.ts:316`) are single registry entries, phase `'*'`, read-only. `scout_field` is a single `field_work` entry (`field-work.ts:699`). No duplicate/shadow registration was found for any of the four.

**Reachable.** All four are phase-`'*'` or M/A/E with no enterprise prerequisite; a fresh owner-only farm can call them on day 1. `get_spray_stop_status` resolves the field by id and returns `UNKNOWN_ID` without state change for an unknown field.

**Executed / effective.** `get_spray_stop_status` computes a real breach verdict from seeded field weather (`observability.ts:2854-2864` → `spray-ticket-terms.ts#weatherForSprayStop:245-257` → `weather.ts#dailyWeather:419`). It therefore does disclose stop status before booking. Two defects blunt this:

1. **Exact future-weather oracle (N-01, High).** `completionDay` is read with `numberArg(input, 'completion_day', state.clock.day)` and accepted whenever `Number.isSafeInteger && >= 1` (`observability.ts:2845-2853`). There is no upper bound. The returned `breached`/`reasons` are computed from `dailyWeather(seed, day)` — seeded truth, not the skill-limited forecast of `lat.md/weather.md#Forecasts`. A text-only agent can binary-search a supplied cutoff to recover exact wind and precipitation for any future day, and can plan every spray around perfect weather. A `completionDay >= 366` reaches `dailyWeather`'s `RangeError` (`weather.ts:424-425`), which the dispatcher classifies as `HARNESS_ERROR` rather than an agent input error. **source-verified.** Fix and regression scenarios in [findings-and-fixes.md](findings-and-fixes.md#n-01-high-future-weather-oracle-and-harness-rangeerror-in-get_spray_stop_status).

2. **Advertised arguments absent from provider schema (N-02, Medium).** The description promises `completionDay` and `stopRule`, but the tool is a read tool: `fallbackInputSchema` routes it through `readToolArgKeys` (`registry.ts:435-439`, `:346-389`). `READ_ARG_ALLOWLIST` (`:304-328`) contains neither key, neither is id-like, and neither is in `ENV_READINESS_HANDLER_ARG_KEYS`; the generated provider schema therefore carries `fieldId` but not the rule or the day. Native tool callers cannot express the preview's purpose, even though dispatch validation accepts the keys. **source-verified.** Fix in [findings-and-fixes.md](findings-and-fixes.md#n-02-medium-get_spray_stop_status-advertises-arguments-its-provider-schema-cannot-carry).

**Observable and recoverable.** On breach the result names `manage_work_windows`; on a clear verdict it names `spray_field`. It does not publish observed wind/precipitation or the margin, and a breach hint points at a work-window tool rather than an order verb or the booking tool (`observability.ts:2893`). This is material agent friction but not a loop blocker. **source-verified.**

**Settled and durable.** Read-only stage: no ledger, inventory or NAV mutation; state is guarded by `assertStateInvariants` (`invariants.ts:127`) on the read path. No stage-specific settlement defect.

**Repeatable / economical.** Repeated calls with the same field/day are deterministic (seeded truth). No runtime repeatability probe was run.

## Stage findings

- **N-01 (High)** exact future-weather oracle + harness `RangeError`.
- **N-02 (Medium)** provider schema cannot carry the advertised `completionDay`/`stopRule`.
- Low: breach hint names `manage_work_windows` instead of the order/booking verb; no observed wind/rain or margin published.

## Evidence labels

**source-verified** = current `src/` file read in this checkout; **committed-artifact** = `lat.md`/README statement; **runtime-probed** = none; **historical** = none used for a material claim in this stage.
