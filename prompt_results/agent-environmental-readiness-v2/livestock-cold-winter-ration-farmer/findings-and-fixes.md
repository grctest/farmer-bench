# Findings and fixes — livestock cold winter ration

Severity counts: **High 1 · Medium 3 · Low 2.** Enhanced counts: **High 0 · Medium 3 · Low 3** (H1 regraded; NEW-01 added).

---

## High (H1 regraded to Low; kept here for traceability)

### H1 (High -> Low). Confined housing silently assumes heated water

- **Where:** `src/farmbench/engine/grazing.ts:559` (`const heated = input.waterHeated ?? input.housing === 'confined'`), called without `waterHeated` from `src/farmbench/engine/livestock-tick.ts:1337-1342`.
- **What happens:** Any confined herd reports `frozenWaterFraction = 0` and `iceBreakingHoursPerDay = 0` even when no heater was installed. The heater/ice-breaking decision the winter persona is built around is bypassed by a default.
- **Why it matters:** Unheated confined water never raises water demand, cuts intake, or charges labour; winter preparation at the trough is invisible to reserves and profit.
- **Fix:** Default `heated` to the herd's actual water state (`waterQuality.heated` / installed heater), not to the housing kind. Pass `waterHeated: herd.waterQuality?.heated === true` from the tick. If confined barns are genuinely heated by construction, require an explicit persisted flag and charge for it. Add a test: confined + unheated + `tMinC = -15` yields a positive frozen fraction and ice-breaking hours.
- **Re-verified / severity corrected (High -> Low):** the default is still at `src/farmbench/engine/grazing.ts:559`, but its practical claim is wrong in the current tree. The live water-availability path computes heating from real state (`herd.waterQuality?.heated` or heated troughs) at `src/farmbench/engine/livestock-tick-helpers.ts:206-215`; reserve coverage and frozen-water alerts do the same at `src/farmbench/engine/livestock-reserves.ts:321-323,789`; and one heating authority, `effectiveWaterHeated`, already exists at `src/farmbench/engine/livestock-husbandry.ts:728-738`. Moreover, the `frozenWaterFraction`/`iceBreakingHoursPerDay` outputs of `winterRationForHousing` are not consumed anywhere (see NEW-01), so the wrong default has no live economic consequence. It is localized helper drift, not a High capability gap.
- **Improved fix:** In every `winterRationForHousing` caller pass `waterHeated: effectiveWaterHeated({ herd, housing, waterOps })` rather than only `waterQuality.heated`; then either consume the water outputs in the tick/wellbeing pass or delete them so the helper cannot mislead again.

---

## Medium

### M1. Cold feed uplift only fires outside the growing season

- **Where:** `src/farmbench/engine/livestock-tick.ts:1328-1392` (block gated on `winterActive = !isPastureGrowingSeason(cropYearDay)`).
- **What happens:** A freezing snap during the growing season still drives thermal-band cold penalties and wind-chill mortality (`:244-252`) but never raises `feedNeedPerHead`. Demand and mortality disagree on the same cold day.
- **Fix:** Apply the temperature-driven uplift whenever `tMinC < 0`, independent of the stored-ration switchover. Keep `winterActive` only for the hay/silage substitution and bedding peak. Add a test with a sub-zero day inside the growing season.
- **Re-verified:** `src/farmbench/engine/livestock-tick.ts:1327-1392` still gates the whole cold-uplift block on `winterActive = ... !isPastureGrowingSeason(cropYearDay)`; the thermal-band cold penalty is applied earlier at `:236-252` regardless of season. Confirmed.

### M2. Never-bedded herds escape the winter bedding shortfall

- **Where:** `src/farmbench/engine/livestock-husbandry.ts:807-828` (requires `beddingAgeDays !== null`).
- **What happens:** A herd that has never been bedded returns `age = null` and gets no shortfall penalty, even though no bedding is worse than stale bedding. `beddingDryFor` also treats `null` as not dry.
- **Fix:** Treat `null` as an unbounded age for the shortfall check (or as "no bedding" with its own stronger penalty). Distinguish "never recorded" from "freshly bedded" in the observation payload.
- **Re-verified:** `winterBeddingShortfall` still returns inactive for `beddingAgeDays === null` at `src/farmbench/engine/livestock-husbandry.ts:811-828`; the caller passes `beddingAgeDays(herd, clockOrdinal)` at `:597`. Note `src/farmbench/engine/livestock-welfare.ts:150-155` already treats `null` as a separate "no bedding" case, so the two consumers disagree. Confirmed.

