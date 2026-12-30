# Verification

Re-verified on 2026-12-28 against the current `src/` and `lat.md/` tree, with fixed-seed runtime probes.

## Evidence classes

| Class | Use |
|---|---|
| `source-verified` | File/symbol presence, export status, code-path reads, lat.md anchors |
| `runtime-probed` | Fixed-seed `bun` probes over `buildStartingState` / tool registry (no model provider) |
| `not-probed` | Full 365-day scripted drought persona run (no dedicated driver; see F4) |

## Source symbol anchors

All present in the cited file and exported:

| Anchor | File present | Symbol present | Occurrences in `src/` |
|---|---|---|---|
| `src/farmbench/engine/livestock.ts#createLivestockSystem` | yes | yes | 2 files |
| `src/farmbench/engine/events.ts#isEventActive` | yes | yes | 14 files |
| `src/farmbench/engine/events.ts#droughtActiveForState` | yes | yes | 11 files |
| `src/farmbench/engine/water-rights.ts#droughtSeverityForState` | yes | yes | 9 files |
| `src/farmbench/engine/livestock-reserves.ts#LIVESTOCK_DROUGHT_WATER_NEED_MULTIPLIER` | yes | yes | 4 files |
| `src/farmbench/engine/grazing.ts#isPastureGrowingSeason` | yes | yes | 3 files |
| `src/farmbench/engine/grazing.ts#paddockGrowthKgHa` | yes | yes | 1 file (its module) |
| `src/farmbench/engine/grazing.ts#droughtForageFactor` | yes | yes | 5 files |
| `src/farmbench/engine/grazing.ts#advancePaddocksNight` | yes | yes | 2 files |
| `src/farmbench/engine/disaster-aid.ts#FORAGE_DISASTER_EVENTS` | yes | yes | 3 files |
| `src/farmbench/engine/disaster-aid.ts#evaluateDisasterAid` | yes | yes | 2 files |
| `src/farmbench/engine/disaster-aid.ts#disasterAidStatus` | yes | yes | 3 files |
| `src/farmbench/engine/observe.ts#buildObservation` | yes | yes | 10 files |
| `src/farmbench/engine/livestock-tick-helpers.ts#herdSufficiency` | yes | yes | 2 files |
| `src/farmbench/engine/livestock-tick-helpers.ts#settleMortality` | yes | yes | 2 files |
| `src/farmbench/engine/livestock.ts#updateLivestock` | yes | yes | 5 files |
| `src/farmbench/engine/livestock-reserves.ts#reserveQualityReport` | yes | yes | 5 files |
| `src/farmbench/engine/livestock-reserves.ts#reserveCoverageDays` | yes | yes | 1 file |
| `src/farmbench/engine/livestock-tick.ts#herdHasTickReserves` | yes | yes | 1 file |
| `src/farmbench/engine/observe-alerts.ts#herdDecisionProjection` | yes | yes | 2 files |

## Source files cited

All present: `livestock.ts`, `livestock-tick.ts`, `livestock-tick-helpers.ts`, `livestock-reserves.ts`, `grazing.ts`, `events.ts`, `water-rights.ts`, `disaster-aid.ts`, `observe.ts`, `observe-alerts.ts`, `observe-views.ts`, `foundation.ts` (tools), `registry-livestock.ts`, `registry/disaster-aid.ts`, `registry/logistics.ts`, `lifecycle-drivers-environmental.ts`.

## lat.md references

| Reference | Resolved | Heading anchor used |
|---|---|---|
| `lat.md/events-markets.md` | yes | `#Events` |
| `lat.md/land-water.md` | yes | `#Water operations`, `#Water rights` |
| `lat.md/compliance-trade.md` | yes | `#Finance, certification and program authority` |
| `lat.md/nutrient-herd-detail.md` | yes | `#Reserves and mortality` |
| `lat.md/tool-domains.md` | yes | `#Registry groups` |
| `lat.md/tool-catalog.md` | yes | `#Observation and memory` / `#Field and animals` |

## Runtime probes (fixed seed, Bun)

