# Smoke-and-bees farmer — agentic-readiness audit (v2, original analysis)

**Verdict: Partially ready.**
**Core gap:** smoke now curtails forage and taints honey through the live work-window seam, but taint is exogenous, cumulative and irreversible — no agent action prevents or clears it — and no smoke/wildfire event exists in the catalog, so "keep honey untainted" is not achievable.

**Lens:** smoke days/work-window flags must reach apiary health, honey grade or pollination; bee/honey/pollination only.

## Stage documents

1. [Orientation](stage-1-orientation.md) — `get_apiary_quality`, observation alerts, work-window read.
2. [Work-window assessment](stage-2-work-window-assessment.md) — `workWindowForDay`, `assessWorkWindow`, `SMOKE_RESTRICT_INDEX`.
3. [Forage restriction](stage-3-forage-restriction.md) — smoke → `forageIndex`/bee flight.
4. [Honey taint](stage-4-honey-taint.md) — smoke → `honeyGrade`/lots.
5. [Wildfire events](stage-5-wildfire-events.md) — `createEventSystem`, `wildfire_smoke`.
6. [Grain-only smoke damage](stage-6-grain-only-smoke-damage.md) — `recordBinEntry`, `smoke_damaged`.
7. [Profit](stage-7-profit.md) — fixed-seed reward for avoiding smoke.

## Key design docs and source symbols

- [[lat.md/weather#Work windows]] — default-enabled smoke/lightning seam and work-window read.
- [[lat.md/events-markets#Events]] — event roll/lifecycle.
- [[lat.md/livestock#Apiary]] — forage index, honey grading, pollination.
- [[lat.md/enterprise-economics#Apiary quality]] — honey grading and sale paths.
- `src/farmbench/engine/work-windows.ts#workWindowForDay`, `#assessWorkWindow`, `#SMOKE_RESTRICT_INDEX`, `#workWindowAlerts`.
- `src/farmbench/engine/bees.ts#createApiarySystem` (smokeIndex read), `#apiaryAlerts`.
- `src/farmbench/engine/bees-winter-storage.ts#settleApiaryWinterAndStorage` (taint accumulation).
- `src/farmbench/engine/apiary-quality.ts#smokeForageFactor`, `#smokeHoneyTaintRisk`, `#honeyGrade`, `#forageIndex`.
- `src/farmbench/engine/bin-entry.ts#recordBinEntry`, `src/farmbench/engine/events.ts#createEventSystem`.

## What works

- Work-window seam is enabled by default in the live climate tick (`src/farmbench/engine/weather.ts:944-980`); smoke days are seeded on `weather.ops` (`work-windows.ts:50-77`). Read-only seed-1 probe: 182/365 days have smokeIndex ≥ 55 (59 on ≥35 lower band), mean 52.
- `assessWorkWindow` closes spray/harvest/outdoor on smoke ≥55 (`work-windows.ts:122-176`), and `workWindowGate` is consumed by the spray work-order path (`tools/registry-work-orders.ts:218`).
- Smoke reaches bees: `createApiarySystem` reads the seam's smokeIndex and passes it to `forageIndex` (`bees.ts:778-782,939-947`) and to winter/storage settlement (`bees.ts:1127-1135`). `smokeForageFactor` reduces flight above 35 (`apiary-quality.ts:56-70`).
- Honey taint is live and grades honey downward (`bees-winter-storage.ts:87-100`; `apiary-quality.ts:141-158`), reaching NAV via `honeyGrade` (`scoring.ts:343-349`).

## What is broken / missing

- Taint is unavoidable and irreversible: it depends only on the exogenous daily smokeIndex, no tool clears it, and the tick re-derives `storedGrade` from taint every phase.
- No `wildfire_smoke` event is defined; the `isEventActive(...,'wildfire_smoke')` fallback in `bees.ts:780` is dead.
- `get_apiary_quality` omits `smokeTaintPct`; only `buildObservation` exposes it.

Full findings: [findings-and-fixes.md](findings-and-fixes.md).