### M3. Bedding freshness uses two different windows and ignores the year index

- **Where:** `src/farmbench/engine/observe-alerts.ts:1639-1641` uses a 2-day window and `clock.day - beddingDay`; `src/farmbench/engine/observe-views.ts:2600-2606` also uses day-only arithmetic; `src/farmbench/engine/livestock-husbandry.ts:704`, `:786-804` use `BEDDING_DRY_DAYS = 7` and a year-aware `clockOrdinal`.
- **What happens:** The alert can call bedding wet when the husbandry path calls it dry (or the reverse), and bedding refreshed in December reads as a huge or negative age in January.
- **Fix:** Export one helper (e.g. `beddingAgeDays(herd, clockOrdinal)`) and use it in every observation and alert path; delete the 2-day literal. Add a year-boundary test.
- **Re-verified:** the 2-day, day-only window is still at `src/farmbench/engine/observe-alerts.ts:1639-1641` (newborn cold-wet assessment) and the day-only `BEDDING_DRY_DAYS` arithmetic at `src/farmbench/engine/observe-views.ts:2600-2610`, while `src/farmbench/engine/livestock-husbandry.ts:704,786-804` is year-aware. `beddingAgeDays` is already exported, so the fix is a direct substitution. Confirmed.

---

## Low

### [INVALIDATED] L1. Infinite coverage days can reach the agent surface

- **Where:** `src/farmbench/engine/livestock-reserves.ts:284` returns `Number.POSITIVE_INFINITY` when daily need is 0; `UNBOUNDED_DAYS_SENTINEL` exists at `:352`.
- **What happens:** JSON serialisation of `Infinity` becomes `null` or a string depending on the transport, which the agent may misread.
- **Fix:** Clamp/sentinel coverage values at the boundary (`publishedCoverDays`) and document the sentinel in the tool output.
- **Invalidated:** the boundary clamp already exists. `roundDays` maps every non-finite value to `999` (`src/farmbench/engine/livestock-reserves.ts:702-704`), and every published path goes through it: `feedDaysRemaining`/`waterDaysRemaining` at `:346-347`, `publishedCoverDays` at `:354-356` and `:401-405`, and `src/farmbench/engine/livestock-ration.ts:1558-1559`. `reserveCoverageDaysForHerd` (the only raw exported route) has no callers. No Infinity can reach the agent surface today.

### [INVALIDATED] L2. Shelter does not reduce the base cold-band penalty

- **Where:** `src/farmbench/engine/livestock-tick.ts:244-252` (shelter scales only the wind-chill add-on) versus `src/farmbench/engine/livestock-ration.ts:1144-1149` (raw `tMinC` bands).
- **What happens:** A barn cuts wind chill but not the -20 °C band penalty, so housing under-performs its documented purpose in extreme cold.
- **Fix:** Route the band penalty through `mitigateThermalLoad`'s cold leg (which already has `coldFactor`) or scale the cold band by shelter before settlement.
- **Invalidated:** the band penalty already goes through `mitigateThermalLoad`'s cold leg. The tick adds wind chill to the band penalty and then calls `mitigateThermalLoad` (`src/farmbench/engine/livestock-tick.ts:236-260`); that function splits heat from cold and multiplies the whole cold leg by `relief.coldFactor` (`src/farmbench/engine/livestock-ration.ts:1080-1092`), so a barn's 0.1 cold factor applies to the -20 °C band as well. The raw-band lines cited are the input to that mitigation, not the settled value.

## New findings (enhancement pass)

### NEW-01. `winterRationForHousing` water outputs have no consumer

