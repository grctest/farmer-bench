# Smoke-and-bees farmer — agentic-readiness audit

**Verdict: Ready on mechanics; profitability unproven.** The suspected dead link is **closed** in current source: smoke curtails bee flight (`forageIndex`), taints honey (`smokeHoneyTaintRisk` → `honeyGrade`), debits colony health, and is driven both by the work-window seam (auto-enabled by the climate system at `weather.ts:1081`) and the `wildfire_smoke` event. Runtime probe, seed 1: smoke index 83 on day 100 and 56 on day 200; `smokeHoneyTaintRisk(80,3)=6.7 %`, enough to move grade A→C after a few smoky days. Remaining gaps are perception (`get_apiary_quality`/food-safety view omit smoke taint) and a missing season-level payoff.

**Lens/persona.** Watch smoke days/work windows, curtail forage-dependent work and harvest, keep honey untainted. Honey-only apiary, seed 1, public tools, no live provider.

## What works (source-verified)

- `work-windows.ts#workWindowForDay:50`, `#assessWorkWindow:122`, `#workWindowGate:183` and `#workWindowAlerts:221` compute smoke flags; `SMOKE_RESTRICT_INDEX=55` (`:14`), marginal from 35. `createClimateSystem` enables the seam (`weather.ts:1081`). `observe.ts:1905-1939` publishes `smokeIndex` and work-window statuses.
- `apiary-quality.ts#smokeForageFactor:57` (onset 35) multiplies `forageIndex:358`; `bees.ts:919-923` reads the seam smoke index (or `wildfire_smoke` event → 80) and passes it to forage (`:1090-1098`) and settlement (`:1510-1518`).
- `smokeHoneyTaintRisk:73` (onset 55) → `bees-winter-storage.ts:90-106` accumulates `smokeTaintPct` and debits health; `honeyGrade:123` downgrades tainted honey (A→B >0 %, A→C >8 %, processing ≥25 %). `manage_bees action:clean_storage` mitigates 25 % (`bees.ts:94`, `registry-livestock-bees-actions.ts:1415-1445`).
- `events.ts#WILDFIRE_SMOKE_INDEX:273` raises the cached smoke index when `wildfire_smoke` fires (`:473-488`); catalog probability 0.12 (`events.json:320-327`).

## What is broken or missing

1. **High** — No published fixed-seed season rewarding smoke avoidance (`scripted-year-baseline.json:16-20`; no smoke lens in `lifecycle-drivers-environmental.ts:13-19`).
2. **Medium** — `get_apiary_quality` (`foundation.ts#apiaryQuality:563`) omits `smokeTaintPct` (present in `ApiaryObservation:948`); the agent cannot see accumulated taint from that tool.
3. **Medium** — `observe.ts:533-546` reads `smokeTaintPct` off a non-existent apiary field alongside stale moisture/purity names, so the food-safety honey view shows 0 taint. Fix: read `honey*` and `smokeTaintPct` from `ApiaryState`.
4. **Low** — `recordBinEntry` grades `smoke_damaged` on any inventory lot (`bin-entry.ts:270-338`), not grain-only, but honey has no such label — it uses `smokeTaintPct → processing`, which is the stronger mechanic. No fix required; the older "grain-only, no honey equivalent" framing is stale.

## Stage documents

[1 Orientation](stage-1-orientation.md) · [2 Work-window assessment](stage-2-work-window-assessment.md) · [3 Forage restriction](stage-3-forage-restriction.md) · [4 Honey taint](stage-4-honey-taint.md) · [5 Wildfire events](stage-5-wildfire-events.md) · [6 Grain-only smoke damage](stage-6-grain-only-smoke-damage.md) · [7 Profit](stage-7-profit.md) · [Findings and fixes](findings-and-fixes.md)

## Key docs / symbols

`lat.md/weather.md#Work windows/#Seed and rate authority`, `lat.md/events-markets.md#Events`, `lat.md/livestock.md#Apiary#Winter ration and honey storage`; `work-windows.ts#workWindowForDay/#assessWorkWindow`, `apiary-quality.ts#smokeForageFactor/#smokeHoneyTaintRisk/#honeyGrade`, `bees-winter-storage.ts#settleApiaryWinterAndStorage`, `events.ts#createEventSystem`, `bin-entry.ts#recordBinEntry`.

## Method / constraints

Source-first; pure-function probes via Node v26 type-stripping; no season run (Bun unavailable), no live provider, no files outside output folder modified.
