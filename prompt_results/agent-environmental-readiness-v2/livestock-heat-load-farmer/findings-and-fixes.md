# Findings and fixes — livestock heat load

Severity counts: **High 1 · Medium 3 · Low 2.** Enhanced counts: **High 0 · Medium 5 · Low 3** (H1 -> Medium, M2 -> Low, NEW-01/NEW-02 added).

---

## High (H1 regraded to Medium; kept here for traceability)

### H1 (High -> Medium). Shelter heat relief is divided out and multiplied back for gain/yield

- **Where:** `src/farmbench/engine/livestock-tick.ts:872-901`.
- **What happens:** `baseGainMultiplier = discipline.gainMultiplier / thermalFactor` and then `effectiveDiscipline.gainMultiplier = baseGainMultiplier * … * thermalFactor`. The `thermalFactor` from `thermalReserveForHerd` (which already includes shelter relief via `mitigateThermalLoad`) cancels for gain and yield. Only the independently computed heat factor inside `herdDiscipline` survives. The two computations use different inputs (`heatFactorForHerd` with humidity/airflow/density/water vs the thermal-band path), so mitigation can be double-counted or lost depending on the herd.
- **Why it matters:** The agent's cooling investment is not reliably rewarded in production, only in mortality/health.
- **Fix:** Choose one authority. Either (a) remove the `/ thermalFactor … * thermalFactor` round trip and let `thermalFactor` apply once, or (b) keep `thermalFactor` for mortality/health only and stop seeding `discipline.gainMultiplier` with a second heat factor. Add a test asserting that raising `shelterKind` from `open` to `barn` strictly improves gain and yield on a 36 °C day.
- **Re-verified / severity corrected (High -> Medium):** the round trip is still at `src/farmbench/engine/livestock-tick.ts:872-906` and is algebraically an exact no-op for gain and yield (`base * thermalFactor / thermalFactor`), so `thermalFactor` never reaches those outputs. But the claim that cooling is rewarded only in mortality/health is too strong: `herdDiscipline` feeds `heatFactorForHerd` with the same `shelterKind` (`src/farmbench/engine/livestock-husbandry.ts:228-249`) and that factor survives in `gainMultiplier`/`yieldMultiplier`. The defect is a duplicated, divergent heat model and a fragile cancellation, not a dead mitigation. Severity Medium.

---

## Medium (M2 regraded to Low; kept here for traceability)

### M1. Unmanaged layer flocks pay the heat-intake penalty twice

- **Where:** `src/farmbench/engine/livestock-husbandry.ts:276-277` (early return sets `gainMultiplier`/`yieldMultiplier` to `heatFactor`) and `src/farmbench/engine/livestock-tick.ts:836-839` (`baselineHeatFactor` for unmanaged layers), multiplied together at `:876-883`.
- **What happens:** The comment claims the baseline avoids a double discount, but the early-return discipline already applied it.
- **Fix:** Set `baselineHeatFactor = 1` for all herds and rely on `herdDiscipline`'s heat factor, or make the early return leave gain/yield at 1 and let the baseline own the unmanaged path. Add a cross-species parity test at the same tMax.
- **Re-verified:** the early return still sets both multipliers to `heatFactor` (`src/farmbench/engine/livestock-husbandry.ts:274-279`) and the tick still multiplies `baselineHeatFactor = heatIntakeFactor(runWx.tMaxC)` for unmanaged layers (`src/farmbench/engine/livestock-tick.ts:836-839,876-883`). Confirmed.

### M2 (Medium -> Low). Ventilation cools intake but not thermal mortality/health

- **Where:** `src/farmbench/engine/livestock-ration.ts:970-973` (airflow improves `heatIntakeFactor`) versus `shelterThermalRelief` (`:1173-1212`) and `mitigateThermalLoad` (`:1065-1094`), which ignore `ventilationAirflowHours`.
- **What happens:** The paid ventilation lever is only half-wired: it improves appetite but not the thermal mortality/health penalty that shelter relief does cut.
- **Fix:** Thread `ventilationAirflowHours` into `mitigateThermalLoad` (or into `shelterThermalRelief` as a supplemental heat factor) with the same bounded relief, or document explicitly that ventilation is intake-only and expose that in the tool description.
- **Re-verified / severity corrected (Medium -> Low):** `mitigateThermalLoad` still ignores airflow (`src/farmbench/engine/livestock-ration.ts:1065-1094`), but ventilation is not intake-only. Airflow raises the heat factor (`:969-973`), and the tick then scales thermal health and mortality by `1 / thermalFactor` (`src/farmbench/engine/livestock-tick.ts:261-289`) and mortality rate again by `thermalLoadMultiplier` (`:888-905`), so ventilation does reduce the thermal penalty indirectly. The proposed fix is a wrong target as written: adding ventilation to `mitigateThermalLoad` too would double-count it. Severity Low.
- **Improved fix:** consolidate heat mitigation into one authority (see NEW-01) instead of adding a second ventilation relief path; add a test that airflow strictly lowers thermal health/mortality on a 36 °C day and that it is applied exactly once.

