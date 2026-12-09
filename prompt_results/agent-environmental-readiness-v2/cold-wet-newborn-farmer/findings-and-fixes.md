# Findings and fixes — cold-wet newborn

Severity counts: **High 1 · Medium 4 · Low 3** (original 1/3/2 plus NEW-01 Medium and NEW-02 Low).

---

## High

### H1. Brooder mortality is applied to the whole herd, not the young cohort

- **Where:** `src/farmbench/engine/livestock-husbandry.ts:467` (`headLost += Math.ceil(herd.head * brooder.mortalityRate)`).
- **What happens:** `assessBrooder` returns a chick-level mortality rate, but it is multiplied by total herd head. A 1,000-bird flock with a small young cohort can lose 20 birds to a brooder fault, including adults. The creep path nearby correctly uses `pigletHead` (`:476-479`).
- **Why it matters:** The protection investment is mispriced and the herd can be wiped out by a fault that should only affect chicks.
- **Fix:** Compute the brooder cohort head (e.g. `newbornHeadFor(herd)` or the cohort whose age is within the brooder window) and use `Math.ceil(cohortHead * brooder.mortalityRate)`. Add a test with a large flock and a small chick cohort.
- **Re-verified:** `src/farmbench/engine/livestock-husbandry.ts:467` (source-verified). The suggested helper exists locally at `:145-155` (`newbornHeadFor`, already used by creep at `:476` and cold-wet at `:585`), so the fix is implementable as written. See NEW-01 for a second defect on the same lines.

---

## Medium

### M1. Bedding freshness uses contradictory windows and ignores the year index

- **Where:** `src/farmbench/engine/observe-alerts.ts:1639-1641` (2-day window, `clock.day - beddingDay`), `src/farmbench/engine/observe-views.ts:2600-2606` (day-only arithmetic, 7-day window), versus `src/farmbench/engine/livestock-husbandry.ts:704`, `:786-804` (`BEDDING_DRY_DAYS = 7`, year-aware `clockOrdinal`).
- **What happens:** Alert and settlement disagree on whether bedding is dry, and bedding refreshed in December is mis-aged in January.
- **Fix:** Use the single `beddingAgeDays(herd, clockOrdinal)` helper in all observation/alert paths; delete the 2-day literal. Add a year-boundary test.
- **Re-verified:** `observe-alerts.ts:1639-1641` (2-day, day-only), `observe-views.ts:2600-2606` (7-day, day-only) and `livestock-husbandry.ts:704,786-804` (`BEDDING_DRY_DAYS = 7`, year-aware ordinal) all confirmed as cited (source-verified). The design docs name 7 days as the authority (`lat.md/livestock-systems.md` bedding-age paragraph), so the alert's 2-day window is the outlier.

### M2. Creep-zone warmth is herd-level only

- **Where:** `src/farmbench/engine/livestock-husbandry.ts:477` reads `herd.creepZoneWarmed`; cohort state exists at `src/farmbench/engine/state/realism-contracts.ts:97-101` and `state/herd-state.ts:314-315`.
- **What happens:** Tracked cohorts cannot carry their own creep protection; one boolean is applied to every piglet cohort in the herd.
- **Fix:** When cohort detail is active, assess creep per cohort (cohort head, cohort warmth/age) and roll the losses back to the herd. Keep the herd-level boolean as a fallback.
- **Correction:** the claim is confirmed but two citations are wrong. `CohortState` is `state/realism-contracts.ts:84-95` (line 97 starts `AnimalState`), and cohorts live on the herd at `state/herd-state.ts:322` (`readonly cohorts?: readonly CohortState[]`); `:314-315` are the herd-level `brooderTempC`/`creepZoneWarmed` booleans the finding criticises. `CohortState` carries no warmth field, which is the actual gap (source-verified).

### M3. Fabricated brooder temperature from ambient tMax

