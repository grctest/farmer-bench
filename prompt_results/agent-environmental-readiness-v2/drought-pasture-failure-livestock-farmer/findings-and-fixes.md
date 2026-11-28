# Findings and fixes — drought-pasture-failure livestock farmer (re-run)

Severity-ranked, current source at commit `b22a8a34`. Claims are `source-verified` by direct read; the committed counterfactual is additionally `committed-artifact`. **No runtime probe re-executed**; no live model provider invoked.

## Open findings (4)

| ID | Severity | Finding | Evidence | Location |
|---|---|---|---|---|
| F1 | **MEDIUM** | `get_herd_status` still uses regime-only drought authority | `source-verified` | `tools/registry/foundation.ts:531-533` vs `events.ts:117`, `observe-views.ts:2260` |
| F2 | **MEDIUM** | Stock-water notice ignores the 1.5× drought multiplier | `source-verified` | `engine/livestock-tick.ts:372` vs `livestock-tick-helpers.ts:330` |
| F3 | LOW | Disaster-aid validation errors lose structured field reasons | `source-verified` | `tools/registry/disaster-aid.ts:157-162` |
| F4 | LOW | No realized drought-mortality readout | `source-verified` | `engine/observe.ts:907-944`; `observe-views.ts` |

### F1 — MEDIUM — stale drought authority in `get_herd_status`

`foundation.ts:531-533` reads `state.climate?.regime?.kind === 'drought'` only, while the authoritative `droughtActiveForState` (`events.ts:117-125`) is used by the herd tick, `buildObservation`, forage and bees. A declared drought event under a neutral regime withers pasture and raises water demand while this read tool reports `droughtForageFactor = 1`.
**Fix:** call `droughtActiveForState(state, state.clock)` at `foundation.ts:531` (and route `foundation.ts` projections through `observe-views.ts` helpers generally).

### F2 — MEDIUM — water-shortfall notice ignores the multiplier

`herdHasTickReserves` (`livestock-tick.ts:365-412`) computes `waterNeedL` at `:372` with no drought multiplier, while `herdSufficiency` charges `waterNeedPerHead = base × (drought ? 1.5 : 1)` (`livestock-tick-helpers.ts:330`). The notice gate can read `waterOk` when the real need is 50% higher, suppressing `STOCK_WATER_*` warnings.
**Fix:** pass `drought` into `herdHasTickReserves` and scale `waterNeedL` with the same shared helper.

### F3 — LOW — disaster-aid validation hides field path

`tools/registry/disaster-aid.ts:157-162` collapses any `RangeError` from `evaluateDisasterAid` into generic `VALIDATION_ERROR` with only `errorMessage`.
**Fix:** validate `lossDay`/`reportedDay` bounds in the tool first and echo the field path in `data.field`.

### F4 — LOW — no realized drought-mortality readout

Losses are posted but not attributed to drought in observation; no `droughtMortalityCents` field exists (grep: zero matches).
**Fix:** add `droughtMortalityCents` to the herd view from the unified drought helper.

## Previously reported, now fixed

| Prior finding | Current status | Evidence |
|---|---|---|
| Drought authority split tick/observation/forage/bees — HIGH | **RESOLVED in the live paths.** `droughtActiveForState` at `events.ts:117`; consumers `livestock.ts:354`, `observe-views.ts:2260`, `forage.ts:593`, `bees.ts:908`. Residual only in `foundation.ts` (F1). | `source-verified` |
| No realized drought readout (factor half) | **RESOLVED.** `droughtForageFactor` published at `observe.ts:930`, `observe-views.ts:2259-2261`. | `source-verified` |
| No committed drought counterfactual | **RESOLVED.** Lens at `lifecycle-drivers-environmental.ts:831`, present in committed reference. | `committed-artifact` + `source-verified` |

## Working mechanics (no fix needed)

`isEventActive` wired into the herd tick (`livestock.ts:354`); 1.5× water need (`livestock-tick-helpers.ts:330`); `isPastureGrowingSeason`/`paddockGrowthKgHa` with 0.1× drought growth (`grazing.ts:133,151,111,172`); `reserveCoverageDays`/`conditionDrift`/`dailyMortality` (`livestock-reserves.ts:272,136,194`) with explicit head-loss settlement (`livestock-tick.ts`); `FORAGE_DISASTER_EVENTS` + `evaluateDisasterAid` (`disaster-aid.ts:12,147`) and settled `claim_disaster_aid` with enabling tools (`registry/disaster-aid.ts:43,141`); schema args merged by `input-schema-fallbacks.ts#fallbackArgKeysFor:881-896`.
