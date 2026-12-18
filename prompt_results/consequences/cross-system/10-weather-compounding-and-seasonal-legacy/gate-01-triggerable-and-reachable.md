# Gate 1 - Triggerable and reachable

**Verdict: PASS.**

Evidence class: **source-verified** for every caller below; **committed-artifact**
for catalog probabilities. No runtime probe.

A seeded daily draw, catalog event, campaign step or Night pass reaches each
exposure. Prose scenarios without a live caller are listed as gaps, not counted.

## Trace tuple

| Tuple field | Value | Evidence |
|---|---|---|
| Public tool/action and schema | `arm_disaster_campaign` (`campaignId` or `eventId`, `startDay`; phase `M/A/E`), `get_disaster_campaign` (read-only), `get_events`, `get_events_summary`, `get_extreme_outlook`, `respond_to_incident`, `harvest_field`, `plant_field`, `winterise_irrigation`, `repair_tile`, `repair_burst_pipe`, `manage_water_ops`, `manage_work_windows`, `get_climate` | `src/farmbench/tools/registry/events.ts#eventsToolEntries`; `src/farmbench/tools/registry/infrastructure.ts#infrastructureToolEntries`; `src/farmbench/tools/registry/water-operations.ts#waterOpsToolEntries`; `src/farmbench/tools/registry/work-windows.ts#workWindowToolEntries` |
| Registration/availability predicate | `TOOL_REGISTRY` immutable superset; `availableToolsForState` filters by phase, `tool.available(state)`, prerequisite domain and `externalLaborAllowed`; `arm_disaster_campaign` is `M/A/E` | `src/farmbench/tools/registry.ts#TOOL_REGISTRY`, `#availableToolsForState` (line 1054) |
| Handler | registry handler -> `armDisasterCampaign` / `armCatalogEvent`; read handler -> `compoundDisasterSchedule` / `activeCompoundDisasters` | `src/farmbench/tools/registry/events.ts` (orders 5.06, 5.07) |
| Engine mutation | `runConfig.activeDisasterCampaign`, `state.events[]`, retainer ledger post | `src/farmbench/engine/events.ts#armDisasterCampaign` (687), `#armCatalogEvent` (358) |
| Scheduler/Night caller | `createEventSystem` runs in the `events` slot of the canonical order and triggers catalog events per tick; campaign steps only when `clock.phase === 'night'` | `src/farmbench/engine/events.ts#createEventSystem` (755, campaign block 874-915); `src/farmbench/engine/tick.ts#CANONICAL_SYSTEM_ORDER` |
| Persisted state | campaign record on `runConfig`, event records with `startTick`/`expiresAtTick`, notices | `src/farmbench/engine/events.ts`; `src/farmbench/engine/state/types.ts` |
| Observation/alert | `get_disaster_campaign` returns schedule, active stages, hazard count, compound factor, enabling tool; `get_events`/`get_events_summary`; staged watch/warning notices for catalog events except `heat_dome` and `theft` | `src/farmbench/tools/registry/events.ts`; `src/farmbench/engine/events.ts#stagedEventNotices` (301) |
| Recovery action | `respond_to_incident` playbook actions | `src/farmbench/engine/emergency-response.ts#respondToIncident` (443) |
| Buyer/disposal gate | not directly; events feed crop quality and lots into `market-sale-paths.ts#saleRefusalFor` | `src/farmbench/engine/crop-completion-harvest.ts` |
| Ledger/NAV settlement | campaign retainer 250,000c (`professional_fees`/`cash`); incident losses; crop quality to NAV | `src/farmbench/engine/events.ts#DISASTER_CAMPAIGN_ARMING_COST_CENTS` (681); `src/farmbench/engine/emergency-response.ts#advanceIncidentsNight` (622); `src/farmbench/engine/scoring.ts#computeNav` (1032) |
| Exact source symbol and evidence class | `weather-compound-disasters.ts#COMPOUND_DISASTER_CAMPAIGNS`, `#compoundDisasterSchedule`, `#activeCompoundDisasters` - **source-verified** | this session |

## Reachability ledger

| Hazard | Reachable entry | Notes |
|---|---|---|
| Rain/heat/wind/humidity/GDD | `weather.ts#dailyWeather` (419) draws from the `weather` stream keyed by seed/day; `#weatherForStateRead` (2125) applies the persisted regime | **source-verified** |
| Drought | catalog event `drought` (annual probability 0.12) or campaign step `drought`; `droughtActiveForState` also reads the climate regime | **source-verified**; catalog **committed-artifact** |
| Frost | catalog event `frost` (0.18); cold nights also reach the annual kill gate through `frostKillMinC` without the event | **source-verified** |
| Hail | catalog event `hail` (0.2); `hailSwathIntensity` places the seeded band | **source-verified** |
| Flood | catalog event `flood` (0.08); `armCatalogEvent` special-cases a major flood duration | **source-verified** |
| Heat dome | `heatDomeArmedForYear` rolls 1-in-6 in the enabled extreme pack; requires Night plus a hot-day streak | `src/farmbench/engine/events.ts#heatDomeArmedForYear` (648), `#hotDayStreak` (626) **source-verified** |
| Wind/derecho | catalog events `wind` (0.18), `derecho` (0.057), `storm` (0.35) | **source-verified** |
| Compound campaigns | `arm_disaster_campaign` with one of five shipped campaign ids, or `startDisasterCampaign` from a scripted lifecycle driver | `src/farmbench/runner/lifecycle-drivers.ts` arms `hail_replant_squeeze` at day 90 **source-verified** |
| Tile blowout | Night roll in `settleFieldWeatherAndSoil` when tile installed, intact and no pending repair | `agronomy-field-weather.ts` 160-249 **source-verified** |
| Winter burst | Night pass when the field has an irrigation system, is unwinterised past day 280 and meets a cold snap | `water-rights.ts#winterisationStatus`/`#burstPipeOutcome` **source-verified** |
| Pest/perennial | `advancePestPressure` from the agronomy tick; perennial winter injury from `winterInjuryStampedField` | **source-verified** |
| Forecast/work window | `forecastWeatherWithConfidence`, `workWindowForDay` cached at Night | **source-verified** |

Every hazard family in the catalog has a non-zero annual probability
**[committed-artifact `lat.md/weather.md`]**, consistent with the catalog read.

## Gate-specific gaps

- The live hazard *bands* are opt-in (F-10-07): reachability does not imply the
  event is physically banded on a default run.
- Declared extreme triggers are unreachable (F-10-08), so reachability is of the
  live arm, not the declared trigger.
- Campaign steps whose resolved day exceeds 365 are never reached (F-10-09).
