# Findings and fixes — drought-pasture-failure livestock farmer (re-run against current source)

Severity-ranked against working tree `b170effb`. Every claim is `source-verified` by direct read unless additionally labeled `runtime-probed` or `committed-artifact`. **A finding is listed as open only if it still reproduces against current source; resolved items are moved to the table at the bottom.**

**Verdict:** Drought authority is unified in live paths and the 1.5x water multiplier is real, but one read tool still uses regime-only drought, the water-shortfall notice ignores the multiplier, and outcomes are opaque. 4 open findings (2 medium, 2 low); three prior items resolved.

## Open findings (4)

| ID | Severity | Finding | Evidence | Location |
|---|---|---|---|---|
| F1 | **MEDIUM** | `get_herd_status` still uses regime-only drought authority | [source-verified] | `tools/registry/foundation.ts:531-533; engine/events.ts:304; engine/observe-views.ts:1990-1991` |
| F2 | **MEDIUM** | Stock-water notice ignores the 1.5x drought multiplier | [source-verified] | `engine/livestock-tick.ts:365-412; engine/livestock-tick-helpers.ts:330` |
| F3 | **LOW** | Disaster-aid validation errors lose structured field reasons | [source-verified] | `tools/registry/disaster-aid.ts:157-162` |
| F4 | **LOW** | No realized drought-mortality readout | [source-verified] | `engine/observe.ts; engine/observe-views.ts` |

### F1 — MEDIUM — `get_herd_status` still uses regime-only drought authority

`foundation.ts:531-533` reads `state.climate?.regime?.kind === 'drought'` only, while `droughtActiveForState` (`events.ts:304`) is the authority used by the tick (`livestock.ts:354`), observation (`observe-views.ts:1990-1991`), forage and bees. A declared drought under a neutral regime withers pasture and raises water demand while this read reports `droughtForageFactor = 1`.

**Fix:** Call `droughtActiveForState(state, state.clock)` at `foundation.ts:531` and route its projections through `observe-views.ts` helpers.

### F2 — MEDIUM — Stock-water notice ignores the 1.5x drought multiplier

`herdHasTickReserves` computes `waterNeedL` at `livestock-tick.ts:372` with no drought multiplier, while `herdSufficiency` charges `waterNeedPerHead = base * (drought ? 1.5 : 1)` (`livestock-tick-helpers.ts:330`). The notice gate can read `waterOk` when real need is 50% higher, suppressing `STOCK_WATER_*` warnings.

**Fix:** Pass `drought` into `herdHasTickReserves` and scale `waterNeedL` with the same shared helper.

### F3 — LOW — Disaster-aid validation errors lose structured field reasons

The `catch` at `:157-162` collapses any `RangeError` from `evaluateDisasterAid` into generic `VALIDATION_ERROR` with only `errorMessage`, hiding `lossDay`/`reportedDay` field paths.

**Fix:** Validate bounds in the tool first and echo the field path in `data.field`.

### F4 — LOW — No realized drought-mortality readout

Losses are posted but not attributed to drought in observation; no `droughtMortalityCents` field exists `[source-verified]`.

**Fix:** Add `droughtMortalityCents` to the herd view from the unified drought helper.

## Previously reported — re-verified status

| Prior item | Current status | Evidence |
|---|---|---|
| Drought authority split across tick/observation/forage/bees — HIGH | RESOLVED IN LIVE PATHS — `droughtActiveForState` at `events.ts:304`; consumers `livestock.ts:354`, `observe-views.ts:1990`, `forage.ts:574`, `bees.ts:913`. Residual only in `foundation.ts` (F1). | [source-verified] |
| No realized drought factor readout | RESOLVED — `droughtForageFactor` published at `observe.ts:968`, `observe-views.ts:1990`. | [source-verified] |
| No committed drought counterfactual | RESOLVED — lens at `lifecycle-drivers-environmental.ts:834`, present in committed reference. | [committed-artifact] + [source-verified] |

## Working mechanics (no fix needed)

- `isEventActive`/`droughtActiveForState` wired into herd creation (`livestock.ts:354`).
- 1.5x water need (`livestock-tick-helpers.ts:330`).
- `isPastureGrowingSeason`/`paddockGrowthKgHa` with drought growth (`grazing.ts:133,151,111,172`).
- `reserveCoverageDays`/`conditionDrift`/`dailyMortality` with head-loss settlement (`livestock-reserves.ts`, `livestock-tick.ts`).
- `FORAGE_DISASTER_EVENTS` + `evaluateDisasterAid` (`disaster-aid.ts:12,147`) and settled `claim_disaster_aid` with enabling tools (`tools/registry/disaster-aid.ts:43+`).
