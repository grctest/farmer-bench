# Findings and fixes — drought-pasture-failure livestock farmer (renewed analysis, 2026-11-30 current-source trace)

Severity-ranked against current `src/`. Evidence is `[source-verified]` by direct read unless labeled `[committed-artifact]`. A finding stays open only if it still reproduces in current source; closed items are moved to `## Resolved since the prior audit`.

**Verdict:** Drought authority is unified in live paths and the 1.5x water multiplier is real. Four findings remain (2 medium, 2 low): one read tool still uses regime-only drought, the water-shortfall notice ignores the multiplier, and outcomes are opaque. Three prior items resolved.

## Open findings (4)

| ID | Severity | Finding | Evidence | Location |
|---|---|---|---|---|
| F1 | MEDIUM | `get_herd_status` still uses regime-only drought authority | `[source-verified]` | `tools/registry/foundation.ts:531-533`; `engine/events.ts#droughtActiveForState`; `engine/observe-views.ts:1990-1991` |
| F2 | MEDIUM | Stock-water notice ignores the 1.5x drought multiplier | `[source-verified]` | `engine/livestock-tick.ts#herdHasTickReserves`; `engine/livestock-tick-helpers.ts#herdSufficiency` |
| F3 | LOW | Disaster-aid validation errors lose structured field reasons | `[source-verified]` | `tools/registry/disaster-aid.ts:157-162` |
| F4 | LOW | No realized drought-mortality readout | `[source-verified]` | `engine/observe.ts`; `engine/observe-views.ts` |

### F1 — MEDIUM — Regime-only drought in `get_herd_status`

`foundation.ts:531-533` reads `state.climate?.regime?.kind === 'drought'` only, while `droughtActiveForState` (`events.ts`) is the authority used by the tick, observation, forage and bees. A declared drought under a neutral regime withers pasture and raises water demand while this read reports `droughtForageFactor = 1`.
**Fix:** call `droughtActiveForState(state, state.clock)` at `foundation.ts:531` and route projections through the `observe-views.ts` helpers.
**Regression scenarios:** positive — a declared drought under a neutral regime yields the same factor in status and observation; negative — status still reports factor 1 while the tick applies drought.

### F2 — MEDIUM — Stock-water notice ignores the multiplier

`herdHasTickReserves` computes `waterNeedL` without the drought multiplier, while `herdSufficiency` charges `waterNeedPerHead = base * (drought ? 1.5 : 1)`. The notice gate can read `waterOk` when real need is 50% higher, suppressing `STOCK_WATER_*` warnings.
**Fix:** pass `drought` into `herdHasTickReserves` and scale `waterNeedL` with the same shared helper.
**Regression scenarios:** positive — a drought herd near the water threshold gets a warning; negative — the warning is suppressed because need is understated by 1.5x.

### F3 — LOW — Disaster-aid validation loses field reasons

The catch in `disaster-aid.ts` collapses any `RangeError` into generic `VALIDATION_ERROR` with only `errorMessage`, hiding `lossDay`/`reportedDay` field paths.
**Fix:** validate bounds in the tool first and echo the field path in `data.field`.
**Regression scenarios:** positive — an out-of-range day returns the failing field name; negative — the agent gets a generic error and cannot correct the argument.

### F4 — LOW — No realized drought-mortality readout

Losses are posted but not attributed to drought in observation; no `droughtMortalityCents` field exists.
**Fix:** add `droughtMortalityCents` to the herd view from the unified drought helper.
**Regression scenarios:** positive — drought-attributed losses appear in observation; negative — realized mortality remains invisible to the agent.

## Resolved since the prior audit

| Prior item | Current status | Closing current symbol |
|---|---|---|
| Drought authority split across tick/observation/forage/bees — HIGH | RESOLVED IN LIVE PATHS `[source-verified]` | `events.ts#droughtActiveForState`, consumed by `livestock.ts`, `observe-views.ts`, `forage.ts`, `bees.ts` (residual only in `foundation.ts`, F1) |
| No realized drought factor readout | RESOLVED `[source-verified]` | `droughtForageFactor` published in `observe.ts`/`observe-views.ts` |
| No committed drought counterfactual | RESOLVED `[committed-artifact]` + `[source-verified]` | lens at `lifecycle-drivers-environmental.ts:834` |

## Evidence chain (no fix needed)

`isEventActive`/`droughtActiveForState` wired into herd creation; 1.5x water need in `livestock-tick-helpers.ts`; `isPastureGrowingSeason`/`paddockGrowthKgHa` with drought growth (`grazing.ts`); `reserveCoverageDays`/`conditionDrift`/`dailyMortality` with head-loss settlement; `FORAGE_DISASTER_EVENTS`/`evaluateDisasterAid` with settled `claim_disaster_aid`. No live provider or full suite was run.
