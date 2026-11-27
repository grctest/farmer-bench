# Stage 1 — Orientation

**Verdict: Works.** The agent can see whether each irrigated field has a system, its winterisation standing, the day-280 deadline and tonight's freeze risk through both `buildObservation` and a dedicated status tool.

**Design intent.** `lat.md/land-water.md#Irrigation hazards and frost` promises a visible deadline and burst-pipe bill; `lat.md/tool-catalog.md` and `lat.md/tool-domains.md#Schema fallbacks` promise the status read is exposed with an enabling tool.

**Source-verified trace (S).**
- `src/farmbench/engine/observe-views.ts#buildObservationContext` composes `winterisation` data at `:1584-1601`: `deadlineDay: WINTERISATION_DEADLINE_DAY`, per-field `winterisationStatus(...)`, `burstCostEstimateCents: BURST_PIPE_REPAIR_COST_CENTS`, `forecastMinC` and `freezeRiskTonight` from `winterisationFreezeForecast` (`:1278-1306`). `observe.ts:1975-1982` types the block; `observe.ts#buildObservation` (`:2280`) is the public entry.
- `observe-alerts.ts:970-986` emits an `winterisation` alert past the due day with `enablingTool: 'winterise_irrigation'`.
- `tools/registry/infrastructure.ts#get_winterisation_status` (`:482-537`) filters fields with `hasIrrigationSystem`, returns `dueDay`, `daysUntil`, `winterised`, `overdue`, `burstActive`, `burstUntilDay` and a contextual `enablingTool` (`winterise_irrigation` or `repair_burst_pipe`).
- `hasIrrigationSystem` (`water-rights.ts:816-830`) is true when `pivotUniformityPct` is tracked or a `WR-<fieldId>` right / `WELL-<fieldId>` well exists. Dryland fields are filtered out.
- Enabling schemas exist: `tools/input-schema-fallbacks.json` contains `get_winterisation_status`, `winterise_irrigation`, `repair_burst_pipe`.

**Runtime probe (R).** `winterisationStatus({yearIndex:0,day:281})` → `{winterised:false, overdue:true, dueDay:280}`; with `winterisedYearIndex:0,winterisedDay:250` → `{winterised:true, overdue:false, dueDay:280}`.

**What works / gaps.** Presence, status, deadline, cost estimate and freeze forecast are all observable and actionable. Gap: the observation layer casts `field` to read `burstUntilDay` instead of using a typed field field (`observe-views.ts:523-527`), a maintenance/debt risk, not an agentic blocker.

**Fix.** Promote `burstUntilDay`/`burstCostPosted` into the typed `PersistedFieldState` so observation and tools stop casting (Low: `engine/state/types.ts`, `water-rights.ts#PersistedFieldState`).
