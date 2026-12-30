# Verification

Re-verified on 2026-12-28 against the current `src/` and `lat.md/` tree with both source inspection and fixed-seed runtime probes.

## Evidence classes

- `source-verified` — symbol read in the current tree.
- `runtime-probed` — executed with Bun 1.5.0 on 2026-12-28 using `createRun({ seed: '1' })`, `createSession` / `invokeTool`, `hailSwathIntensity`, `createAgronomySystem` + `runTick`, and `runLensCounterfactual`.

## Source symbol anchors (all resolve)

| Anchor | File | Symbol | Exported | Live callers |
|---|---|---|---|---|
| `src/farmbench/engine/weather.ts#hailSwathIntensity` | yes | yes | yes | `agronomy.ts`, `infrastructure-assets.ts`, tests |
| `src/farmbench/engine/weather.ts#hailDamageForField` | yes | yes | yes | `agronomy.ts`, tests |
| `src/farmbench/engine/spatial/weather-field.ts#hailSwathForDay` | yes | yes | yes | `grid-tick.ts`, tests |
| `src/farmbench/engine/yield.ts#hailDamageFactor` | yes | yes | yes | `agronomy.ts`, tests |
| `src/farmbench/engine/agronomy.ts#createAgronomySystem` | yes | yes | yes | `systems.ts` |
| `src/farmbench/engine/observe.ts#buildObservation` | yes | yes | yes | dispatch/read paths |
| `src/farmbench/engine/events-breadth.ts#eventMagnitude` | yes | yes | yes | `events.ts`/observation |
| `src/farmbench/engine/events.ts#activeHazardCount` | yes | yes | yes | `events.ts`/tools |
| `src/farmbench/engine/weather.ts#fieldLocationFromId` | yes | yes | yes | `weather.ts`, `spatial/*` |
| `src/farmbench/engine/crop-kill-gates.ts#HAIL_KILL_THRESHOLD` | yes | yes | yes | `agronomy.ts`, `crop-zones.ts` |
| `src/farmbench/engine/crop-kill-gates.ts#HAIL_BACKGROUND_INTENSITY_SHARE` | yes | yes | yes | `agronomy.ts`, tests |

## lat.md references (all resolve)

| Reference | Resolved |
|---|---|
| `lat.md/weather.md` | yes |
| `lat.md/spatial-realism.md` | yes |
| `lat.md/crops.md` | yes |
| `lat.md/tool-domains.md` | yes |
| `lat.md/tool-catalog.md` | yes |

## Runtime probe ledger

### P1 — orientation surface (seed `1`)

```
createRun({ seed: '1' }) -> fields [F-001 (40 ac, parcel home_place_40)]
get_field_status -> 1 row; keys include hailDamagePct=null, hailReplantRecommended=false
   no locationM, no weatherOutlook, no hail threat field
get_observation -> weather.windDirectionDeg=311, weather.windMs=11.1
   fields[0].locationM={xM:-1857,yM:-2193}
   fields[0].microclimate.hailRiskMultiplier=1
   fields[0].weatherOutlook={settled, forecast, convectiveCellIntensity, convectiveCorrelation}
   fields[0].driftGeometry.windDirectionDeg=311
get_weather_forecast days=7 -> point.windDirectionDeg present (255 on day 2)
get_field_microclimate -> profile{locationM, hailRiskMultiplier}, localWeather{tMinC,tMaxC,precipMm,windMs}
   localWeather has NO windDirectionDeg
get_climate -> {regime:null, history:[]} on year 0
get_events -> []
```

### P2 — public arming + alert (seed `1`, H-01/H-04 resolved)

```
arm_disaster_campaign {eventId:'hail', startDay:3}
 -> OK {severity:'medium', durationTicks:2, enablingTool:'get_events'}
get_events (day 1) -> stage 'watch', id EV-0-armed-hail-3, startTick 8, expiresAtTick 10
advance_one_day x2 -> day 3 morning (ticks 8)
get_events -> stage 'onset'
get_observation.alerts -> {id:'event:EV-0-armed-hail-3', message:'Hailstorm', severity:'medium'}
get_field_status -> hailDamagePct=null (no crop stand on the opening field)
```

Hail arming is publicly reachable and the vandalized event is visible. H-04's
`crop:hail:<field>` alert exists at `observe-alerts.ts:1589` (`>= 0.2` threshold);
it fires only after a stand has taken damage (source-verified).

### P3 — swath geometry across fields (seed `'1'`, `hailSwathIntensity`)

```
day 200: F-001 0.71 | F-002 0.43 | F-003..F-008 0.00
day 100: F-005 0.76 only
day 150: all 0
day 250: all 0
```

The band is directional and field-position dependent. `fieldLocationFromId`:
F-001 (-1857,-2193), F-002 (-4238,-515), F-003 (3381,1162), F-004 (48,-582),
F-005 (-2333,1096), F-006 (-4714,2774), F-007 (2905,4451), F-008 (-428,2707).

