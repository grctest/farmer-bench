# Findings and fixes — livestock cold winter ration

Severity counts: **High 1 · Medium 3 · Low 2.**

---

## High

### H1. Confined housing silently assumes heated water

- **Where:** `src/farmbench/engine/grazing.ts:559` (`const heated = input.waterHeated ?? input.housing === 'confined'`), called without `waterHeated` from `src/farmbench/engine/livestock-tick.ts:1337-1342`.
- **What happens:** Any confined herd reports `frozenWaterFraction = 0` and `iceBreakingHoursPerDay = 0` even when no heater was installed. The heater/ice-breaking decision the winter persona is built around is bypassed by a default.
- **Why it matters:** Unheated confined water never raises water demand, cuts intake, or charges labour; winter preparation at the trough is invisible to reserves and profit.
- **Fix:** Default `heated` to the herd's actual water state (`waterQuality.heated` / installed heater), not to the housing kind. Pass `waterHeated: herd.waterQuality?.heated === true` from the tick. If confined barns are genuinely heated by construction, require an explicit persisted flag and charge for it. Add a test: confined + unheated + `tMinC = -15` yields a positive frozen fraction and ice-breaking hours.

---

## Medium

### M1. Cold feed uplift only fires outside the growing season

- **Where:** `src/farmbench/engine/livestock-tick.ts:1328-1392` (block gated on `winterActive = !isPastureGrowingSeason(cropYearDay)`).
- **What happens:** A freezing snap during the growing season still drives thermal-band cold penalties and wind-chill mortality (`:244-252`) but never raises `feedNeedPerHead`. Demand and mortality disagree on the same cold day.
- **Fix:** Apply the temperature-driven uplift whenever `tMinC < 0`, independent of the stored-ration switchover. Keep `winterActive` only for the hay/silage substitution and bedding peak. Add a test with a sub-zero day inside the growing season.

### M2. Never-bedded herds escape the winter bedding shortfall

- **Where:** `src/farmbench/engine/livestock-husbandry.ts:807-828` (requires `beddingAgeDays !== null`).
- **What happens:** A herd that has never been bedded returns `age = null` and gets no shortfall penalty, even though no bedding is worse than stale bedding. `beddingDryFor` also treats `null` as not dry.
- **Fix:** Treat `null` as an unbounded age for the shortfall check (or as "no bedding" with its own stronger penalty). Distinguish "never recorded" from "freshly bedded" in the observation payload.

### M3. Bedding freshness uses two different windows and ignores the year index

- **Where:** `src/farmbench/engine/observe-alerts.ts:1639-1641` uses a 2-day window and `clock.day - beddingDay`; `src/farmbench/engine/observe-views.ts:2600-2606` also uses day-only arithmetic; `src/farmbench/engine/livestock-husbandry.ts:704`, `:786-804` use `BEDDING_DRY_DAYS = 7` and a year-aware `clockOrdinal`.
- **What happens:** The alert can call bedding wet when the husbandry path calls it dry (or the reverse), and bedding refreshed in December reads as a huge or negative age in January.
- **Fix:** Export one helper (e.g. `beddingAgeDays(herd, clockOrdinal)`) and use it in every observation and alert path; delete the 2-day literal. Add a year-boundary test.

---

## Low

### L1. Infinite coverage days can reach the agent surface

- **Where:** `src/farmbench/engine/livestock-reserves.ts:284` returns `Number.POSITIVE_INFINITY` when daily need is 0; `UNBOUNDED_DAYS_SENTINEL` exists at `:352`.
- **What happens:** JSON serialisation of `Infinity` becomes `null` or a string depending on the transport, which the agent may misread.
- **Fix:** Clamp/sentinel coverage values at the boundary (`publishedCoverDays`) and document the sentinel in the tool output.

### L2. Shelter does not reduce the base cold-band penalty

- **Where:** `src/farmbench/engine/livestock-tick.ts:244-252` (shelter scales only the wind-chill add-on) versus `src/farmbench/engine/livestock-ration.ts:1144-1149` (raw `tMinC` bands).
- **What happens:** A barn cuts wind chill but not the -20 °C band penalty, so housing under-performs its documented purpose in extreme cold.
- **Fix:** Route the band penalty through `mitigateThermalLoad`'s cold leg (which already has `coldFactor`) or scale the cold band by shelter before settlement.
