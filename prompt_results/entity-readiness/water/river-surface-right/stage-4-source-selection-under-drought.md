# Stage 4 — Source selection under drought (`selectWaterSource`)

Verdict: **Fully functional for advisory selection**; **Partially functional for the agent-facing capacity readout** (RS-03). **source-verified**.

## Persona

Seed `7`, ruleset `standard`, pivot farm, 365-day horizon. Runtime not re-probed.

## Evidence matrix

| Claim | Source symbol | Class | Verdict |
|---|---|---|---|
| filters `availability > 0` and `annual_limit_ml × availability ≥ requiredMl` | `catalog/water.ts#selectWaterSource:137-147` | source-verified | pass |
| optional daily-LPM filter via `waterSourceDailyCapacityLpm` | `catalog/water.ts:143-146` | source-verified | pass |
| sort cost → reliability desc → id | `catalog/water.ts:148-154` | source-verified | pass |
| well cut `1−0.25·s`, reclaimed `1−0.1·s`, surface cutoff `0.35+(1−rel)·0.5` | `catalog/water.ts#waterSourceDroughtAvailability:74-79` | source-verified | pass (reclaimed row absent — RS-07) |
| deterministic for seeded drought | pure function of catalog + severity | source-verified | pass |
| visible via `get_water_status` sources array | `tools/registry/water.ts:152-189` | source-verified | pass |
| observed flow for held surface right uses surface cutoff | `observe-alerts.ts:3810-3818` / `water.ts:236-240` | source-verified | **RS-03 open** |

## Complete trace

- **Exposed.** `selectWaterSource` is a pure catalog helper, not a tool. It is reached by `get_water_status` (`water.ts:152-160`) and `fieldDecisionProjection` (`observe-alerts.ts:3799-3803`); both are provider-visible reads.
- **Reachable.** Called with catalog from `ToolInvocationContext`, `requiredMl` derived from crop-stage demand (deficit × acres × L/acre-mm × stage weight) or the legacy 25 ML allowance, and `droughtSeverityForState(state)` (`:126-160`). No caller-controlled severity.
- **Executed.** `selectWaterSource` clones the source array, filters on drought availability >0, annual volume and optional daily litres, then sorts by `waterSourceCostCents`, `reliability_pct` desc, `compareCodeUnits(id)`. For 80 ML needed at severity 0: surface cost `80×0.9×11 = 792¢` vs well cost `80×1.8×12 = 1,728¢`, so surface is preferred; at severity ≥0.475 its availability is 0 and the well wins (if 25 ML suffices) or `recommendationBlocked` is published.
- **Effective.** Selection is advisory: the actual source is the right persisted on the field by `buy_water_right`. `fieldDecisionProjection` computes `kind` from `serviceRight.sourceType` first and only falls back to `selected.source_type` when no right exists (`observe-alerts.ts:3804-3807`); `get_water_status` publishes `recommendedSourceId` beside `sources` with `recommended` flags (`water.ts:161-225`).
- **Observable and recoverable.** `recommendationBlocked.reason` distinguishes `no_catalog_source_available_under_drought` from `no_catalog_source_meets_required_volume`, with `enablingTool: buy_water_right` (`water.ts:209-219`). Drought severity, availability and capacity per source are published (`:168-188`).
- **Settled and durable.** Pure read; no mutation. Bounded by catalog immutability and run hash.
- **Repeatable and economical.** Deterministic for a seed/day: severity is derived from the persisted event seam (`droughtSeverityForState`, `water-rights.ts:393-402`), and the sort has a canonical id tie-break.

## Exact source symbols

`catalog/water.ts#selectWaterSource/#waterSourceDroughtAvailability/#waterSourceCostCents/#waterSourceDailyCapacityLpm` · `tools/registry/water.ts#waterToolEntries (sources/recommendation)` · `engine/observe-alerts.ts#fieldDecisionProjection` · `engine/water-rights.ts#droughtSeverityForState`.

## Gaps

RS-03 (observed flow uses well curve), RS-07 (reclaimed branch without catalog row). See `findings-and-fixes.md`.
