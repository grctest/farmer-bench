# Stages — `winter_wheat`

Source re-derivation on 2026-12-29. Evidence class: `source-verified`; runtime
probe not performed. Overall verdict: **Not functional in the 365-day horizon**
(see [findings-and-fixes.md](findings-and-fixes.md#ww-01--critical--year_offset--1-harvest-is-unreachable-in-a-365-day-run)).

| # | Stage | Status (source) | Key verdict |
|---|---|---|---|
| 01 | [Identity, catalog, discovery](stage-01-identity.md) | implemented | id, flags, GDD, seed, year_offset discoverable; item WW-03 |
| 02 | [Site and soil](stage-02-site-soil.md) | implemented | soil/texture/pH/trafficability/mulch/rotation wired |
| 03 | [Nutrition](stage-03-nutrition.md) | implemented | 90 lb/ac N ref, beta uptake, harvest export wired |
| 04 | [Weather and climate](stage-04-weather.md) | implemented | vernalization gate live; Ky consumed |
| 05 | [Management](stage-05-management.md) | implemented | seedbed, spray efficacy, no-till refuse, Fusarium timed |
| 06 | [Planting calendar](stage-06-planting.md) | implemented / blocked by horizon | window + day 290 live; harvest unreachable in 365 days (WW-01) |
| 07 | [Growth and monitoring](stage-07-growth.md) | implemented | stages + vernalization + stress published |
| 08 | [Harvest timing](stage-08-harvest-timing.md) | implemented / blocked by horizon | moisture/drydown/sprout/shatter live; window unreachable in 365 d |
| 09 | [Harvest execution](stage-09-harvest-execution.md) | implemented | combine/header/gates/lot/straw wired |
| 10 | [Sale economics](stage-10-sale-economics.md) | implemented | shared settlement, channels, grades, straw |
| 11 | [Storage](stage-11-storage.md) | implemented | rot, heating, mycotoxin, drying, bin-entry gate |
| 12 | [Unsellable output](stage-12-unsellable.md) | implemented | sample/refusal/fallback, no phantom lots |
| 13 | [Profit, invariants, repeatability](stage-13-profit.md) | source-implemented; not proven | seed price breaks economics (WW-02); no runtime probe |

## Cross-cutting blockers

- **WW-01 (Critical)**: default 365-day horizon cannot reach the `year_offset = 1`
  harvest (absolute days 551–566). Use `season --days 730`.
- **WW-02 (High)**: seed at 1¢/seed = $13,500/ac.
- **WW-03 (High)**: harvest window `endDay` omits the year offset on the guide/field view.