### M3. Two incompatible heat-fertility models

- **Where:** `heatFertilityFactor` (`src/farmbench/engine/livestock-ration.ts:890-902`, tMax-only, floor 0.5) used by `conceptionProbability`; `thiConceptionPenalty` (`src/farmbench/engine/livestock-breeding.ts:353-359`, THI with humidity, capped 0.15) used by `gestationLossProbability`.
- **What happens:** The same hot-humid day can sharply cut conception while barely raising gestation loss, with no shared calibration. Also `conceptionProbability` is thermoneutral whenever a caller omits `tMaxC` (`livestock-ration.ts:568-569`), so unverified breed paths silently ignore heat.
- **Fix:** Share a single heat-fertility curve (or justify the split in comments and tests), make `tMaxC` required for reproduction callers (or resolve it inside from the run weather), and add a test that a 38 °C / 80% RH day moves both conception and loss.
- **Re-verified:** `heatFertilityFactor` is still tMax-only with a 0.5 floor (`src/farmbench/engine/livestock-ration.ts:890-902`), `conceptionProbability` still defaults to thermoneutral when `tMaxC` is omitted (`:568-569`), and `gestationLossProbability` still adds the humidity-aware, 0.15-capped `thiConceptionPenalty` (`src/farmbench/engine/livestock-breeding.ts:353-382`). Confirmed.

---

## Low

### L1. `mitigateThermalLoad` skips relief when health penalty is zero

- **Where:** `src/farmbench/engine/livestock-ration.ts:1072`.
- **What happens:** `if (!relief.applied || input.thermalHealthPenalty <= 0)` returns unmitigated, so a mortality-only load would not be sheltered. Current bands always pair mortality with health, but the guard encodes an implicit invariant.
- **Fix:** Apply relief to `thermalMortality` independently of the health-penalty guard.
- **Re-verified:** the early return `if (!relief.applied || input.thermalHealthPenalty <= 0)` is still at `src/farmbench/engine/livestock-ration.ts:1072`. Confirmed (Low).

### L2. Warning threshold and loss threshold are separate constants

- **Where:** `src/farmbench/engine/observe-alerts.ts:2722` (`HEAT_STRESS_TEMP_C`) versus `src/farmbench/engine/livestock-ration.ts:844-848` (`HEAT_BANDS.mortalityOnsetC = 35`).
- **What happens:** The agent's heat alert and the tick's mortality band can disagree, so lead time is not tied to the loss curve.
- **Fix:** Derive the alert threshold from `HEAT_BANDS` (or publish both in the alert payload).
- **Re-verified:** `HEAT_STRESS_TEMP_C = 32` (`src/farmbench/engine/safety-system.ts:70`) is used by the forecast alert (`src/farmbench/engine/observe-alerts.ts:2718`), while `HEAT_BANDS.mortalityOnsetC = 35` (`src/farmbench/engine/livestock-ration.ts:848`). Confirmed; the 32 °C alert actually matches `healthOnsetC`, so the mismatch is specifically with the mortality band.

## New findings (enhancement pass)

### NEW-01. Shelter relief compounds on thermal health and mortality

- **Severity:** Medium
- **Evidence class:** source-verified
- **File / symbol:** `src/farmbench/engine/livestock-tick.ts:253-260` and `:261-289` and `:888-905`; `src/farmbench/engine/livestock-ration.ts:1065-1094`.
- **Why:** the same shelter seam is applied at least twice. `mitigateThermalLoad` scales the thermal penalty by `heatFactor`/`coldFactor` (barn heat factor 0.5), then the tick computes `thermalFactor` from `heatFactorForHerd` (same shelter) and multiplies thermal health and mortality by `1 / thermalFactor`, and multiplies `discipline.mortalityRate` by `thermalLoadMultiplier = 1 / thermalFactor` again. A barn therefore gets compounded relief, and the amount depends on which clamp binds. This is hidden state: the agent cannot tell how much of its cooling investment is actually applied.
- **Fix:** apply shelter relief exactly once. Keep `mitigateThermalLoad` as the authority for thermal health/mortality, and stop re-deriving a stress multiplier from the intake heat factor (or make the intake factor a pure intake input with no shelter term and let mortality read only the mitigated load).
- **Positive regression:** on a 36 °C day, `barn` yields exactly one documented reduction in thermal health and mortality versus `open`, and the published relief note equals the applied factor.
- **Negative regression:** an `open`-ground herd keeps today's unmitigated bands bit-for-bit, and a thermoneutral day is unchanged.

