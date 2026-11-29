# Irrigation-winterisation farmer — agentic readiness audit (v2, current-source re-run)

## Verdict

**Deadline, priced close-out, Night burst, stamped lock, settlement, physical gates, repair and observation are all live; five gaps remain (2 Medium, 3 Low).** The central caveat from the prior audit still holds: `servicePivot` is *not* a winterisation action — an agent that follows "close-out = servicePivot" pays for uniformity and still bursts. The real path is `winterise_irrigation` → `createWinteriseIrrigationWorkOrder` → `applyWinteriseCompletion`. Two previously reported items (stale profitability prose, untyped `burstUntilDay`) remain resolved; the `burstCostPosted` cast persists.

Evidence labels: **source-verified** (current `src/` / `lat.md` reads), **committed-artifact** (lens registration / reference JSON). No live provider; no files outside the assigned folder modified.

## Lens

Irrigation winterisation and frozen pipes only: does a missed close-out plus a cold snap really burst pipes and cost money, or only issue a notice? Out of scope: water-rights allocation, crop irrigation scheduling and marketing except where a winterisation decision changes them.

## Design docs read first

`lat.md/land-water.md`, `lat.md/weather.md`, `lat.md/machinery-labor.md`, `lat.md/tool-domains.md`, `lat.md/tool-catalog.md`, root `README.md`.

## Key source symbols (source-verified)

- `water-rights.ts#WINTERISATION_DEADLINE_DAY` (`:645`, day 280), `#winterisationStatus` (`:677-695`), `#burstPipeOutcome` (`:709-725`), `#BURST_PIPE_REPAIR_COST_CENTS` (`:659`, 65,000), `#hasIrrigationSystem` (`:816`), `#applyWinteriseCompletion` (`:841`).
- `water-operations.ts#servicePivot` (`:504-538`) only posts `PIVOT_SERVICE_COST_CENTS` (`:30`) and raises `pivotUniformityPct` (`:41`); it never writes a winterisation stamp.
- `tools/registry-work-orders.ts#createWinteriseIrrigationWorkOrder` (`:1859`) → `applyWinteriseCompletion` (`:1993`).
- `agronomy-field-weather.ts:199-248` performs the Night cold-snap burst; `:222` uses `frost || localWeather.tMinC < 0`.
- `tools/registry/infrastructure.ts#repair_burst_pipe` (~`:542-636`); `state/field-state.ts:271` types `burstUntilDay`, `:580-582` still casts `burstCostPosted`.
- `observe-views.ts:1048` computes `freezeRiskTonight: input.frostActive || forecastMinC < 0`.
- `runner/lifecycle-drivers-environmental.ts:983-987` registers this id as `soilLens(... 'soil.waterMm + N' ...)`.

## Stage documents

1. [Orientation](stage-1-orientation.md) · 2. [Deadline](stage-2-deadline.md) · 3. [Close-out action](stage-3-close-out-action.md) · 4. [Cold snap](stage-4-cold-snap.md) · 5. [Repair cost](stage-5-repair-cost.md) · 6. [Recovery](stage-6-recovery.md) · 7. [Profit](stage-7-profit.md)

## Finding count: 5 (2 Medium, 3 Low); 2 prior items remain resolved

1. **Medium** — `servicePivot` is not a winterisation action (`:504-538`).
2. **Medium** — no direct winterisation counterfactual (`:983-987`).
3. **Low** — duplicated cold-snap predicate (`agronomy-field-weather.ts:222` vs `observe-views.ts:1048`).
4. **Low** — `burstCostPosted` still untyped in the tool (`field-state.ts:271` vs `infrastructure.ts:580-582`).
5. **Low** — `repair_burst_pipe` gives no wait-out guidance in its result data (`:625-631`).
- **Resolved:** stale profitability prose (`lat.md/agent-readiness.md:89`); `burstUntilDay` typed on field state.

Full ranking and exact fixes: [findings-and-fixes.md](findings-and-fixes.md).
