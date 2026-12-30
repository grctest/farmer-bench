# Verification

Re-verified on 2026-12-28 against the current `src/` and `lat.md/` tree with source inspection and fixed-seed runtime probes.

## Evidence classes

- `source-verified` — symbol read in the current tree.
- `runtime-probed` — executed with Bun 1.5.0 on 2026-12-28 via `createRun({ seed: '1' })`, `createSession` / `invokeTool`, `createAgronomySystem` + `runTick`, `buildStartingState`, and `runLensCounterfactual`.

## Source symbol anchors (all resolve)

| Anchor | File | Symbol | Exported | Live callers |
|---|---|---|---|---|
| `src/farmbench/engine/timing-curves.ts#frostKillFactor` | yes | yes | yes | `crop-kill-gates.ts`, validity |
| `src/farmbench/engine/weather.ts#FROST_CROP_HARDINESS_C` | yes | yes | yes | `water-rights.ts`, `crop-kill-gates.ts`, `water-operations.ts` |
| `src/farmbench/engine/weather.ts#frostHarvestGate` | yes | yes | yes | `harvest-gates.ts`, `registry-work-orders.ts`, `info-advice.ts`, `water-operations.ts` |
| `src/farmbench/engine/water-rights.ts#FROST_TENDER_CROPS` | yes | yes | yes | `water-operations.ts` |
| `src/farmbench/engine/water-rights.ts#PLANTING_FROST_HARDINESS_C` | yes | yes | yes | none (zero readers in `src/`) |
| `src/farmbench/engine/water-rights.ts#frostPlantingGate` | yes | yes | yes | `registry-work-order-planting.ts`, `observe-views.ts` |
| `src/farmbench/engine/water-rights.ts#frostProtectionOutcome` | yes | yes | yes | `water-operations.ts` |
| `src/farmbench/engine/water-rights.ts#frostGuardActiveOn` | yes | yes | yes | `water-operations.ts`, `registry/water-operations.ts`, `observe-views.ts` |
| `src/farmbench/engine/water-operations.ts#armFrostProtection` | yes | yes | yes | `registry/water-operations.ts` |
| `src/farmbench/engine/water-operations.ts#advanceWaterOpsNight` | yes | yes | yes | `agronomy.ts`, `labor-system.ts` |
| `src/farmbench/engine/water-operations.ts#frostHarvestGateForField` | yes | yes | yes | `registry/perennial-blocks.ts:408` |
| `src/farmbench/engine/water-operations.ts#MAX_FROST_ARMS_PER_NIGHT` | yes | yes | yes | `registry/water-operations.ts` |
| `src/farmbench/engine/protected-cultivation.ts#frostBufferC` | yes | yes | yes | `agronomy.ts`, `water-operations.ts`, `harvest-gates.ts`, `planting` |
| `src/farmbench/engine/crop-kill-gates.ts#evaluateCropKillGates` | yes | yes | yes | `agronomy.ts`, `crop-zones.ts` |
| `src/farmbench/engine/observe.ts#buildObservation` | yes | yes | yes | dispatch/read paths |
| `src/farmbench/engine/observe-views.ts#frostGuard` (field view) | yes | yes | n/a | `get_observation` |

## lat.md references (all resolve)

| Reference | Resolved |
|---|---|
| `lat.md/crops.md` (Planting timing, Weather losses, Yield and harvest) | yes |
| `lat.md/weather.md` (Forecasts, Field weather) | yes |
| `lat.md/land-water.md` (Irrigation hazards and frost, Water operations) | yes |
| `lat.md/tool-domains.md` | yes |
| `lat.md/tool-catalog.md` | yes |

## Runtime probe ledger

### P1 — orientation surface (seed `1`, day 1)

```
get_field_status -> fields[0] has crop/frostDamagePct, NO weatherOutlook
get_observation  -> weather.tMinC=-1.3, fields[0].weatherOutlook.forecast.tMinC=-0.8
                     band p10=-1.1 p50=-0.8 p90=-0.5, enablingTool=get_weather_forecast
get_weather_forecast days=7 -> targetDay 2 tMinC=2, targetDay 3 tMinC=-0.4 with bands
get_climate -> { regime: null, history: [], definition: null }   (year 0)
get_market_prices.basePricesCents -> corn, soybean, ... (crop id list reachable)
get_crop_guide corn -> no frostHardinessC field
```

