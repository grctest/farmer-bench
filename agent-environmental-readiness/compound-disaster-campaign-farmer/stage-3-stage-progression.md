# Stage 3 — Stage progression

Question: does each hazard fire in sequence, and are active stages visible to the agent? **Hazards do fire and are visible — but as independent stochastic events, not as a staged campaign.** No sequence or active-campaign stage list exists.

## What works

- Catalog hazard events are created and stored in `FarmState.events` by `createEventSystem` (`src/farmbench/engine/events.ts#createEventSystem:78-260`); each has `startTick`, `expiresAtTick`, severity, and affected systems, with deterministic ids and notices (`:120-133`, `:223-243`).
- Active events are genuinely computed and applied. `isEventActive` (`events.ts:28-40`) gates effects; in `src/farmbench/engine/agronomy.ts#createAgronomySystem` the flood/hail flags are read each tick (`:779-788`) and applied:
  - quality debits — hail `1 - 0.5 * hailDamageForField(...)` and flood `0.7` (`:1002-1018`);
  - stand-kill gates — `drown` when `floodActive` at emergence/vegetative (`:1058-1064`), `hail` shredding young tissue (`:1065-1071`), plus frost/drought/heat gates (`:1046-1106`). A killed stand is written `stage:'failed'` with a `deathCause` (`:1109-1117`).
  - flood also blocks field trafficability (`:790-793`), a real state effect.
- Hail geometry is real, not a notice: `hailSwathIntensity` (`src/farmbench/engine/weather.ts#hailSwathIntensity:740-778`) and `hailDamageForField` (`:781-...`) are called in `agronomy.ts:1005-1013`.
- Visibility: `get_events` / `get_events_summary` (`registry/events.ts:18-88`) surface stage via `eventStage` (`src/farmbench/engine/events-breadth.ts#eventStage:64-88`) and magnitude via `eventMagnitude` (`:49-55`); `buildObservation` raises active-event alerts (`observe.ts:881-891`) and same-day events (`:1023-1039`). [[lat.md/events-markets#Events]] [[lat.md/tools#Observations]]

## What is broken or missing for an AI agent

- **F-04 — no sequence.** Events are sampled independently per tick (`events.ts:97-130`, `catalog/data/events/events.json`: hail p=0.08/dur 2 ticks, flood p=0.05/dur 12 ticks). Nothing orders them into wind→hail→flood→replant, and no `activeCompoundDisasters` call marks a step as "stage 2 of 4".
- **F-01 — no active-stage list.** `activeCompoundDisasters` (`weather.ts:1100-1111`) is never called by a system, so `FarmState` holds no active campaign stage and no read tool can report one.
- **F-09/duplicate code — event summary aliases.** `events.ts:321-325` defines `summarizeEvents`, `buildEventSummary`, and `buildEventSummaries` as three aliases of `summarizeRecordedEvents`, none used in production; the live summaries come from `events-breadth.ts`. This is redundant API surface that can mislead an agent integrating against the wrong symbol.
- **F-06 — stage timing is coarse.** Event durations are in *ticks* (4 per day), so hail lasts 2 ticks (half a day) and flood 12 ticks (3 days); there is no campaign phase clock tying a stage to a specific work window or replant deadline.

## How to fix

1. Wire a campaign schedule (stage 2 fix) so campaign steps create/annotate the corresponding `EventState` rows with `campaignId` and `stageIndex`, keeping the existing `isEventActive` effects as the damage path.
2. Expose `activeStages` through `get_events` and a `campaignStage` field in `buildObservation` alerts, so the agent sees "hail active, stage 2/4, flood due in 1 day."
3. Delete the three unused event-summary aliases (`events.ts:321-325`) or route them to `summarizeEventBreadth` so there is one summary implementation.

## Evidence

Source-verified: `events.ts:28-40,78-260,321-325`; `agronomy.ts:779-793,1002-1117`; `weather.ts:740-788`; `events-breadth.ts:49-88,139-160`; `registry/events.ts:18-88`; `observe.ts:881-891,1023-1039`; `catalog/data/events/events.json`. Runtime seeded probe unavailable (environment EIO); see folder README.

Cross-links: [stage 2 — schedule](stage-2-schedule.md) · [stage 4 — compounding](stage-4-compounding.md) · [findings](findings-and-fixes.md)
