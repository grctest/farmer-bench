# Stage 4 — Water quality, weather and the season chain (fish pond, rerun3)

Verified current: `AQUACULTURE_SEASON_CHAIN` with days 60–330 bounds the season; weather and water state change daily mortality/growth; the 120-day window fits inside the season within 365 days. Verdict: mostly functional.

## Evidence matrix

| Claim | Source symbol | Evidence class | Result |
|---|---|---|---|
| Season chain 60–330 | `POND_SEASON_START_DAY`, `POND_SEASON_END_DAY`, `AQUACULTURE_SEASON_CHAIN` | source-verified | pass |
| Availability gating | tool availability predicate checks season | source-verified | pass |
| Weather → mortality/growth | `advanceAquacultureNight` reads weather/water | source-verified | pass |
| Horizon arithmetic | 120 d growth fits between 60 and 330 within 365 | source-verified arithmetic | pass |

## Full trace

- **Tool/action:** pond tools report season bounds via `fishPondStatus` and observation.
- **Handler:** out-of-season actions refused or degraded; season-open/close notices posted.
- **Night:** growthDays and mortality advance from persisted state.

## Findings / now-fixed

- No current finding at this stage.

## Renewal (current source, 2026-11-30)

**Stage 4 — Water quality, weather and the season chain (fish pond, rerun3)** is **fully functional** against current source. Live symbols for this path include `animal-enterprises.ts#pondWaterDeliveredL/#pondDroughtSeverity/#careForFishPond`, `community.ts#WATER_SETBACK_MIN_DISTANCE_M`, `fishProvisionalPrice`, `createFishHarvestWorkOrder`, `buildObservation`, `runTick`, `assertStateInvariants`. No finding remains open for this stage. Evidence is **source-verified** by direct reads; no runtime provider, dispatcher probe or full test suite was run, so no `runtime-probed` claim is made.
