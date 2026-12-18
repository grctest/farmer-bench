# Stage 2 — Pressure and infection model

Verdict: **fully functional** (source-derived; no runtime probe).

Persona: seed `1`, `realism_v1`, canonical opening, 365-day horizon.

## Gate matrix

| Gate | Result | Basis |
|---|---|---|
| Exposed | pass | named helpers exported from `pests.ts`: `pestDegreeDaysForDay`, `leafWetnessHours`, `diseaseInfectionPressure`, `advancePestPressure` |
| Reachable | pass | `agronomy.ts#createAgronomySystem` and `crop-zones.ts#cropWeatherStress` call them on every tick for a planted field |
| Executed | pass | pressure is computed from seed/field/day/weather and written to stand telemetry |
| Effective | pass | pressure changes `fieldPestQuality` → `cumulativeQuality` → yield/grade, and seeds `settledProfile` |
| Observable / recoverable | pass | `stand.infectionPressure` and `leafWetnessHours` are published in `get_field_status`, `get_spray_stop_status`, `scout_field` and observation reports |
| Settled / durable | pass | persisted on `field.cropStand` via `withStandTelemetry` (`crop-zones.ts` lines 1802–1814) |
| Repeatable / economical | pass (static) | all draws are seed/day/field addressed; bounds are explicit |

## Evidence matrix

| Claim | Source symbol / location | Evidence class |
|---|---|---|
| Degree-days use daily mean clamped to base/upper | `pests.ts#pestDegreeDaysForDay` lines 850–872 (`max(0,(low+high)/2 - base)`) | source-verified |
| Rain wetness `min(24, precip×2.5)` | `pests.ts#leafWetnessHours` line 898 | source-verified |
| Dew wetness `min(10, max(0,12−tMin)/100×humidity×1.5)` | `pests.ts#leafWetnessHours` lines 899–902 (humidity = `humidityPct/100`) | source-verified |
| `diseaseInfectionPressure = thermal × wetness × canopy × (0.6+0.4×inoculum)`, default threshold 12 | `pests.ts#diseaseInfectionPressure` lines 970–1003; wetness term `(wetHours − threshold*0.5)/threshold` clamped 0..1 (line 995) | source-verified |
| Sclerotinia wetness threshold read from profile | `pests.ts#diseaseInfectionPressure` line 992 (`profile.leafWetnessThresholdHours ?? 12`) — profile supplies 12 | source-verified |
| Seeded daily pressure advance, bounded per day and capped | `pests.ts#advancePestPressure` lines 87–116 with `PEST_PRESSURE_BASIS_POINTS=10_000`, `PEST_PRESSURE_CAP_BASIS_POINTS=10_000`, `PEST_MAX_DAILY_ACCRUAL_BASIS_POINTS=2_500` (lines 21–23) | source-verified |
| Canopy susceptibility is stage-derived | `crop-zones.ts#CANOPY_SUSCEPTIBILITY_BY_STAGE` lines 1836–1844; `flowering:1`, `grain_fill:0.9` for the susceptible stages | source-verified |
| Inoculum from rotation host history | `crop-zones.ts#cropWeatherStress` lines 1940–1945 (same-crop records /3, clamped); shared host via `crop-quality.ts#ROTATION_PATHOGEN_HOST_GROUPS` lines 1664–1666 | source-verified |
| Live caller of infection pressure | `agronomy.ts` lines 1612–1618 (`cropWeatherStress`) and 1650–1678 (`pestPressureComponents` + `profileForCropState` with `Math.max(disease, infectionPressure)`) | source-verified |
| `sclerotiniaDiseasePressure` wetness-shaped value | `pests.ts#sclerotiniaDiseasePressure` lines 669–690 — clamp 0..1 of `pressure × (leafWetness/threshold)` | source-verified |

## Complete trace

- **Public tool / action & schema:** pressure is reached indirectly through
  `scout_field` (see Stage 1) and the read tools `get_field_status`,
  `get_spray_stop_status` (see Stage 9). No dedicated pressure-mutation tool is
  advertised — pressure is weather/state derived, which is the intended design.
- **Registration & availability:** `pests.ts` exports are engine symbols; no
  registry entry required. Read tools are registered in
  `src/farmbench/tools/registry/observability.ts#observabilityToolEntries`.
- **Handler:** agronomy tick calls `cropWeatherStress`, which calls
  `leafWetnessHours` and `diseaseInfectionPressure`; the resulting
  `infectionPressure` is used in `fieldPestQuality` through the `diseaseFactor`
  argument `(greenhouseFactor × (1 + 0.5 × infectionPressure))` at
  `agronomy.ts` lines 1743–1755 — so a wet, susceptible stand lowers daily quality.
- **Engine mutation:** `advanceFieldCrop` folds `pestQuality: pestQ` into the stand's
  cumulative quality (`agronomy.ts` lines 1996–2056); `withStandTelemetry` persists
  `infectionPressure` and `leafWetnessHours` (lines 1980–1982, 2081).
- **Scheduler / Night caller:** `createAgronomySystem` runs in the canonical tick
  order `scheduler → agronomy → … → observation` (`tick.ts#CANONICAL_SYSTEM_ORDER`).
- **Persisted state / invariants:** `field.cropStand.infectionPressure`,
  `leafWetnessHours`, `cumulativeQuality`; `assertStateInvariants` accepts them as
  bounded numbers (no dedicated sclerotinia invariant exists — not required).
- **Observation / alert:** `crop:infection` and `crop:head_rot` alerts in
  `observe-alerts.ts` lines 1398–1428.
- **Ledger / NAV:** no direct posting; pressure feeds harvest value (Stage 6) and
  growing-crop NAV through `cumulativeQuality` (Stage 11).

## Source-derived arithmetic (not a runtime result)

For the entity's 10/28 °C band, a day with `tMin=18`, `tMax=30` yields
`pestDegreeDaysForDay = ((18+28)/2) − 10 = 13` DD. Reaching the 380-DD threshold
needs ≈30 such days — reachable inside a 365-day season, so the degree-day band
does **not** create an impossibility. A 10 mm rain day gives `leafWetnessHours =
min(24,25)=24`, clearing the 12 h threshold; a humid dew-only day at `tMin=8`,
`humidity=80%` gives `4×0.8×1.5 = 4.8 h`, below threshold — i.e. the model
requires rain for a high Sclerotinia infection day. All figures `source-verified`.

## Findings referenced

- None unique to this stage. The advisory-only degree-day band is Stage 3/DBS-05.