### P4 — per-field damage tick (seed `'probe-hail'`, day 120, medium hail)

State: two corn stands at `emergence`, one active hail event (2 ticks of the day,
`createAgronomySystem(10)` + `runTick` over all four ticks of the day).

```
F-001 swath 0.4879 -> hailDamagePct 29.03% -> cumulativeQuality 0.84097
F-002 swath 0.0000 -> hailDamagePct 17.85% -> cumulativeQuality 0.84986   (0.3 background share)
stage emergence, no hail kill on either field (HAIL_KILL_THRESHOLD 0.6 not reached)
```

Even the unhit field gets 17.85% hail damage from `HAIL_BACKGROUND_INTENSITY_SHARE`
(0.7 regional × 0.3 share × 0.85 emergence stage weight × 100).

### P5 — season dilution arithmetic (from `seasonQualityIndex`, phenology.ts:1078)

`seasonQualityIndex` averages each quality category across days, then takes the
weighted product with the crop sensitivities (`CROP_STRESS_WEIGHTS.corn` physical
weight 0.13). A single 2-tick hail day at grain_fill:

```
in-swath intensity 0.49 -> day physical 0.8898
  over 100 days: cumulativeQuality 0.999857 -> yield loss 0.0143%
background intensity 0.21 -> day physical 0.9527
  over 100 days: cumulativeQuality 0.999939 -> yield loss 0.0061%
```

A single non-lethal hail day cannot move realised yield by a whole percent.

### P6 — fixed-seed hail frequency (`uniform`/`rngPhaseCoordinate`, event roll)

```
seed 1: year 0 -> 0 hail ticks; first hit = year 2 day 311
seed 4: year 1 day 205, year 2 day 105
seed 6: year 1 day 111, year 2 day 359
seed 8: year 0 day 341, year 1 day 118, year 2 day 45
```

The shipped `hail` probability is 0.20/year (`events.json`), so seed 1's scored
year 0 has no hail at all.

### P7 — matching counterfactual lens

```
runLensCounterfactual('hail-swath-farmer','1')
 -> carefulNavCents 22050959, controlNavCents 22050959, navDeltaCents 0, pass false
```

The lens is `cropLens('hail-swath-farmer', 'growing crops yield', 160, 50, ...)` in
`src/farmbench/runner/lifecycle-drivers-environmental.ts:856`, i.e. a state patch of
`yieldPotentialPerAcre` (cropTransform → pairedCropStand), and it is run at the
default 1-day horizon where a yield-capacity patch does not reach NAV.

## Summary

- Anchors checked: 11; missing: 0.
- lat.md references unresolved: 0.
- Runtime probes: 7 (P1–P7); all fixed-seed.
- Verdict: partially ready; profit consequence not established (seed 1 has no hail in year 0 and the lens is a zero-delta proxy).

## Known resolved items (post-remediation)

- H-01 (public arming): `arm_disaster_campaign {eventId:'hail'}` succeeds and is visible in `get_events` (P2, `runtime-probed`).
- H-04 (hail damage alert): `crop:hail:<field>` alert exists at `observe-alerts.ts:1589` for `hailDamagePct >= 0.2` (source-verified).
- No-floor out-of-swath behaviour: out-of-swath fields stay below `HAIL_KILL_THRESHOLD` and cannot die from background hail (P4, `runtime-probed`). The `0.3` background floor itself remains (see F-01).

## Post-implementation verification (2026-12-30)

All findings were implemented in the current tree and checked with focused, time-boxed commands (no full suite, no golden/reference regeneration).

| Command | Result |
|---|---|
| `bun test tests/unit/engine/enh-weather-calibration.test.ts` | 18 pass, 0 fail (out-of-swath spared; grain_fill hail day persists `hailYieldFactor`) |
| `bun test tests/unit/engine/hail-swath-environmental.test.ts` | 6 pass, 0 fail (seed-1 year-0 hail; high-severity roll; outlook in status/microclimate; terminate/replant gate; per-zone swath; settlement factor) |
| `bun test tests/unit/reachable-thresholds.test.ts` | 10 pass, 0 fail |
| `bun test tests/unit/engine/enh-slice-18b.test.ts` | 6 pass, 0 fail |
| `bun test tests/unit/engine/enh-zone-kill-gates.test.ts` | 12 pass, 0 fail |
| `bun test tests/unit/engine/weather.test.ts` | 29 pass, 0 fail |
| `bun test tests/unit/w3-read-tools.test.ts` | 11 pass, 0 fail |
| `bunx biome check` on all touched files | no errors |
| `runLensCounterfactual('hail-swath-farmer','1',5)` | careful 22134435c, control 22134413c, `navDeltaCents: 22`, `pass: true` (time-boxed 5-day horizon; the spec's default horizon is 365 days) |

Intentional un-regenerated reference change: `docs/reference/scripted-year-baseline.json` still records the pre-rebuild `hail-swath-farmer` lens delta/hashes. The rebuilt 365-day paired swath lens intentionally changes them; the artifact was not regenerated per the operator directive.