- **Where:** `src/farmbench/engine/livestock-husbandry.ts:458-463`.
- **What happens:** With no recorded `brooderTempC`, the code uses `tMaxC - 3*min(4, age)` as the brooder reading. A cold day can trigger a cold-brooder penalty with no brooder, and a hot day can mask an overheated one.
- **Fix:** If `brooderTempC` is unset, report "no brooder recorded" and apply only the documented unmanaged-newborn cold-wet path, or derive a physical brooder temperature from a persisted brooder asset. Do not equate ambient air with a brooder.
- **Re-verified:** `src/farmbench/engine/livestock-husbandry.ts:458-463`; `BROODER_AMBIENT_DRIFT_C_PER_TICK = 0.5` at `:706` (source-verified). The gate at `:453-456` also means an adult flock with a leftover `brooderTempC` is assessed at age 0 (target 33 C) forever, so a "cold brooder" can kill adults even when the flock has no chicks - a scope detail worth covering in the fix.

---

## Low

### L1. Newborn age windows differ across protections

- **Where:** `newborn` is `daysSinceBirth <= 7` for cold-wet (`livestock-husbandry.ts:197-199`), but brooder/creep use `<= 21` (`:454-474`).
- **What happens:** Between day 8 and 21 a calf/chick is still a brooder/creep concern but no longer counts as newborn for cold-wet loss share.
- **Fix:** Define one young-stock age policy per species and reuse it, or document why the windows differ.
- **Re-verified:** newborn window `<= 7` at `livestock-husbandry.ts:197-199`; brooder/creep window `<= 21` at `:454-474` (source-verified).

### L2. Cold-wet rain factor floors at 0.3 on dry days

- **Where:** `src/farmbench/engine/livestock-ration.ts:1304` (`rainFactor = precip <= 0 ? 0.3 : …`).
- **What happens:** A dry cold open field still carries a third of the rain exposure; the legs multiply without normalisation, so "dry" is never fully dry.
- **Fix:** Return 0 (or a documented minimum only when humidity is high) for `precip <= 0`, and add a test that dry open cold beats wet open cold.
- **Re-verified:** `src/farmbench/engine/livestock-ration.ts:1304` (`rainFactor = precip <= 0 ? 0.3 : …`) (source-verified). The legs multiply at `:1305-1307` with no normalisation.

## New findings (enhancement pass)

### NEW-01. Brooder mortality is charged twice: explicit head loss and herd mortality rate

- **Severity:** Medium
- **Evidence class:** source-verified
- **Where:** `src/farmbench/engine/livestock-husbandry.ts:466-467` (both `mortalityRate += brooder.mortalityRate` and `headLost += Math.ceil(herd.head * brooder.mortalityRate)`), settled again at `src/farmbench/engine/livestock-tick.ts:903-905,943-944` into `settleMortality` (`src/farmbench/engine/livestock-tick-helpers.ts:440-461`).
- **What happens:** the brooder assessment's rate kills head directly and is also folded into the quarter-day mortality rate applied to the herd, so the same fault is charged roughly twice (and the second charge is always whole-herd, independent of H1's cohort fix).
- **Why it matters:** H1's cohort-scaling fix alone would still leave a herd-wide mortality charge; the protection investment remains mispriced.
- **Fix:** keep one settlement channel. For a brooder fault, post only the cohort-scaled `headLost`, or only a cohort-scaled mortality rate - not both. Add a test that a 1,000-head flock with a 50-chick cohort loses at most the cohort-scaled amount.
- **Positive regression:** with a cold brooder the flock loses the cohort share once, not twice.
- **Negative regression:** a warm brooder (`BROODER_OK`) changes neither head nor mortality rate.

### NEW-02. A never-bedded herd skips the winter bedding shortfall

- **Severity:** Low
- **Evidence class:** source-verified
- **Where:** `src/farmbench/engine/livestock-husbandry.ts:816-823` (`beddingAgeDays === null` returns inactive) and `:595-605` (caller).
- **What happens:** stale bedding (age > 7) in freezing weather costs health and output, but a herd with no bedding record at all - the worst case - pays nothing. Stage 3 already lists this; it was not carried into findings.
- **Why it matters:** an agent that never beds is rewarded relative to one that beds late, and the cold-wet penalty only runs when a shelter is set or the herd is newborn.
- **Fix:** treat `null` as stale for bedding-sensitive species when `tMinC < 0`, or require a bedding record before the winter shortfall can be considered satisfied. Add a test that never-bedded costs at least as much as 8-day-old bedding.
- **Positive regression:** never-bedded ruminant in freezing weather incurs the shortfall debit.
- **Negative regression:** bedding refreshed today incurs none.