### NEW-02. `heatFactorForHerd` ignores the shelter relief factors

- **Severity:** Medium
- **Evidence class:** source-verified
- **File / symbol:** `src/farmbench/engine/livestock-ration.ts:1035-1047`; `shelterThermalRelief` at `:1173-1214`.
- **Why:** once any shelter is applied, intake recovery is `share = heatRecoveryShareFor(speciesId)` regardless of shelter kind. A `barn` (heat factor 0.5), `shelter` (0.6) and `windbreak` (0.8) therefore produce the identical intake factor, so the mitigation ladder is not reflected in appetite even though it is in mortality/health. The tool's shelter choice is economically under-priced.
- **Fix:** use `relief.heatFactor` in the recovery formula (for example `1 - (1 - levered) * (1 - share) * (1 - relief.heatFactor)`) or interpolate the share by shelter kind; keep the species share as a cap.
- **Positive regression:** on the same hot day, `barn` gives strictly better intake than `windbreak`, which is strictly better than `open`.
- **Negative regression:** `open` and an unrecognised shelter keep the legacy factor, and a thermoneutral day returns 1.

## Enhancement pass summary

| Finding | Disposition | Evidence |
|---|---|---|
| H1 thermalFactor divide/multiply | Corrected (High -> Medium) | `livestock-tick.ts:872-906`; `livestock-husbandry.ts:228-249` |
| M1 unmanaged layer double penalty | Confirmed | `livestock-husbandry.ts:274-279`; `livestock-tick.ts:836-839,876-883` |
| M2 ventilation intake-only | Corrected (Medium -> Low; fix retargeted) | `livestock-ration.ts:1065-1094`; `livestock-tick.ts:261-289,888-905` |
| M3 two fertility models | Confirmed | `livestock-ration.ts:890-902,568-569`; `livestock-breeding.ts:353-382` |
| L1 mitigation skipped at zero health | Confirmed | `livestock-ration.ts:1072` |
| L2 alert vs loss thresholds | Confirmed | `safety-system.ts:70`; `livestock-ration.ts:848`; `observe-alerts.ts:2718` |
| NEW-01 compounded shelter relief | New (Medium) | `livestock-tick.ts:253-289,888-905`; `livestock-ration.ts:1080-1092` |
| NEW-02 shelter factors ignored for intake | New (Medium) | `livestock-ration.ts:1035-1047,1173-1214` |

Counts: confirmed 4, corrected 2, invalidated 0, superseded 0, needs-runtime 0, new 2. All source-verified; runtime not re-probed.

<!-- closure-pass:start -->
## Closure pass

| Finding | Severity | Disposition | Evidence / canonical |
| --- | --- | --- | --- |
| H1 thermalFactor divide/multiply | Medium | OPEN | `livestock-tick.ts:872-906` is still an exact cancellation; the two divergent heat models remain. |
| M1 unmanaged layer double penalty | Medium | OPEN | Early return sets gain/yield to `heatFactor` (`livestock-husbandry.ts:274-279`) and the tick multiplies `baselineHeatFactor` again (`livestock-tick.ts:836-839,876-883`). |
| M2 ventilation half-wired | Low | DUPLICATE prompt_results/agent-environmental-readiness-v2/livestock-heat-load-farmer/findings-and-fixes.md#NEW-01 | Retargeted fix is consolidation into the single mitigation authority (see NEW-01); airflow already enters `thermalFactor` and is applied at `livestock-tick.ts:261-289`. |
| M3 two fertility models | Medium | OPEN | `heatFertilityFactor` is tMax-only (`livestock-ration.ts:890-902`), `tMaxC` optional (`:568-569`), while `thiConceptionPenalty` is humidity-aware (`livestock-breeding.ts:353-382`). |
| L1 mitigation skipped at zero health | Low | OPEN | Early return at `livestock-ration.ts:1072`. |
| L2 alert vs loss thresholds | Low | OPEN | `HEAT_STRESS_TEMP_C = 32` (`safety-system.ts:70`) versus `mortalityOnsetC = 35` (`livestock-ration.ts:848`). |
| NEW-01 compounded shelter relief | Medium | OPEN | Shelter enters `mitigateThermalLoad` (`livestock-ration.ts:1080-1092`), then `1/thermalFactor` scaling (`livestock-tick.ts:261-289`) and `thermalLoadMultiplier` (`:888-905`). |
| NEW-02 shelter factors ignored for intake | Medium | OPEN | `heatFactorForHerd` uses only `relief.applied` and the species share, never `relief.heatFactor` (`livestock-ration.ts:1035-1047`). |
<!-- closure-pass:end -->
