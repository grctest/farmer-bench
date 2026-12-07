# Findings and fixes — cold-wet newborn

Severity counts: **High 1 · Medium 3 · Low 2.**

---

## High

### H1. Brooder mortality is applied to the whole herd, not the young cohort

- **Where:** `src/farmbench/engine/livestock-husbandry.ts:467` (`headLost += Math.ceil(herd.head * brooder.mortalityRate)`).
- **What happens:** `assessBrooder` returns a chick-level mortality rate, but it is multiplied by total herd head. A 1,000-bird flock with a small young cohort can lose 20 birds to a brooder fault, including adults. The creep path nearby correctly uses `pigletHead` (`:476-479`).
- **Why it matters:** The protection investment is mispriced and the herd can be wiped out by a fault that should only affect chicks.
- **Fix:** Compute the brooder cohort head (e.g. `newbornHeadFor(herd)` or the cohort whose age is within the brooder window) and use `Math.ceil(cohortHead * brooder.mortalityRate)`. Add a test with a large flock and a small chick cohort.

---

## Medium

### M1. Bedding freshness uses contradictory windows and ignores the year index

- **Where:** `src/farmbench/engine/observe-alerts.ts:1639-1641` (2-day window, `clock.day - beddingDay`), `src/farmbench/engine/observe-views.ts:2600-2606` (day-only arithmetic, 7-day window), versus `src/farmbench/engine/livestock-husbandry.ts:704`, `:786-804` (`BEDDING_DRY_DAYS = 7`, year-aware `clockOrdinal`).
- **What happens:** Alert and settlement disagree on whether bedding is dry, and bedding refreshed in December is mis-aged in January.
- **Fix:** Use the single `beddingAgeDays(herd, clockOrdinal)` helper in all observation/alert paths; delete the 2-day literal. Add a year-boundary test.

### M2. Creep-zone warmth is herd-level only

- **Where:** `src/farmbench/engine/livestock-husbandry.ts:477` reads `herd.creepZoneWarmed`; cohort state exists at `src/farmbench/engine/state/realism-contracts.ts:97-101` and `state/herd-state.ts:314-315`.
- **What happens:** Tracked cohorts cannot carry their own creep protection; one boolean is applied to every piglet cohort in the herd.
- **Fix:** When cohort detail is active, assess creep per cohort (cohort head, cohort warmth/age) and roll the losses back to the herd. Keep the herd-level boolean as a fallback.

### M3. Fabricated brooder temperature from ambient tMax

- **Where:** `src/farmbench/engine/livestock-husbandry.ts:458-463`.
- **What happens:** With no recorded `brooderTempC`, the code uses `tMaxC - 3*min(4, age)` as the brooder reading. A cold day can trigger a cold-brooder penalty with no brooder, and a hot day can mask an overheated one.
- **Fix:** If `brooderTempC` is unset, report "no brooder recorded" and apply only the documented unmanaged-newborn cold-wet path, or derive a physical brooder temperature from a persisted brooder asset. Do not equate ambient air with a brooder.

---

## Low

### L1. Newborn age windows differ across protections

- **Where:** `newborn` is `daysSinceBirth <= 7` for cold-wet (`livestock-husbandry.ts:197-199`), but brooder/creep use `<= 21` (`:454-474`).
- **What happens:** Between day 8 and 21 a calf/chick is still a brooder/creep concern but no longer counts as newborn for cold-wet loss share.
- **Fix:** Define one young-stock age policy per species and reuse it, or document why the windows differ.

### L2. Cold-wet rain factor floors at 0.3 on dry days

- **Where:** `src/farmbench/engine/livestock-ration.ts:1304` (`rainFactor = precip <= 0 ? 0.3 : …`).
- **What happens:** A dry cold open field still carries a third of the rain exposure; the legs multiply without normalisation, so "dry" is never fully dry.
- **Fix:** Return 0 (or a documented minimum only when humidity is high) for `precip <= 0`, and add a test that dry open cold beats wet open cold.
