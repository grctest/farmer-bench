# Stage 6 — NAV

Field quality must reach scoring so a quality change is visible in NAV, not only in `data`.

## What works

`gridQualityFactorFor` (`grid-tick.ts:189-202`) reads `state.gridQuality.fields[fieldId]` and is called by `crop-completion.ts:1297` and `:1503`, which apply the factor to yield/settlement; canonical `stateHash` therefore reflects the settled quality. `applyGridTickToState` writes gridQuality into state at `:969-970`.

## What is broken or missing for an AI agent

Neither `get_field_status` nor `get_observation` (`engine/observe.ts`) projects `gridQuality`; the agent sees the NAV change but cannot attribute it to a zone quality change from the tool surface.

## How to fix it

Add `gridQuality.qDay/qDayByZone` to `get_field_status` and to `buildObservation` when the run is grid-enabled, with the source symbol `grid-tick.ts#gridQualityFactorFor`.

## Evidence

[source-verified] `grid-tick.ts:189-202,969-970`; `crop-completion.ts:1297,1503`; `engine/observe.ts` has no grid reference.
