# Gate 2 — Immediate and stateful

The first effect changes persisted crop, soil, water, herd, structure, work-order or event state. Evidence class: **source-verified**.

## Trace tuples

### W-FLOOD / W-HEAT compound step

| Field | Value |
|---|---|
| Public tool | `arm_disaster_campaign` (`campaignId`, `startDay`) |
| Handler | `src/farmbench/engine/events.ts#armDisasterCampaign` (posts the retainer) |
| Engine mutation | `runConfig.activeDisasterCampaign = { campaignId, startDay }`; the events Night pass appends `EventState` rows for steps whose `startDay === clock.day` |
| Persisted state | run config + event rows with `startTick`/`expiresAtTick`, severity, `affectedSystems`, `compoundFactor` |
| Observation | event watch/warning notices with days-to-onset and enabling tools |
| Recovery | respond to incident, drain, replant, insurance |
| Gate | `isEventActive` (inclusive start, exclusive expiry) |
| Exact symbol | `events.ts:875-920`; `weather-compound-disasters.ts#compoundDisasterSchedule` |

### W-HAIL per-field swath

| Field | Value |
|---|---|
| Handler | `weather.ts#hailSwathIntensity` (seeded band offset + along-track offset), `#hailDamageForField` |
| Engine mutation | crop damage through the agronomy quality path on the affected field only |
| Persisted state | stand quality/health, event row |
| Observation | hail event notice, field status |
| Exact symbol | `weather.ts:1550-1611`; `spatial/weather-field.ts#hailSwathForDay` |

### W-TILE blowout

| Field | Value |
|---|---|
| Handler | `agronomy-field-weather.ts#settleFieldWeatherAndSoil` → `tile-drainage.ts#stormTileBlowoutProbability` / `#applyTileBlowout` |
| Engine mutation | `tileBlowout: true`, repair work order queued |
| Persisted state | field drainage stamp |
| Observation | `TILE_BLOWOUT` notice |
| Recovery | `repair_tile` work order |
| Exact symbol | `tile-drainage.ts#applyTileBlowout` |

### W-BURST pipe

| Field | Value |
|---|---|
| Handler | `settleFieldWeatherAndSoil` (freezing, unwinterised, irrigated) |
| Engine mutation | burst stamp + `BurstRepairRecord` |
| Persisted state | `burstUntilDay`, `burstCostPosted`, repair record |
| Observation | once-per-field-year `BURST_PIPE` notice |
| Recovery | `repair_burst_pipe` (single billing authority) |
| Exact symbol | `water-rights.ts#burstPipeOutcome`, `#clearBurstFromField`; `agronomy-charges.ts#settleAgronomyCharges` |

### W-LIVESTOCK heat/cold

| Field | Value |
|---|---|
| Handler | livestock tick reading `HEAT_DANGER_THI` / `COLD_DANGER_WINDCHILL_C` |
| Engine mutation | intake factor, water freeze fraction, condition/health drift |
| Persisted state | herd health, condition, reserves |
| Observation | heat/cold alerts and reserve quality report |
| Gate | sale gate reads health/condition (welfare) |
| Exact symbol | `livestock-depth.ts`, `livestock-ration.ts#heatIntakeFactor`, `livestock-reserves.ts#waterFreezeFraction` |

## Verdict

Gate 2 passes: each weather trigger lands on persisted state read by settlement or a gate.
