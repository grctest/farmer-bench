# Stage 3 — Best and worst conditions

Entity: `grain_dryer`. Persona parameters: seed 1 selected but not executed; `standard`; canonical opening; 365-day horizon. Runtime dispatcher probes **not authorized**; claims are source-derived or committed-artifact intent.

## Verdict

- Overall stage verdict: **Partially functional**.
- Technical support: `aerationEquilibriumMoisturePct`, `mycotoxinRiskIndex`, `siloHeatingRisk`, `grainNightShrinkLoss` and `advanceWetHoldingClocks` consume seeded weather and lot state through live Night/observability callers. However wet-holding clocks are stamped only at `store_grain` (not at harvest), and `buildObservation` publishes lot risk and a `WET_HOLDING_LIMIT` alert but no dryer batch opportunity.
- Economic result: warm wet holding and spoilage do price into lot value/grade; profitability **not verifiable**.

## Evidence matrix

| Claim | Evidence class | Source / artifact | Result |
|---|---|---|---|
| `estimateDrying` consumes real weather/lot state | source-verified | `estimateDrying` `engine/drying.ts:79-128` takes quantity/moisture/target/rate but **no weather**; capacity/fuel are constants `:100,103-107` | partial (weather only via aeration/observability) |
| `aerationEquilibriumMoisturePct` consumes temperature + humidity | source-verified | `drying.ts:515-530`; live callers `tools/registry/observability.ts:156`, `drying.ts:928` via `aerateStorage` `storage.ts:603-614` | pass |
| `mycotoxinRiskIndex` is live at sale and observation | source-verified | `drying.ts:565-585`; callers `markets-tool-sell-spot.ts:381-393`, `observe-views.ts:367-373`, `observe-alerts.ts:1505` | pass |
| `advanceWetHoldingClocks` punishes delay | source-verified | `engine/storage-logistics.ts:263-313`; Night caller `engine/market-system.ts:233-253`; shrink `drying.ts:236-304`, `market-system.ts:326` | pass |
| Wet-holding clock starts at harvest | committed-artifact intent vs source | prompt §3.3 vs `wetHoldingClockAtHarvest` caller only `storage.ts:1288`; `withWetHoldingClockAtHarvest` `drying.ts:642-648` has no caller | **fail** (DRYER-011) |
| `buildObservation` publishes moisture, ambient conditions and next enabling batch tool | source-verified | `get_storage_status` `observability.ts:123-177` publishes air/risk/equilibrium; `WET_HOLDING_LIMIT` enabling tool `manage_storage` `observe-alerts.ts:1505`; no drying opportunity in `profit-opportunities.ts:61-65` | partial |

## Full trace

- **Public tool/action + exact schema** — `get_storage_status` (phase `*`, readOnly) keys `action/lotId/lot_id` (`tools/registry/observability.ts:123-177`); `manage_storage` action `aerate` keys `airTemperatureC`/`relativeHumidityPct` (ignored in favor of weather) and `airflowHours`/`exchangeRatePerHour` (`storage.ts:597-645`); `manage_storage estimate` keys `cropId`, `moisturePct`, `temperatureC`, `maxMoisturePct` (`storage.ts:814-839`) [source-verified].
- **Registration / availability predicate** — `observabilityToolEntries` and `storageToolEntries` assembled by `TOOL_REGISTRY` `tools/registry.ts:380-429`; phase filtering `:452-468`; no state predicate for wet lots [source-verified].
- **Handler** — `aerateStorage` builds air from `storageAirForDay(input, storageWeather(...))` (`storage.ts:603`, `engine/storage-logistics.ts:110-140` ignores overrides); `estimateStorage` computes `estimateDrying` + crop fuel range (`:888-908`) [source-verified].
- **Engine mutation** — `aerateGrainLot` re-moistens/regrades the lot and posts a `utilities`/`cash` fan-cost pair (`engine/drying.ts:892-1009`); Night shrink reduces lot quantity (`market-system.ts:326-345`) [source-verified].
- **Scheduler / Night caller** — `runTick` advances clock then systems (`engine/tick.ts:80-106`); market Night pass advances wet clocks and applies shrink/mycotoxin/silo-heating (`market-system.ts:233-345`); controller Night drying `automation.ts:518-550` [source-verified].
- **Persisted state + invariants** — lot `moisturePct`, `wetHoldingHours`, `wetHoldingLimitHours`, `grade`, `storageQuality` (`engine/state/storage-state.ts:21-49`); `assertStateInvariants` wet-clock pairing/unit checks `invariants.ts:380-420` [source-verified].
- **Observation / alert** — `get_storage_status` per-lot risk readout (`observability.ts:123-177`); `get_bin_safety_status` dust/fire risk (`infrastructure.ts:250-305`); `WET_HOLDING_LIMIT` notice with enabling tool `manage_storage` (`market-system.ts:237-253`, `observe-alerts.ts:1505`) [source-verified].
- **Ledger / NAV settlement** — aeration fan cost posts `utilities`/`cash` (`drying.ts:945-953`); spoilage degrades lot `valueCents` and grade (`market-system.ts:326+`, `markets-tool-sell-spot.ts:391-432`) [source-verified].
- **Exact source symbols** — `aerationEquilibriumMoisturePct`/`aeratedMoisturePct`/`mycotoxinRiskIndex` (`engine/drying.ts:515-585`); `grainNightShrinkLoss` (`:236-304`); `aerateGrainLot` (`:892-1009`); `advanceWetHoldingClocks` (`engine/storage-logistics.ts:263-313`); `storageAirForDay` (`:110-140`); `wetHoldingClockAtHarvest` (`drying.ts:606-639`); `get_storage_status` (`observability.ts:123-177`); `WET_HOLDING_LIMIT` (`market-system.ts:247`, `observe-alerts.ts:1505`); `runTick` (`engine/tick.ts:80-106`).
- **Evidence class** — [source-verified] for all code claims; [committed-artifact] for prompt intent; runtime **not re-probed**.

## Gates

| Gate | Status | Basis |
|---|---|---|
| Exposed | Pass | storage/observation tools exposed [source-verified] |
| Reachable | Partially | weather-derived air reachable; wet clock stamp gap (DRYER-011) |
| Executed | Pass | aerate and Night shrink mutate state [source-verified] |
| Effective | Pass | moisture/risk/grade/value change from persisted truth [source-verified] |
| Observable + recoverable | Partially | lot risk + wet-limit alert published; no drying opportunity |
| Settled + durable | Pass | spoilage/fan cost persist to ledger and lots [source-verified] |
| Repeatable + economical | Not verifiable | no fixed-seed run [source-verified] |

## Findings raised here

DRYER-011 (Medium). See `findings-and-fixes.md`.
