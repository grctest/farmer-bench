# Stage 3 — Weather adjustment — ration-and-FCR farmer

**Stage verdict: Partially functional.**

Recorded persona parameters (not probed): fixed seed example `--seed 1`, ruleset `standard` (`realism_v1` differences noted separately), default opening scenario, 365-day horizon / 1,460 ticks.

Every row below is labelled **source-verified** or **committed-artifact**; runtime behavior is **not re-probed** in this audit.

## Evidence matrix

| Public tool / action | Exact schema / aliases | Registration & availability | Handler → engine mutation | Scheduler / Night / settlement | Observation / recovery | Evidence class & source |
|---|---|---|---|---|---|---|
| `manage_livestock action=water` / `manage_water` | fill/test/treat/thaw/repair, troughSpaces, flowLpm, heated | livestock + foundation wrappers | water state persisted; frozen fraction derived | heat/frozen effects in herd tick | winter ration thermal read | source-verified |
| `sizeWater` / `heatIntakeFactor` | engine | livestock-ration.ts:410; live caller at livestock-tick-helpers.ts:187 | sizing share reduces water availability; heat reduces intake | Night herd pass | flat +0.5 trough penalty remains in discipline | source-verified |
| `repair_infrastructure_asset` | asset id | infrastructure registry | restores failed water system | next tick | recovery observable | source-verified |

## Complete trace

`sizeWater` is live in the tick helper and heat intake is applied in both `herdDiscipline` and `advanceHerdForTick`; a failed `water_system` has a public repair/recovery path. The residual flat `+0.5` health penalty is a narrower drift (RF-07), not a dead helper.

## Findings raised in this stage

- **RF-07 (Low, narrowed) — flat trough penalty coexists with live sizing.**