## Enhancement pass summary

| Finding | Disposition | Note |
|---|---|---|
| H1 | Confirmed | `livestock-husbandry.ts:467`; `newbornHeadFor` exists at `:145`. |
| M1 | Confirmed | 2-day alert vs 7-day view/settlement; year-blind arithmetic. |
| M2 | Corrected | Claim holds; cohort citations fixed to `realism-contracts.ts:84-95` and `herd-state.ts:322`. |
| M3 | Confirmed | Ambient fallback at `:458-463`; adult-flock gate detail added. |
| L1 | Confirmed | 7-day vs 21-day windows. |
| L2 | Confirmed | `rainFactor` floor 0.3 at `livestock-ration.ts:1304`. |
| NEW-01 | New (Medium) | Brooder loss double-charged via headLost and mortalityRate. |
| NEW-02 | New (Low) | Never-bedded herd skips winter shortfall. |

Fix assessments: H1 valid (`newbornHeadFor` exists at `livestock-husbandry.ts:145`). M1 valid. M2 valid but
depends on cohort state carrying warmth, which `CohortState` does not yet have. M3 valid. L1 valid. L2 valid.
NEW-01 valid but must be coordinated with H1 so the cohort scaling is applied once. NEW-02 valid.

Collisions: H1 and NEW-01 edit the same lines (`livestock-husbandry.ts:466-467`) - apply together, not as
independent patches. M1's fix should reuse `beddingAgeDays` rather than introduce a second helper.

<!-- closure-pass:start -->
## Closure pass

| Finding | Severity | Disposition | Evidence / canonical |
| --- | --- | --- | --- |
| H1 | High | OPEN | `headLost += Math.ceil(herd.head * brooder.mortalityRate)` still scales by total herd head (`livestock-husbandry.ts:467`); `newbornHeadFor` exists at `:145-155` and the creep path uses `pigletHead` (`:476-479`). No register fix. |
| M1 | Medium | DUPLICATE | `prompt_results/agent-environmental-readiness-v2/livestock-cold-winter-ration-farmer/findings-and-fixes.md#M3` - 2-day day-only alert (`observe-alerts.ts:1639-1641`) vs 7-day day-only view (`observe-views.ts:2600-2606`) vs year-aware `beddingAgeDays` (`livestock-husbandry.ts:795-804`). |
| M2 | Medium | DEFERRED | `herdDiscipline` reads herd-level `creepZoneWarmed` (`livestock-husbandry.ts:477`); `CohortState` (`state/realism-contracts.ts:84-95`) carries no warmth field, so per-cohort protection needs new cohort state first. |
| M3 | Medium | OPEN | Brooder temperature is fabricated as `tMaxC - 0.5*min(4, age)` when unset (`livestock-husbandry.ts:458-463`), and the `:453-456` gate assesses an adult flock with a leftover `brooderTempC` at age 0. No register fix. |
| L1 | Low | OPEN | Newborn window is `<= 7` (`livestock-husbandry.ts:197-199`) while brooder/creep use `<= 21` (`:454-474`); no documented policy says why the windows differ. |
| L2 | Low | OPEN | `rainFactor = precip <= 0 ? 0.3 : ...` (`livestock-ration.ts:1304`), and the legs multiply unnormalised at `:1305-1307`, so a dry cold field still carries a third of rain exposure. |
| NEW-01 | Medium | OPEN | Same lines as H1: `mortalityRate += brooder.mortalityRate` and `headLost += ...` (`livestock-husbandry.ts:466-467`) are both settled (`livestock-tick.ts:903-905,943-947` into `livestock-tick-helpers.ts:445-461`). No register fix. |
| NEW-02 | Low | DUPLICATE | `prompt_results/agent-environmental-readiness-v2/livestock-cold-winter-ration-farmer/findings-and-fixes.md#M2` - `winterBeddingShortfall` still returns inactive for `beddingAgeDays === null` (`livestock-husbandry.ts:816-823`). |
<!-- closure-pass:end -->
