# Gate 1 — Triggerable and reachable

A seeded daily draw, event, campaign step or Night pass reaches each exposure. Evidence class: **source-verified**; runtime not re-probed.

| Id | Exposure | Reachable trigger | Caller | Persisted effect |
|---|---|---|---|---|
| W-BASE | Ordinary weather | `dailyWeather(seed, day)` on the `weather` stream | every tick via `weatherForRunDay`/`weatherForStateRead` | none by itself |
| W-HEAT | Heat dome | catalog event roll (`heatDomeArmedForYear` 1-in-6, hot-day streak gate) or `arm_disaster_campaign` | `createEventSystem` | `EventState` with `tMaxUpliftC` |
| W-FLOOD | Flood | catalog event (0.08) or campaign step | `createEventSystem` → incident | event row, incident |
| W-DROUGHT | Drought | catalog event (0.10) or climate regime | event/regime | event row, `climate` regime |
| W-HAIL | Hail swath | catalog event (0.20) | `createEventSystem`, `hailSwathForDay` | event row; per-field swath intensity derived |
| W-FROST | Frost / freeze | daily tMin under hardiness, frost pocket | agronomy tick | crop stand health/kill |
| W-WIND | Wind / derecho | catalog events (0.18 / 0.057) | event system | event row, incident |
| W-COMPOUND | Campaign chain | `arm_disaster_campaign` (paid retainer) or run-config `disasterCampaign` | `armDisasterCampaign`, `createEventSystem` | `runConfig.activeDisasterCampaign`; event rows per step |
| W-LIVESTOCK | Heat/cold stress | THI / windchill bands from weather | livestock tick | herd health, intake, water freeze |
| W-TILE | Tile blowout | storm-on-drained-field roll | `settleFieldWeatherAndSoil` | blowout stamp, repair order |
| W-BURST | Pipe burst | unwinterised irrigated field on a freezing night | `settleFieldWeatherAndSoil` | burst stamp, repair record |
| W-PEST | Pest/disease pressure | weather-driven pressure | `advancePestPressure` in agronomy | field pressure |
| W-PERENNIAL | Perennial loss | frost/disease on a block | agronomy, `perennialBlockFactor` | block yield history, injury |
| W-FORECAST | Forecast | `forecastWeather` / advice tools | info-advice | advisory only; no mutation |
| W-YEAR | Year rollover | `end_day`/`sleep` | clock | no weather legacy reset |

Every exposure is reached by a live seeded draw, event, campaign step or Night pass; none is prose-only. The compound campaign path is public (`arm_disaster_campaign`) and also selectable in run config (`facade.ts:206-210`).
