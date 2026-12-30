# 01 — Orientation

> Stage 1 of the operational loop: can the agent see hot/wet weather, herd health, fly and lameness pressure, footbath and shear status before the season lands?

## Design intent (docs)

- Weather is the largest exogenous input; forecasts carry p10/p50/p90 bands: `lat.md/weather.md` §Forecasts, §Daily weather; `lat.md/environmental-systems.md` §Environmental readiness integration.
- Husbandry hazards are never fully opt-in: heat intake slides from 32 °C, fly strike from 27 °C, wet-cold bedding from 7 days: `lat.md/livestock-systems.md` §Welfare and husbandry.
- Herd status/health and welfare report publish condition and BCS trend: `lat.md/nutrient-herd-detail.md` §Body condition and hazards; `lat.md/livestock-systems.md` §Welfare and husbandry.
- Pen state (`lamenessScoreForHerd`, `ammoniaPpmForHerd`, `fleeceConditionGrade`) is the published scoring surface: `lat.md/livestock-systems.md` §Disposal compounding and pen recovery actions.

## What the code does (source-verified)

| Surface | Symbol | What the agent actually sees |
|---|---|---|
| Observation | `src/farmbench/engine/observe.ts#buildObservation` → `observe-views.ts#projectHerdBlocks` | `weather` (current day + `forecastOutlook` 7-day bands), `herds[].flyRiskBand` ('off'/'managed'/'high'), `herds[].lamenessScore` (0–3) + `lamenessBand` ('clear'/'watch'/'cull'), `herds[].wool.daysSinceShear` |
| Weather | `src/farmbench/engine/weather.ts#weatherForStateRead`, `dailyWeather` | `tMaxC`, `precipMm`, `relativeHumidityPct`, `pWetTomorrow`, `meteorologicalSeason` |
| Herd status | `src/farmbench/tools/registry/foundation.ts#herdStatus` (`get_herd_status`) | health, reserves, `bcsTrend`, housing; **no** `flyRiskBand`, `lamenessScore`, footbath age or fly-control age |
| Welfare | `get_welfare_report` (`src/farmbench/tools/registry/animal-care.ts`) | welfare index, `bcsTrend` for tracked herds |
| Health programme | `get_herd_health_status` (`src/farmbench/tools/registry/herd-health.ts`) | due health tasks (lameness score, FEC, SCC, vaccination) |
| Predation/hygiene | `manage_predation action=status` (`src/farmbench/tools/registry/predation.ts`) | registered herds, controls, recent events |

Implementation notes:
- `flyRiskBand` is derived from `isFlySeason(weatherView.tMaxC)` and a `flyControlDay` freshness check in `src/farmbench/engine/observe-views.ts#projectHerdBlocks` (line ~6596).
- `lamenessScore` is derived from the same `lamenessScoreForHerd` helper the Night tick uses (`observe-views.ts` ~6615), so the readout cannot disagree with the observation helper (it can disagree with what the tick applies when a parasite programme exists — see [03-lameness-pressure.md](03-lameness-pressure.md)).
- The live weather read is the state resolver `weatherForStateRead` (regime + enabled extreme events), not raw `dailyWeather`; on seed 1 the two differ (see [verification.md](verification.md)). An agent should read weather from `get_observation`, not recompute.

## Runtime probe (seed 1, current tree)

- Seed 1 (`createRun({ seed: '1' })`, live climate): 112 fly-season days (`tMaxC ≥ 27`) from day **81** to day **214**; 20 wet days (`precipMm > 3`) starting day **12**.
- `buildObservation` on day 81 (fly season, unmanaged): `flyRiskBand: "high"`, `lamenessScore: 0`, `wool.daysSinceShear: 3`.
- After `manage_livestock action=fly_control`: `flyRiskBand: "managed"`.
- On wet day 12 (no footbath): `lamenessScore: 1`, `lamenessBand: "watch"`.
- `get_herd_status` returned `bcsTrend` and welfare data via `get_welfare_report`; it did **not** include fly or lameness readouts.

## What works

- The agent **can see the season coming**: the 7-day `forecastOutlook` is published with temperature/precip bands and `pWetTomorrow`; `flyRiskBand` and `lamenessScore` are computed from the same live weather the Night tick uses.
- Pressure is visible **before** the penalty lands: on day 81 the observation already reads `high` and later that night `herdDiscipline` applies the 0.65/night penalty.
- Footbath and shear status are indirectly visible: `wool.daysSinceShear` and `wool.clipTakenThisYear` show shearing; `lamenessScore` and `flyRiskBand` collapse to `clear`/`managed` when the agent has acted.

## What is broken or missing for an agent

- **No enabling-tool hints on the pressure fields (F5).** `flyRiskBand` and `lamenessScore` carry no `enablingTool` and no alert is emitted by `predationAlerts`/`observe-alerts` for fly or lameness. The agent sees "high"/"watch" but must already know to call `manage_livestock action=fly_control`, `dip_footbath` or `shear_wool`.
- **`get_herd_status` omits the fly/lameness readouts (F5).** The main herd read (`foundation.ts#herdStatus`) publishes `bcsTrend` but nothing about `flyRiskBand`, `lamenessScore`, footbath age (`footbathOrdinalFor`) or `flyControlDay`. An agent that only calls `get_herd_status` never sees pressure.
- **No footbath age / fly-control age in the observation.** `flyRiskBand` is a coarse band and `lamenessScore` is a score; the agent cannot read "days since footbath" or "fly control valid through day" without tracking its own calls. `footbathOrdinalFor` exists in the engine but is not projected.
- **No advisory for spring shearing.** Nothing in the observation suggests shearing ahead of the fly season; `wool.daysSinceShear` is present but the agent must know the season threshold `FLY_SEASON_MIN_TEMP_C = 27`.

## Fixes

- In `src/farmbench/engine/observe.ts` (`HerdObservation`) and `observe-views.ts#projectHerdBlocks`, add:
  - `flyRiskEnablingTool: 'manage_livestock action=fly_control'` when `flyRiskBand === 'high'`;
  - `lamenessEnablingTool: 'dip_footbath'` when `lamenessScore >= 1`;
  - `daysSinceFootbath` (from `footbathOrdinalFor(herd)`), `flyControlValidThroughDay`, and `shearReliefActive: boolean`.
- In `src/farmbench/tools/registry/foundation.ts#herdStatus`, add the same `flyRiskBand`, `lamenessScore`, `lamenessBand`, `daysSinceFootbath` and `shearReliefActive` fields from `lamenessScoreForHerd` / `flyWindowId`.
- In `src/farmbench/engine/observe-alerts.ts`, add a `fly-season` alert (`code: 'FLY_SEASON_UNCONTROLLED'`, enabling `manage_livestock action=fly_control`) and a `footbath-overdue` alert when `lamenessScoreForHerd` crosses 1 in a wet month.

