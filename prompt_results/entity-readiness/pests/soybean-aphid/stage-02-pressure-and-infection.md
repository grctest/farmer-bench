# Stage 2 — Pressure and infection model

**Status: Partially functional (source-verified).** The seeded, bounded aphid pressure exists and
is live; the disease-only infection math is correctly unavailable to an insect profile.

## Evidence matrix

| Function | Behaviour | Class |
|---|---|---|
| `pestDegreeDaysForDay` (`pests.ts:882`) | daily mean capped to `[base, upper]`, minus base, floored 0 | source-verified |
| `leafWetnessHours` (`pests.ts:910`) | rain `min(24, precip×2.5)`, dew `min(10, max(0,12−tMin)/100×humidity×1.5)` (i.e. dewGap × humidity × 1.5) | source-verified |
| `diseaseInfectionPressure` (`pests.ts:1002`) | `thermal × wetness × canopy × (0.6 + 0.4×inoculum)`, default wet threshold 12; throws `TypeError` for non-disease profiles | source-verified |
| Aphid pressure path | `agronomy.ts:915` `pestPressureComponents` → `advancePestPressure` (`pests.ts:87`) with seeded `hash(seed:field:crop)` growth and `pestWeatherGrowthFactor` | source-verified |
| Bounded | per-day accrual capped 0.25 (`PEST_MAX_DAILY_ACCRUAL_BASIS_POINTS`), total capped 1.0 (`PEST_PRESSURE_CAP_BASIS_POINTS`) | source-verified |
| Seeded | deterministic hash of `seed:fieldId:cropId`, day and `daysPlanted`; weather from the run's seeded stream | source-verified |

## Trace

- **Public tool/action:** `scout_field` (order 17.5, `field_work`, phase `*`) reads the pressure;
  `get_field_status` and `buildObservation` expose the advisory projection.
- **Handler:** `field-work.ts:753-775`; `pestPressureComponents` called with no weather on the
  scout path (advisory), with `{weather: pestWeatherInputFor(localWeather)}` in the Night path.
- **Engine mutation:** none in the scout read; Night writes `cropQuality.pestQuality` and
  `settledPestProfileId` (`agronomy.ts:2066, 2111`).
- **Night caller:** `createAgronomySystem` (`agronomy.ts:1688-1806`).
- **Persisted state:** `field.cropQuality.pestQuality`, `field.cropStand.cumulativeQuality`,
  `field.cropQuality.settledPestProfileId`.
- **Observation:** `observe-alerts.ts:4600-4665` (`pestPressure`, advisory-only,
  `settlementInput: false`).
- **Ledger/NAV:** none at this stage.
- **Invariants:** `pestQuality` values must be `[0,1]` (`dailyQualityProduct` throws otherwise).

## Notes / defects

- `pestPressureComponents` does not accumulate across days; it recomputes a deterministic daily
  value from a fixed baseline (`{weeds:0.1, insects:0.08, disease:0.05}`). It is seeded and
  bounded, but not a history accumulator. That is the intended harness shape, not a defect.
- Degree-day influence on the live insect pressure is only through `pestDegreeDayShare` applied in
  `fieldPestQuality`'s `pestPressureComponents(... { degreeDays: stand.gddAccrued })`, which
  saturates early (`gddAccrued` / 420). Net insect pressure therefore plateaus well below 1.
- `diseaseInfectionPressure` throws for `soybean_aphid`; that guardrail is correct and prevents
  the insect profile from being fed wetness-based infection pressure.
