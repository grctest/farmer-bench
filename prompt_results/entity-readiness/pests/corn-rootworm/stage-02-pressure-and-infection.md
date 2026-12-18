# Stage 2 — Pressure and infection model

**Verdict: Fully functional for the pressure math (source-verified).** The degree-day, leaf-wetness, infection and per-day accrual helpers are seeded, finite-checked and bounded as specified. Rootworm is an insect, so the disease-only infection helper is correctly not applied to it; its live pressure is `advancePestPressure`.

## Complete trace

- **Public tool/action + schema.** Pressure is not a standalone public mutation; it is read through `scout_field`, `get_field_status`, `get_observation` (`FieldObservation.explain`) and the advisory forecast/alert tools. `[S]`
- **Registration / availability.** Read tools are phase `'*'` (`registry.ts`, `observability.ts#observabilityToolEntries`, `observe.ts#observeToolEntries`). `[S]`
- **Handler.** `scout_field` → `pestPressureComponents`; `get_field_status` → `observability.ts` scouting/pest block; `observe.ts#buildObservation` → `observe-views.ts#harvestExplainView`. `[S]`
- **Engine mutation.** `advancePestPressure` (`pests.ts#advancePestPressure`:87–116) applies bounded per-guild accrual with treatment efficacy; `agronomy.ts#fieldPestQuality` folds `pestQuality(pressure)` and `pestQualityFloor(profile, outbreak)` into the stand's daily quality product. `[S]`
- **Scheduler / Night.** `agronomy.ts#createAgronomySystem` runs the field pass every tick; `runTick` (`tick.ts:83–119`) runs registered systems in order and asserts invariants each day-phase. `[S]`
- **Persisted state / invariants.** `field.cropStand.cumulativeQuality` (daily quality product), `field.cropStand.gddAccrued`, `field.cropStand.infectionPressure`; `pestPressureBasisPoints`/`pestAddBasisPoints` cap at `PEST_PRESSURE_CAP_BASIS_POINTS = 10,000`, daily accrual at `PEST_MAX_DAILY_ACCRUAL_BASIS_POINTS = 2,500` (`pests.ts:21–83`). `[S]`
- **Observation / alert.** `scouting.ts#scoutingTruth` publishes bounded pressure; `observe-alerts.ts#pestForecastAlerts` publishes next-day advisory pressure; `pestObservationAlerts` publishes above-threshold alerts. `[S]`
- **Ledger / NAV.** Pressure itself posts no cash; only treatment orders settle through `weedCompletionCharges`. `[S]`

## Math verification (all `[S]`)

- `pestDegreeDaysForDay` (850–872): caps tMin/tMax into `[base, upper]`, returns `max(0, (low+high)/2 − base)`. For rootworm (10/30 °C) a mean 20 °C day yields 10 GDD. Finite checks throw.
- `leafWetnessHours` (878–903): `rainHours = min(24, precip×2.5)`, `dewHours = min(10, max(0,12−tMin)/100 × humidity × 1.5)`, returns `max(0, min(24, max(rainHours, dewHours)))`. Matches the prompt formula exactly.
- `diseaseInfectionPressure` (970–1003): `thermal × wetness × canopy × (0.6 + 0.4×inoculum)`, wetness `(leafWetness − threshold×0.5)/threshold` clamped, default wet threshold `12`. **Throws for non-disease profiles** (`pests.ts:978–980`) — correct for `corn_rootworm` (insect); this helper instead feeds `gray_leaf_spot` on corn via `crop-zones.ts:1934`.
- `pestDegreeDayPressure` (1007–1025): for insects returns `thermal × (0.85 + 0.15×rotation)` clamped to `[0,1]`; for diseases delegates to `diseaseInfectionPressure`. Bounded.
- `advancePestPressure` (87–116): each guild `current + clamp(round(growth×(1−efficacy)×10,000), ±2,500)` clamped `[0,10,000]`, converted back to 0..1. Seeded by `pestPressureComponents`'s FNV-style hash of `seed:fieldId:cropId` (`agronomy.ts:913–918`). Bounded.
- `pestDailyGrowth` (1164–1210) exists and is correctly gated on `susceptibleStage`, but has **no production caller** (only definition/export) — advisory-only, consistent with the prompt's scope guardrail. `[S]`

## Evidence matrix

| Gate | Evidence (file#symbol) | Class | Result |
|---|---|---|---|
| Exposed (reads) | `registry.ts#observeToolEntries`; `observability.ts#observabilityToolEntries` | S | Pass |
| Reachable | `registry.ts#availableToolsForState` | S | Pass |
| Executed — live accrual | `pests.ts#advancePestPressure`:87–116; `agronomy.ts#pestPressureComponents`:889–970 | S | Pass (seeded, bounded) |
| Effective — persisted | `agronomy.ts#fieldPestQuality`:1021–1108 → `stand.cumulativeQuality` | S | Pass (but see CRW-01/03 for identity/guild) |
| Effective — infection | `crop-zones.ts:1903–1946` `diseaseInfectionPressure` → `stand.infectionPressure` | S | Pass for disease guild; N/A for rootworm insect |
| Observable | `scouting.ts#scoutingTruth`:57–97; `observe-alerts.ts#pestForecastAlerts`:2174–2214 | S | Pass |
| Invariants | `pests.ts#pestPressureBasisPoints`/`pestAddBasisPoints`:60–83 | S | Pass (bounded) |
| Advisory-only label | `observe-views.ts:3289–3310` (`advisoryOnly: true`) | S | Pass |

## Regression scenarios

- **Positive:** rootworm day with 20 °C mean, 0 mm rain, 60% humidity: `pestDegreeDaysForDay(10,30,15,25)=10`, `leafWetnessHours` bounded, `advancePestPressure` keeps insects in `[0,1]`.
- **Negative:** non-finite tMin or upper ≤ base throws `RangeError`; a 5,000 bp one-day growth is clamped to 2,500 bp and total pressure to 10,000 bp.