### P2 — planting gate (seed `1`, day 1, `tMinC=-1.8`)

```
plant_field { fieldId:'F-001', cropId:'corn', seedUnits:1000 }
 -> FROST_RISK { forecastMinC:-1.8, failedStandRisk:0.65,
                 warnings:['frost_gate:freeze_forecast_requires_explicit_override'],
                 requiresOverride:true }
plant_field { ..., frostOverride:true }
 -> VALIDATION_ERROR { seedUnits < 20% of target }  (gate passed, seed check next)
```

`plantingFrostStandFails` (work-order-planning.ts:363) turns the override into a
seeded stand-failure roll at plant completion (`crop-completion.ts:947`).

### P3 — stand kill and guard timing (seed `1`, day 20, `tMinC=-3.2`)

```
evaluateCropKillGates({stage:'vegetative', cropId:'corn', frostMinC:-3})
 -> killCause 'frost', gradedFrostFactor 0

agronomy run over day 20 with a vegetative corn stand:
  tick 0 (morning->afternoon) stage failed, deathCause frost
  tick 1 (evening)            stage failed
  tick 2 (night)              stage failed
  tick 3 (next morning)       stage failed

pre-stamped same-night guard (frostGuardOrdinal 20, survivalFactor 0.85):
  night tick -> stage planted, cumulativeQuality 0.8804  (kill prevented)

public flow: manage_water_ops frost arm on day 20 -> OK (charged 18,000 cents)
  advance_one_day -> day 21 morning: stand failed, frostGuardOrdinal 20, factor 0.85
```

The arm resolves and stamps correctly, but the stand is already dead from the
morning tick of day 20.

### P4 — guard predicate vs readout (seed `1`, day 21, `tMinC=-3.9`)

```
state with frostGuardOrdinal=20, frostGuardSurvivalFactor=0.85 at day 21 morning
  agronomy morning tick -> stage failed, deathCause frost
  get_observation.fields[0].frostGuard
    -> { ordinal: 20, yearIndex: 0, day: 21, survivalFactor: 0.85, armed: true }
```

Agronomy requires `frostGuardOrdinal === year*365 + day` (21); the readout uses
`frostGuardActiveOn` (`ordinal === now - 1`) and reports `armed: true`, and its
`day` field is `(ordinal % 365) + 1` (20 -> 21).

### P5 — warm-night guard is not a penalty (FB-11-02)

```
day 100 (no frost) unguarded            -> cumulativeQuality 0.8764782852193647
day 100 (no frost) guard 0.85 same-day  -> cumulativeQuality 0.8764782852193647
```

Identical quality; the earlier "unconditional penalty" finding is resolved by
`frostSurvivalFactor = Math.max(gradedFrostFactor, frostSurvivalFactor)`.

### P6 — harvest gate (seed `1`, day 20, mature corn stand)

```
harvest_field { fieldId:'F-001' }
 -> FROST_RISK { forecastMinC:-3.2, qualityRisk:0.4, requiresOverride:true }
harvest_field { fieldId:'F-001', frostOverride:true }
 -> OK, work order WO-001 effectData { frostQualityRisk:0.4, frostOverride:true }
```

At settlement `crop-completion-harvest.ts:1385` applies `frostFactor = 1 - 0.4`
to `settledValueFactor` (price); grade is not rewritten by the factor.

### P7 — capacity, arming and pruning

```
manage_water_ops status -> frostArmCapacity { max:4, used:0, remaining:4, targetDay }
arm target day -> OK { capacityUsed:1, capacity:4 }; cash -18,000
two days later -> frostArms length 0, frostGuards []  (records pruned)
```

`MAX_FROST_ARMS_PER_NIGHT=4`, `MAX_FROST_ARM_RECORDS=24`, invariant at
`invariants-extra.ts:1464` hardcodes 24.

### P8 — structural buffer (seed `1`, day 1)

```
build_protected_structure greenhouse on F-001 (40 ac) -> OK, cost 6,000,000
get_protected_structure_status ->
  { kind:'greenhouse', protectedYieldFactor:1.00875, frostBufferC:0.1,
    seasonExtensionDays:2, conditionPct:100 }
```

4 °C greenhouse buffer x 1 acre / 40 acres = 0.1 °C.

