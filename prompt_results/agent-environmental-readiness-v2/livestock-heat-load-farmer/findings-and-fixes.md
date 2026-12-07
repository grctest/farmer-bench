# Findings and fixes — livestock heat load

Severity counts: **High 1 · Medium 3 · Low 2.**

---

## High

### H1. Shelter heat relief is divided out and multiplied back for gain/yield

- **Where:** `src/farmbench/engine/livestock-tick.ts:872-901`.
- **What happens:** `baseGainMultiplier = discipline.gainMultiplier / thermalFactor` and then `effectiveDiscipline.gainMultiplier = baseGainMultiplier * … * thermalFactor`. The `thermalFactor` from `thermalReserveForHerd` (which already includes shelter relief via `mitigateThermalLoad`) cancels for gain and yield. Only the independently computed heat factor inside `herdDiscipline` survives. The two computations use different inputs (`heatFactorForHerd` with humidity/airflow/density/water vs the thermal-band path), so mitigation can be double-counted or lost depending on the herd.
- **Why it matters:** The agent's cooling investment is not reliably rewarded in production, only in mortality/health.
- **Fix:** Choose one authority. Either (a) remove the `/ thermalFactor … * thermalFactor` round trip and let `thermalFactor` apply once, or (b) keep `thermalFactor` for mortality/health only and stop seeding `discipline.gainMultiplier` with a second heat factor. Add a test asserting that raising `shelterKind` from `open` to `barn` strictly improves gain and yield on a 36 °C day.

---

## Medium

### M1. Unmanaged layer flocks pay the heat-intake penalty twice

- **Where:** `src/farmbench/engine/livestock-husbandry.ts:276-277` (early return sets `gainMultiplier`/`yieldMultiplier` to `heatFactor`) and `src/farmbench/engine/livestock-tick.ts:836-839` (`baselineHeatFactor` for unmanaged layers), multiplied together at `:876-883`.
- **What happens:** The comment claims the baseline avoids a double discount, but the early-return discipline already applied it.
- **Fix:** Set `baselineHeatFactor = 1` for all herds and rely on `herdDiscipline`'s heat factor, or make the early return leave gain/yield at 1 and let the baseline own the unmanaged path. Add a cross-species parity test at the same tMax.

### M2. Ventilation cools intake but not thermal mortality/health

- **Where:** `src/farmbench/engine/livestock-ration.ts:970-973` (airflow improves `heatIntakeFactor`) versus `shelterThermalRelief` (`:1173-1212`) and `mitigateThermalLoad` (`:1065-1094`), which ignore `ventilationAirflowHours`.
- **What happens:** The paid ventilation lever is only half-wired: it improves appetite but not the thermal mortality/health penalty that shelter relief does cut.
- **Fix:** Thread `ventilationAirflowHours` into `mitigateThermalLoad` (or into `shelterThermalRelief` as a supplemental heat factor) with the same bounded relief, or document explicitly that ventilation is intake-only and expose that in the tool description.

### M3. Two incompatible heat-fertility models

- **Where:** `heatFertilityFactor` (`src/farmbench/engine/livestock-ration.ts:890-902`, tMax-only, floor 0.5) used by `conceptionProbability`; `thiConceptionPenalty` (`src/farmbench/engine/livestock-breeding.ts:353-359`, THI with humidity, capped 0.15) used by `gestationLossProbability`.
- **What happens:** The same hot-humid day can sharply cut conception while barely raising gestation loss, with no shared calibration. Also `conceptionProbability` is thermoneutral whenever a caller omits `tMaxC` (`livestock-ration.ts:568-569`), so unverified breed paths silently ignore heat.
- **Fix:** Share a single heat-fertility curve (or justify the split in comments and tests), make `tMaxC` required for reproduction callers (or resolve it inside from the run weather), and add a test that a 38 °C / 80% RH day moves both conception and loss.

---

## Low

### L1. `mitigateThermalLoad` skips relief when health penalty is zero

- **Where:** `src/farmbench/engine/livestock-ration.ts:1072`.
- **What happens:** `if (!relief.applied || input.thermalHealthPenalty <= 0)` returns unmitigated, so a mortality-only load would not be sheltered. Current bands always pair mortality with health, but the guard encodes an implicit invariant.
- **Fix:** Apply relief to `thermalMortality` independently of the health-penalty guard.

### L2. Warning threshold and loss threshold are separate constants

- **Where:** `src/farmbench/engine/observe-alerts.ts:2722` (`HEAT_STRESS_TEMP_C`) versus `src/farmbench/engine/livestock-ration.ts:844-848` (`HEAT_BANDS.mortalityOnsetC = 35`).
- **What happens:** The agent's heat alert and the tick's mortality band can disagree, so lead time is not tied to the loss curve.
- **Fix:** Derive the alert threshold from `HEAT_BANDS` (or publish both in the alert payload).
