# Findings and fixes — smoke-and-bees farmer

Original source audit of the current codebase; no live model provider, read-only probes only. Smoke-day frequency and honey-grade behavior were verified by importing live pure helpers into a read-only Node probe.

## Summary table

| ID | Severity | Finding | Stage |
|---|---|---|---|
| S40-01 | **Critical** | Smoke taint is exogenous, cumulative and irreversible; no lever prevents or clears it, and the tick overwrites any tool-set grade, so an agent cannot keep honey untainted on seed 1. | 3, 4, 7 |
| S40-02 | Medium-High | No `wildfire_smoke` event exists; `isEventActive(...,'wildfire_smoke')` fallback in `bees.ts:780` is dead, so there is no event-level smoke signal/response path. | 5 |
| S40-03 | High | No smoke-aware driver/counterfactual; smoke is a fixed exogenous cost rather than a skill signal in published evidence. | 7 |
| S40-04 | Medium | `get_apiary_quality` omits `smokeTaintPct`/`storedGrade`; its fallback grade path also ignores taint, so reads disagree. | 1, 4 |
| S40-05 | Medium | Smoke days are a uniform daily draw with no season/event structure or forecast beyond one cached day; 182/365 days restricted on seed 1. | 2 |
| S40-06 | Info (works) | Work-window seam default-enabled, smoke closes work windows and gates spray, smoke reaches `forageIndex` and pollination fee, taint grades honey and NAV, grain `smoke_damaged` remains grain-only while honey has its own taint path. | all |

---

## S40-01 — Critical — unavoidable, irreversible honey taint

- **Evidence:** `src/farmbench/engine/bees.ts:778-782` reads the smokeIndex; `src/farmbench/engine/bees-winter-storage.ts:87-100` increments `smokeTaintPct` on every day `smokeIndex >= 55` regardless of agent actions. Seed-1 probe: 182/365 days ≥55. `honeyGrade` forces `processing` at ≥25% taint (`apiary-quality.ts:155-158`). `manageBeesStorage` takes a caller-supplied `smokeTaintPct` and never reduces it (`registry-livestock-bees-storage.ts:22-65`), and the tick re-derives `honeyGrade`/`storedGrade` from accumulated taint each phase (`bees.ts:1163-1165`), overwriting any tool-set grade.
- **Why it blocks the scenario:** the persona's stated goal — curtail forage/harvest during smoke to keep honey untainted — has no executable lever; taint is a forced loss. The `apiary:smoke` alert even recommends "cool, clean storage", which cannot work.
- **Fix:** add a real mitigation (paid `cover_supers`, early harvest before smoke days, or taint decay under cool/dry storage), make accumulation depend on that lever, and stop overwriting tool-set grades with the raw colony taint. Add a seed-1 careful-vs-neglect NAV counterfactual.

## S40-02 — Medium-High — dead wildfire-event fallback

- **Evidence:** `src/farmbench/engine/bees.ts:780` calls `isEventActive(state.events, 'wildfire_smoke', ticks)`. `EVENT_CATALOG` (`events.ts:114-127`) and `catalog/data/events/events.json` contain no such id; `createEventSystem` never rolls it. The only 'fire' event is a structure/accident event.
- **Why it blocks the scenario:** stage 5 of the lens is unsupported; an agent watching events gets no wildfire/smoke warning, and the apiary event connection is dead code.
- **Fix:** add a cataloged `wildfire_smoke` event with severity/duration bands and wire it into `rollEvents`/`isEventActive` plus an observation signal; or remove the branch and explicitly document smoke as work-window-only.

## S40-03 — High — no profitability evidence for smoke avoidance

- **Evidence:** `apiary_season_loop` inspect-only (`runner/lifecycle-drivers.ts:765-772`); no smoke/honey scenario in `docs/reference/scripted-year-baseline.json`; `environmentalLensCounterfactual` (`runner/lifecycle-drivers-environmental.ts:66-82,98-115`) only overrides `honeyGrade` directly in scoring tests.
- **Why it blocks the scenario:** no published fixed-seed experiment shows that smoke-aware management pays; combined with S40-01, there is currently no behavior that could earn such a reward.
- **Fix:** implement mitigation then add `smoke_response` driver and paired counterfactual with grade-A share and NAV deltas.

## S40-04 — Medium — quality tool/read disagreement

- **Evidence:** `tools/registry/foundation.ts:540-584` returns `honeyGrade` from `honeyGrade({moisturePct, floralPurityPct, residueViolation})` with no `smokeTaintPct`, while `observe-views.ts:655-666` passes `smokeTaintPct` and the tick grades with it (`bees.ts:1116-1165`).
- **Why it blocks the scenario:** the named orientation tool can report grade A while observation and settlement report processing for the same colony.
- **Fix:** pass `smokeTaintPct` into the quality tool's `honeyGrade` fallback and expose `smokeTaintPct`/`storedGrade`.

## S40-05 — Medium — unstructural, unforecastable smoke days

- **Evidence:** `workWindowForDay` draws `smokeIndex` from a uniform `weather.ops` draw with no month/season weighting (`work-windows.ts:49-77`); probe mean 52 with 182 days ≥55. The seam caches only the upcoming day (`:104-119`).
- **Why it blocks the scenario:** "watch smoke days" reduces to reading today's random index; no planning horizon and no plausible wildfire seasonality.
- **Fix:** derive smoke from the cataloged event/season in S40-02 and publish a multi-day outlook.

## S40-06 — Info (verified working, no fix required)

- Work-window seam default-enabled (`weather.ts:944-980`); `assessWorkWindow`/`workWindowGate` close smoke-affected work (`work-windows.ts:121-201`, `registry-work-orders.ts:218`); smoke reaches `forageIndex` and pollination fee (`bees.ts:939-947,1325-1335`, `apiary-quality.ts:56-70,358-408`); taint downgrades honey and NAV (`bees-winter-storage.ts:87-100`, `apiary-quality.ts:141-174`, `scoring.ts:343-349`); grain `smoke_damaged` remains grain-bin-only (`bin-entry.ts:172-261`).

## Resolved since the prior audit

- Prior "smoke/work-window flags terminate with no bee effect" gap: smokeIndex now reaches `forageIndex` and colony settlement at `bees.ts:778-782,939-947,1127-1135`.
- Prior "no honey taint" gap: `smokeTaintPct` accumulated and graded at `bees-winter-storage.ts:87-100` and `apiary-quality.ts:141-174`.
- Prior "no work-window observation" gap: `workWindow` slice and alerts at `observe-views.ts:985-1042,1782`.

## Recommended fix order

1. **S40-01** — give the agent a real taint mitigation lever; without it the lens cannot be played skillfully.
2. **S40-02, S40-05** — add a cataloged seasonal smoke event and forecast.
3. **S40-04** — align quality-tool reads with taint.
4. **S40-03** — publish the driver/counterfactual and mechanic scenario.