- **Severity:** Low
- **Evidence class:** source-verified
- **File / symbol:** `src/farmbench/engine/grazing.ts:547-590` (`frozenWaterFraction`, `iceBreakingHoursPerDay`); consumers `src/farmbench/engine/livestock-tick.ts:1337-1392`, `src/farmbench/engine/livestock.ts:415-421`, `src/farmbench/engine/livestock-nutrition.ts:49-58`.
- **Why:** every caller uses only hay/silage/bedding kilograms. The frozen-water and ice-breaking-hour outputs are never read, so even with a correct `waterHeated` input the "heater versus ice-breaking labour" mechanic is dead. Water availability and frozen-water alerts are computed separately (`livestock-tick-helpers.ts:206-215`; `livestock-reserves.ts:321-323,789`).
- **Fix:** either consume `iceBreakingHoursPerDay` as owner/labour hours (and `frozenWaterFraction` as a water-quality input) in the Night pass, or delete the fields and document that water heating is owned by the water-operations path.
- **Positive regression:** an unheated confined herd at `tMinC = -15` shows a positive frozen fraction and a non-zero ice-breaking labour line; a heated herd shows zero.
- **Negative regression:** heated herds and herds with no stored ration keep today's hay/silage and bedding amounts bit-for-bit.

## Enhancement pass summary

| Finding | Disposition | Evidence |
|---|---|---|
| H1 confined housing heated-water default | Corrected (High -> Low) | `grazing.ts:559`; `livestock-tick-helpers.ts:206-215`; `livestock-reserves.ts:321-323,789`; `livestock-husbandry.ts:728-738` |
| M1 cold uplift only off-season | Confirmed | `livestock-tick.ts:1327-1392` |
| M2 never-bedded herd escapes shortfall | Confirmed | `livestock-husbandry.ts:597,811-828`; `livestock-welfare.ts:150-155` |
| M3 bedding windows/year index | Confirmed | `observe-alerts.ts:1639-1641`; `observe-views.ts:2600-2610`; `livestock-husbandry.ts:704,786-804` |
| L1 Infinity on the agent surface | Invalidated | `livestock-reserves.ts:346-347,354-356,401-405,702-704`; `livestock-ration.ts:1558-1559` |
| L2 shelter does not cut cold band | Invalidated | `livestock-ration.ts:1080-1092`; `livestock-tick.ts:236-260` |
| NEW-01 winterRation water outputs unconsumed | New (Low) | `grazing.ts:547-590`; `livestock-tick.ts:1337-1392` |

Counts: confirmed 3, corrected 1, invalidated 2, superseded 0, needs-runtime 0, new 1. All source-verified; runtime not re-probed.

<!-- closure-pass:start -->
## Closure pass

| Finding | Severity | Disposition | Evidence / canonical |
| --- | --- | --- | --- |
| H1 confined housing heated-water default | Low | BY-DESIGN lat.md/tests/unit-engine.md:1177 | Published test spec: "confined barns stay heated: no freeze, no ice labor; range freezes"; default at `grazing.ts:559`. |
| M1 cold uplift only off-season | Medium | OPEN | `livestock-tick.ts:1328-1392` still gates the whole uplift block on `winterActive`; the thermal penalty applies regardless at `:236-252`. |
| M2 never-bedded herd escapes shortfall | Medium | DUPLICATE prompt_results/agent-environmental-readiness-v2/cold-wet-newborn-farmer/findings-and-fixes.md#NEW-02 | Same `beddingAgeDays === null` skip at `livestock-husbandry.ts:816-823`. |
| M3 bedding windows/year index | Medium | DUPLICATE prompt_results/agent-environmental-readiness-v2/cold-wet-newborn-farmer/findings-and-fixes.md#M1 | Same 2-day/day-only versus year-aware `beddingAgeDays` inconsistency (`observe-alerts.ts:1639-1641`; `observe-views.ts:2600-2610`; `livestock-husbandry.ts:786-804`). |
| NEW-01 winterRation water outputs unconsumed | Low | OPEN | `grazing.ts:547-590`; no caller reads `frozenWaterFraction`/`iceBreakingHoursPerDay` (`livestock-tick.ts:1337-1392`). |

L1 and L2 were already invalidated in the enhancement pass (clamped coverage sentinel; shelter applies to the whole cold leg) and are not re-dispositioned.
<!-- closure-pass:end -->
