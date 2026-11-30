# Stage 2 — Pond siting and water (fish pond, rerun3)

Verified current: the 2000 L/acre/day demand is consumed at Night, and an absent water system is drought-curtailed so shortage reaches health and mortality. The formerly-High FP-01 gap is resolved. Verdict: mostly functional.

## Evidence matrix

| Claim | Source symbol | Evidence class | Result |
|---|---|---|---|
| 2000 L/acre/day demand | `animal-enterprises.ts#POND_WATER_L_PER_ACRE_DAY`, `pondWaterDeliveredL` | source-verified | pass |
| Drought shortfall reaches state | `pondDroughtSeverity` reads `dailyWeather`; `pondWaterDeliveredL` returns `demandL*(1-drought*0.75)` when no wells/rights | source-verified | RESOLVED (FP-01) |
| Health/mortality effect | `advanceAquacultureNight` water stress → health/mortality | source-verified | pass |
| No caller adequacy label | demand derived from pond acres + weather | source-verified | pass |

## Full trace

- **Tool/action:** `build_fish_pond` (siting/water source visible), water structures.
- **Handler/Night:** `advanceAquacultureNight` computes delivered water and stress.
- **Persisted state:** pond health/mortality; invariants on non-negative stocks.
- **Observation:** pond status discloses water conditions.

## Findings / now-fixed

- **FP-01 resolved**: no unconditional water adequacy; prior claim is historical/committed-artifact, current behavior source-verified.

## Renewal (current source, 2026-11-30)

**Stage 2 — Pond siting and water (fish pond, rerun3)** is **fully functional** against current source. Live symbols for this path include `animal-enterprises.ts#pondWaterDeliveredL/#pondDroughtSeverity/#careForFishPond`, `community.ts#WATER_SETBACK_MIN_DISTANCE_M`, `fishProvisionalPrice`, `createFishHarvestWorkOrder`, `buildObservation`, `runTick`, `assertStateInvariants`. No finding remains open for this stage. Evidence is **source-verified** by direct reads; no runtime provider, dispatcher probe or full test suite was run, so no `runtime-probed` claim is made.
