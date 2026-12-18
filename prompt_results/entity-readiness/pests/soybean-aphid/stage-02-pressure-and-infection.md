# Stage 2 — Pressure and infection model

**Verdict: Fully functional** (degree-day figure is advisory by design; see SA-04).
Evidence class: **source-verified** (static; no runtime probe).

## Evidence matrix

| Gate | Status | Evidence (file#symbol:lines) | Class |
|---|---|---|---|
| Exposed — profile math present | Pass | `pests.ts#pestDegreeDaysForDay:850–872`, `#leafWetnessHours:878–903`, `#diseaseInfectionPressure:970–1003` | source-verified |
| Formula parity with prompt | Pass | Rain `min(24, precip×2.5)` (898); dew `min(10, max(0,12−tMin)/100×humidity×1.5)` (899–901); infection `thermal × wetness × canopy × (0.6+0.4×inoculum)`, default wet threshold 12 (992–1002) | source-verified |
| Seeded pressure | Pass | `agronomy.ts#pestPressureComponents:913–970` hashes `seed:fieldId:cropId` and grows insects with day/daysPlanted bounds (919–922, 950–957) | source-verified |
| Bounded pressure | Pass | `PEST_PRESSURE_CAP_BASIS_POINTS=10_000`, `PEST_MAX_DAILY_ACCRUAL_BASIS_POINTS=2_500` (`pests.ts:22–23`); `pestAddBasisPoints` (71–83) clamps 0..cap | source-verified |
| Stage / guild gating | Pass | `pests.ts#pestDegreeDayShare:906–917`; `agronomy.ts:974–996` zeroes non-susceptible stages and non-selected guilds | source-verified |
| Live caller for aphid pressure | Pass | `agronomy.ts:940` calls `advancePestPressure`; nightly `pestQ` at 1691–1755; `fieldPestQuality:1090–1107` | source-verified |
| Weather-driven infection caller | Pass | `crop-zones.ts:1903–1946` calls `leafWetnessHours` and `diseaseInfectionPressure` for the disease profile (white mould on soybean); aphid itself is insect guild, so this path is "where applicable" only | source-verified |
| Observation / recovery | Pass | `scout_field` publishes noisy guild components (`field-work.ts:874–891,965–967`); `observe-alerts.ts#pestForecastAlerts:2134–2220` publishes next-day advisory pressure | source-verified |
| Settled / durable | Pass | Pressure folds into `stand.cumulativeQuality` via `advanceFieldCrop` (`agronomy.ts:1996–2033` → `crop-completion.ts#advanceFieldCrop:1848–1916`) | source-verified |

## Complete trace

- **Public tool/action and schema:** `scout_field` (M/A/E/*, `fieldId`, `zoneId`);
  `get_field_status` / `get_crop_guide` expose stage and GDD. No caller can inject
  a pressure value (`pestPressureComponents` takes seed/day/field/crop only).
- **Registration and availability:** engine helpers, not tools; single definitions.
- **Handler:** `field-work.ts#scout_field:748–806`; nightly agronomy pass
  `agronomy.ts:1650–1662` builds pressure components with `pestWeatherInputFor`
  (1005–1017) from field weather.
- **Engine mutation:** `advancePestPressure` (`pests.ts:87–116`) returns bounded
  pressure; `fieldPestQuality` returns the day's quality multiplier; `advanceFieldCrop`
  compounds it into `stand.cumulativeQuality` and `qualityHistory`.
- **Scheduler/Night caller:** `tick.ts#runTick:102–104` runs systems in canonical
  order (agronomy slot 4 of `CANONICAL_SYSTEM_ORDER:26–43`); agronomy night pass
  stamps quality and `settledPestProfileId`.
- **Persisted state and invariants:** `CropStand.cumulativeQuality`,
  `dailyQuality`, `qualityHistory`; `tick.ts:109,117` invariants; no aphid
  pressure field is canonical state (the pest-incident accumulator is
  observation-only — `pests.ts#pestIncidentAdvisory:217–247`, `observe.ts:4412`).
- **Observation/alert:** `pestPressure`/`pestIncidentAdvisory` advisory blocks;
  no hidden outbreak: scouting and forecast alerts disclose pressure.
- **Ledger/NAV settlement:** none directly at pressure stage; value reaches NAV
  through harvested lot quality (stage 6).
- **Exact source symbols:** `pests.ts#pestDegreeDaysForDay:850`, `#leafWetnessHours:878`,
  `#diseaseInfectionPressure:970`, `#pestDegreeDayShare:906`, `#pestAdvisoryPressure:1027`,
  `#pestDailyGrowth:1164` (advisory-only), `#advancePestPressure:87`;
  `agronomy.ts#pestPressureComponents:889`, `#pestWeatherInputFor:1005`,
  `#fieldPestQuality:1021`; `crop-zones.ts:1906,1918,1934`.

## Boundary note (SA-04, Low)

`pestAdvisoryPressure`/`pestDegreeDayPressure` (`pests.ts:1007–1046`) use the
degree-day share for the advisory figure, while live pressure uses seeded
day/field growth (`agronomy.ts:919–957`). The two can disagree; keep the advisory
label (`field-work-advisory.ts:267`, `observe-alerts.ts:2214`) and never credit the
advisory figure as settlement. `pestDailyGrowth` has no production caller.
