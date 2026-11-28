# Event lifecycle

Checks roll/stage/active lifecycle, magnitude ceiling, stock-out impact and advance notices.

## Documented intent
- `lat.md/events-markets.md#Events`, `lat.md/weather.md#Compound disaster campaigns`: notices reach the agent before onset; magnitude bounded.

## Current source
- `rollEvents`, `isEventActive`, `createEventSystem` are wired; `eventMagnitude` and `EVENT_MAGNITUDE_CEILING` are consumed by market/community systems. `[source-verified]` (`engine/events.ts`, `engine/events-breadth.ts`, `market-system.ts`, `community.ts`).
- `stageForTick` (`engine/events.ts:754`) has **no callers** in `src/`; `createEventSystem` posts `EVENT_*` notices only at trigger/onset. `[source-verified]`.
- `stockOutImpact` (`events-breadth.ts:103`) has no production callers. `[source-verified]`.
- Compound campaigns are armed via `runConfig.activeDisasterCampaign`; catalog has 36 events and `DEFAULT_ENABLED_EXTREME_PACK` includes all 8 calibrated extremes. `[source-verified]`.

## Findings
- **EF-1 still open (High):** no watch/warning notices before onset. `[source-verified]`
- **EF-5 (part of) still open (Medium):** `stockOutImpact` is a dead helper. `[source-verified]`

## Resolved
- Earlier "extreme packs/campaigns inert" and "calibrated magnitude unused": **fixed**. `[source-verified]`

## Verdict
Event engine: **pass**. Advance notice: **gap**.