### P9 — soybean gate bypass

```
FROST_TENDER_CROPS.includes('soybean') -> false
frostPlantingGate({cropId:'soybean', forecastMinC:-3}) -> gated false
frostHarvestGate({cropId:'soybean', forecastMinC:-3})  -> gated false
frostProtectionEligibility({cropId:'soybean', forecastMinC:-3})
  -> { eligible:false, code:'CROP_NOT_FROST_TENDER' }
```

`soybean` is the only catalog crop missing from `FROST_CROP_HARDINESS_C`
(`Object.keys(FROST_CROP_HARDINESS_C)` covers 16 of 17 catalog crops).

### P10 — fixed-seed season and lens

```
dailyWeather('1', d) in year 0: tMinC <= 3 on 152 days (days 1-31, 57, 246-365)
event roll (annual_probability 0.18): 0 frost events in year 0
runLensCounterfactual('frost-chain-farmer','1')      -> delta 0, pass false
runLensCounterfactual('frost-chain-farmer','1', 30)  -> delta 0, pass false
```

The lens is `cropLens('frost-chain-farmer','growing crops yield',160,55,...)`, a
yield-potential state patch, not a frost-chain realization.

### Unit tests run

```
bun test tests/unit/engine/enh-weather-calibration.test.ts tests/unit/engine/enh-slice-10.test.ts
  -> 30 pass, 1 fail (unrelated hail background-share agronomy test)

bun test tests/unit/engine/water-operations.test.ts tests/unit/engine/winterise-frost-irrigation-tasks.test.ts
  -> 17 pass, 1 fail (unrelated settle_elevator VALIDATION_ERROR)
```

All frost-chain unit tests pass; the two failures are outside the frost lens.

## Summary

- Anchors checked: 16; missing: 0.
- Zero-reader symbol: `PLANTING_FROST_HARDINESS_C`.
- lat.md references unresolved: 0.
- Runtime probes: P1-P10; all fixed-seed.
- Verdict: partially ready; the chain mutates state but is not end-to-end
  (morning-kill ordering, soybean gap, guard predicate mismatch) and the
  profit consequence is not established.

---

## Implementation verification (2026-12-30)

Re-verified after the remediation on Bun 1.5.0. The 2026-12-28 probe ledger
above is retained as historical pre-implementation evidence. Targeted commands
only (no full suite, no golden regeneration):

| Command | Result |
|---|---|
| `bun test tests/unit/engine/frost-chain-readiness.test.ts` | 10 pass, 0 fail (FR-01, FR-02, FR-03, FR-04, FR-05, FR-06, FR-07, FR-08 regressions) |
| `bun test tests/unit/engine/frost-hardiness-authority.test.ts tests/unit/engine/water-operations.test.ts` | 21 pass, 0 fail |
| `bun test tests/unit/w3-land-water.test.ts -t "frost"` | 2 pass, 0 fail (same-night guard predicate) |
| `bun test tests/unit/final-assets-water.test.ts -t "frost"` and `-t "night resolution"` | 1 pass, 0 fail each |
| `bun test tests/unit/engine/enh-weather-calibration.test.ts -t "frost"` | 5 pass, 0 fail |
| `bun test tests/unit/engine/enh-slice-10.test.ts -t "frost"` | 3 pass, 0 fail (arm eligibility + capacity readout) |
| `bun test tests/unit/engine/winterise-frost-irrigation-tasks.test.ts` | 7 pass, 1 fail (pre-existing unrelated `settle_elevator` VALIDATION_ERROR) |
| `bun test tests/unit/engine/enh-zone-kill-gates.test.ts` | 12 pass, 0 fail |
| `bun -e "runLensCounterfactual('frost-chain-farmer','1')"` | `deltaCents: 2542034`, `pass: true`, `carefulNavCents: 24677859`, `controlNavCents: 22135825` |
| `./node_modules/.bin/biome format --write <touched files>` | formatted (8 files); remaining biome findings are pre-existing `noShadow` / `organizeImports` warnings |

Intentional value changes (not regenerated): FR-01 moves frost kill to the
night tick; FR-05 applies a completion-day frost price factor to harvests that
were booked warm. Golden season hashes that encode pre-fix cold-day kills or
warm-booking harvests will differ.