Probe scripts lived in `/tmp` (`drought-probe*.ts`) and were not added to the repo; they used `loadCatalogBundle`, `buildStartingState`, the tool registry and the live tick systems.

| Probe | Setup | Result |
|---|---|---|
| P1 water 1.5x | 10-head feedlot (40 L/day) night tick, ample reserves | wet drop 100 L, drought drop 150 L, ratio 1.5 |
| P2 pasture | day 120, rain 30, N 40, ceiling 3000 | normal 36 kg/ha, drought 3.6 kg/ha (0.1x); `isPastureGrowingSeason(120)=true`, `(300)=false` |
| P3 health | 350 L water over 4 night ticks | wet health 96.26 vs drought health 91.29, head 10 both |
| P4 severe drought | `severe_drought` armed day 120 | event active, `droughtActiveForState=false`, `droughtSeverityForState=0`, not in `FORAGE_DISASTER_EVENTS` |
| P5 aid flow | day 5 acreage+insurance → day 120 drought → file docs → claim | `claim_disaster_aid` OK, 120,000c receivable, 1 posting, grant_payment due day 165; duplicate denied |
| P6 readout | event-only drought | `get_observation` droughtForageFactor 0.1; `get_herd_status` droughtForageFactor 1 |

## Summary

- Anchors checked: 20; missing: 0.
- lat.md references unresolved: 0.
- Findings recorded: 6 (1 High, 3 Medium, 2 Low).

## Implementation verification (2026-12-30)

Targeted commands run after remediation:

| Command | Result |
|---|---|
| `bun test tests/unit/engine/drought-pasture-failure-livestock-farmer.test.ts` | **5 pass / 0 fail** (28 expect calls): severe_drought authority + aid coverage, F6 drought aid hint, `get_herd_status` factor/`droughtWaterNeedMultiplier`, drought water readouts + `reserve:water` alert, field pasture season gate, 365-day drought lens transform |
| `bun test tests/unit/engine/drought-heat-bloom-fixes.test.ts tests/unit/engine/w6-livestock-environment.test.ts` | **21 pass / 0 fail**: existing drought severity, apiary and disaster-aid behavior unchanged |
| `bunx biome check --write <11 touched files>` | **0 errors**; 7 pre-existing `noShadow` warnings unrelated to this change |

### New/changed symbols under test

- `src/farmbench/engine/events.ts#DROUGHT_EVENT_IDS`, `#isDroughtEventId`, `#isDroughtEventActive`, `#droughtAidPrerequisiteHint`, `#droughtActiveForState`
- `src/farmbench/engine/water-rights.ts#droughtSeverityForState`
- `src/farmbench/engine/disaster-aid.ts#FORAGE_DISASTER_EVENTS`
- `src/farmbench/engine/forage.ts` (reuses `droughtActiveForState`)
- `src/farmbench/engine/livestock-reserves.ts#dailyWaterNeedLPerHead`, `#reserveAlerts`
- `src/farmbench/engine/livestock-tick.ts#herdHasTickReserves`
- `src/farmbench/engine/livestock.ts#createLivestockSystem` field pasture season gate
- `src/farmbench/tools/registry/foundation.ts` `get_herd_status`
- `src/farmbench/engine/observe-alerts.ts#herdDecisionProjection`
- `src/farmbench/runner/lifecycle-drivers-environmental.ts#droughtPastureLens`
- `src/farmbench/runner/scenario-library.ts#DROUGHT_PASTURE_SEASON_DAYS`, `#runDroughtPastureSeasonCounterfactual`

### Reference artifact

`docs/reference/scripted-year-baseline.json` still holds the superseded
soil-fertility delta/hashes for the drought lens. Per operator direction the
golden file was not regenerated; a fresh reference capture belongs to the
reference-capture step and no test was weakened or skipped.

The dedicated 365-day lane
`scenario-library.ts#runDroughtPastureSeasonCounterfactual` is wired to the
lens transform, but the full-season execution was time-boxed out of this pass
(a single scripted year exceeds two minutes in this environment). The lens
transform and 365-day constant are covered by the targeted unit test above.
