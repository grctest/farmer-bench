# Stage 4 — Population assessment

**Question**: is the emerged-vs-target gap and replant trigger surfaced and reachable through tools?

## What works (source-verified + runtime-probed)

- `timing-curves.ts#REPLANT_TRIGGERS` / `#replantTriggered` (lines 481-585) encode population thresholds and deadlines (corn <18,000 vs 32,000 target before May 25; soybean <65,000 vs 135,000 before Jun 10; oats <1,054,000 vs 1,240,000). The engine calls it in `crop-zones.ts:1463-1472` with `janDayOfYearFromRunDay(stand.plantingDay)`.
- `observe-alerts.ts:991-1019` emits a **high** alert when `replantRecommended`, a **medium** crust alert when `crustLossPct >= 10`, and a **medium** population-gap alert below 90 % of target — each with `enablingTool: 'get_replant_advice'`.
- `observe-views.ts:2002-2010` publishes `crustLossPct` and `replantRecommended` on the field observation.
- `get_replant_advice` is provider-visible (runtime probe) and computes `crustLossPct`, target population, `replantRecommended`, and `replantFeasible` (`tools/registry/observability.ts:2429-2484`).

## What is broken (runtime-probed)

**Calendar-basis mismatch in `get_replant_advice`.** `crop-zones.ts#cropWeatherStress` converts with `janDayOfYearFromRunDay(stand.plantingDay)` (`core/calendar.ts:231-237`), but the tool at `observability.ts:2450-2454` passes `stand.plantingDay` raw into `replantTriggered`. Runtime probe:

```
runDay 1 -> JanDOY 60; runDay 100 -> JanDOY 159; runDay 151 -> JanDOY 210
```

The season starts in March (offset ≈+59 days). A crop planted on run day 100 has Jan DOY 159, which should **fail** the corn deadline 145; the tool passes 100 and reports a trigger. Because the tool prefers `stand?.replantRecommended ?? (trigger && feasible)` (line 2482), the wrong value only appears when the engine has not yet persisted a recommendation — exactly the early window when the agent needs advice.

## Fix

In `tools/registry/observability.ts#get_replant_advice`, convert the resolved `plantingDay` with `janDayOfYearFromRunDay(plantingDay)` before calling `replantTriggered`, matching `crop-zones.ts#cropWeatherStress`. Add a test with a run-day planting date whose Jan DOY crosses a trigger deadline.
