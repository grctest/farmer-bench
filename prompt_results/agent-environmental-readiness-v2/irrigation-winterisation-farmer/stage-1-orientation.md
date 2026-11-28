# Stage 1 — Orientation

**Verdict: works.** The agent can see irrigation-system presence, winterisation status, the day-280 deadline, a burst-cost estimate and tonight's freeze risk through both `buildObservation` and a dedicated status tool. **[source-verified]**

**Design intent.** `lat.md/land-water.md#Irrigation hazards and frost` promises a visible deadline and burst bill; `lat.md/tool-domains.md#Schema fallbacks` promises the read is exposed with an enabling tool.

**Current source trace.**
- `observe-views.ts` winterisation block (~1619-1635): `deadlineDay: WINTERISATION_DEADLINE_DAY`, per-field `winterisationStatus(...)`, `burstCostEstimateCents: BURST_PIPE_REPAIR_COST_CENTS`, `forecastMinC` and `freezeRiskTonight` from `winterisationFreezeForecast` (1289-1319). `observe.ts` types the block (1466) and `buildObservation` is the public entry.
- `observe-alerts.ts:976` emits an overdue-winterisation alert with `enablingTool:'winterise_irrigation'`.
- `tools/registry/infrastructure.ts#get_winterisation_status` (~482-537) filters with `hasIrrigationSystem` and returns `dueDay`, `daysUntil`, `winterised`, `overdue`, `burstActive`, `burstUntilDay` plus a contextual enabling tool.
- `water-rights.ts#hasIrrigationSystem` (816-830) is true when `pivotUniformityPct` is tracked or a `WR-<fieldId>` right / `WELL-<fieldId>` well exists; dryland fields are filtered out.
- `tools/input-schema-fallbacks.json` contains `get_winterisation_status`, `winterise_irrigation`, `repair_burst_pipe`. **[committed-artifact]**

**Runtime probe.** `winterisationStatus({yearIndex:0,day:281})` → `{winterised:false,overdue:true,dueDay:280}`; adding a day-250 stamp → `{winterised:true,overdue:false}`. **[runtime-probed]**

**What works / gaps.** Presence, status, deadline, cost and freeze forecast are all observable and actionable. Remaining minor gap: `burstUntilDay` is now typed on field state (`engine/state/field-state.ts:271`) but `burstCostPosted` is still read via a cast in `registry/infrastructure.ts` (~557-582). **[source-verified]**

**Fix (Low).** Add `burstCostPosted?: boolean` to the typed field state and drop the casts in `registry/infrastructure.ts` and `observe-views.ts`.
