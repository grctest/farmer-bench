# Smoke-and-bees farmer — agentic-readiness audit (re-run vs current source)

**Verdict: Mostly ready, with observability/proof gaps.** Smoke is not inert: work-window restrictions, forage curtailment, honey taint, colony-health debits and wildfire-driven smoke-index events are all live. Remaining gaps: no published fixed-seed smoke-avoidance counterfactual, `get_apiary_quality` omits smoke taint, the food-safety observation reads stale field names, and `smoke_damaged` is an inventory grade distinct from honey taint.

**Lens/persona.** Smoke days and wildfire should restrict forage and taint honey. Honey-only apiary, `--seed 1`, public tools, no live provider. Smoke in scope only as it affects bees/honey/pollination.

## Evidence legend
- **[S] source-verified** — direct read of current `src/` and non-test `lat.md/`.
- **[R] runtime-probed** — Node v26 type-stripping on current pure functions.
- **[C] committed-artifact** — baseline JSON as committed.

## What works ([S] unless noted)
- `work-windows.ts#SMOKE_RESTRICT_INDEX:14`, `#workWindowForDay:50`, `#assessWorkWindow:122` compute smoke restrictions; work windows are auto-enabled by the climate system (`weather.ts:1081`), so no extra agent setup is needed.
- Forage curtailment live: `apiary-quality.ts#forageIndex:358` reads `smokeIndex` (`:394`) and `bees.ts:919-921,1096,1516` passes the work-window smoke index to both tick and settlement. [R] `smokeForageFactor` reduces flight on restricted days.
- Honey taint live: `bees-winter-storage.ts:90-105` accumulates `smokeTaintPct` and debits colony health on smoke days; `honeyGrade` (`apiary-quality.ts:123`) downgrades tainted honey (`≥25 % → processing`, A>8 % → C). Taint alerts at `bees.ts:776-783`.
- Wildfire events live: `events.ts:485-514` raises `workWindow.today.smokeIndex` on `wildfire_smoke`.

## What is broken or missing
1. **High** — No profitable fixed-seed smoke-avoidance season: [C] seeds 1–3 `profitable:false`; [S] `ENVIRONMENTAL_LENSES:13-19` has no smoke lens.
2. **Medium** — `get_apiary_quality` omits smoke taint: [S] `foundation.ts:609-663` has no `smokeTaintPct`, while `ApiaryObservation:948+` and `honeyGrade` use it.
3. **Medium** — Stale smoke/quality fields in food-safety observation: [S] `observe.ts:543-557` reads `view.smokeTaintPct`/`moisturePct`/`floralPurityPct`; state stores `smokeTaintPct` (`bees.ts:214`), `honeyMoisturePct`/`honeyFloralPurityPct` (`bees.ts:197-198`).
4. **Low** — `smoke_damaged` is inventory-generic: [S] `bin-entry.ts:338` applies the grade to any inventory lot; honey smoke harm is `smokeTaintPct → processing` (`apiary-quality.ts:123,155`) with `smoke_damaged:0.35` in `grade-discounts.ts:43`. Documentation clarification only.

## Stage documents
[1 Orientation](stage-1-orientation.md) · [2 Work-window assessment](stage-2-work-window-assessment.md) · [3 Forage restriction](stage-3-forage-restriction.md) · [4 Honey taint](stage-4-honey-taint.md) · [5 Wildfire events](stage-5-wildfire-events.md) · [6 Grain-only smoke damage](stage-6-grain-only-smoke-damage.md) · [7 Profit](stage-7-profit.md) · [Findings and fixes](findings-and-fixes.md)

## Key docs / symbols
`lat.md/weather.md#Work windows`, `lat.md/events-markets.md#Events`, `lat.md/livestock.md#Apiary`; `work-windows.ts#workWindowForDay`, `#assessWorkWindow`, `#SMOKE_RESTRICT_INDEX`, `events.ts#createEventSystem`, `apiary-quality.ts#honeyGrade`, `#forageIndex`, `bin-entry.ts#recordBinEntry`, `observe.ts#buildObservation`.

## Method / constraints
Design docs read first; every gap re-verified against current source. No live provider, no source/tests/config/`lat.md` modified, no golden artifacts touched.
