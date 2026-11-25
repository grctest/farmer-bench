# Findings and fixes — bloom-calendar farmer

Severity order: Critical → High → Medium-High → Medium → Low. Re-derived from current source.

## F33-01 — High — No fixed-seed profitable bloom-aligned apiary season

**Evidence:** `docs/reference/scripted-year-baseline.json` seed 1 `profitCents: -470673`, `profitable:false`, one crop lot; `src/farmbench/runner/lifecycle-drivers-environmental.ts:11,66-80` only varies `honey_grade`.
**Why it blocks:** Prompt §3.7 (calendar profitable vs mow punished) has no published season-level evidence.
**Fix:** Add a bloom-alignment driver and paired mow-blackout counterfactual; regenerate `bun run reference:year`.

## F33-02 — Medium-High — Wildflower calendar ignores seam-less colonies

**Evidence:** `src/farmbench/engine/bees.ts:913-938` applies `apiaryBloomActive(day) ? 1 : WILDFLOWER_GAP_FACTOR` only inside `if (seam?.fieldId !== undefined)`; otherwise `bloomMultiplier=1, blooming=inNectarSeason`.
**Why it blocks:** A hive placed `near_bloom` without a field seam ignores `APIARY_BLOOM_CALENDAR`, so the calendar is not a universal honey driver.
**Fix:** Move the gap factor outside the seam branch; keep the field bonus as an additional multiplier.

## F33-03 — Medium — `get_field_status` enabling tool is not registered

**Evidence:** `src/farmbench/engine/observe-alerts.ts:856` and `src/farmbench/runner/lifecycle-drivers.ts:912` call `get_field_status`; the registered read is `get_fields` (`tools/registry/observe.ts:287`).
**Why it blocks:** Agents following the flowering/heat alert hint hit an unknown tool; bloom stage discovery is harder than intended.
**Fix:** Register an alias or correct the strings; add a `get_bloom_calendar` tool exposing the calendar and nectar window.

## F33-04 — Medium — Mow blackout tied only to forage-cut stamp

**Evidence:** `tools/registry/field-work.ts:1102-1103`, `engine/forage.ts:247-248` write the stamp; `bees.ts:925-937` is the only consumer. Other stand-terminating operations do not stamp it.
**Why it blocks:** Mowing a blooming crop through a different operation does not blackout nectar, weakening the prompt's core mechanic.
**Fix:** Stamp `lastForageCutDay` centrally in work-order completion for any cut/termination on a flowering field.

## F33-05 — Low — `grain_fill` treated as blooming

**Evidence:** `src/farmbench/engine/apiary-quality.ts:726-728` accepts `flowering` or `grain_fill` as a 1.25 nectar bonus state.
**Why it blocks:** The bonus persists past anthesis, blurring the calendar window.
**Fix:** Restrict to `flowering` unless the design explicitly intends grain_fill nectar.

## Resolved since the prior audit

- Calibrated bloom calendar now loaded and live: `calibrated-livestock.ts#APIARY_BLOOM_CALENDAR` consumed by `bees.ts#apiaryBloomActive:466-475` and tick `bees.ts:936,1131`.
- `bloomBonusForField` and `BLOOM_CROPS` reach daily honey: `bees.ts:915-937`; `apiary-quality.ts:674-744`.
- Mow blackout wired through cut stamp: `field-work.ts:1102-1103`; `bees.ts:925-937`.
- Nectar season fields live: `catalog/data/apiary/apiary.json:14-16`; `bees.ts:712-716,735-737,956`.
- Observation of bloom state: `observe-views.ts:1463`; `observe.ts:904-942`.

## Recommended fix order

1. F33-01 (published profitable counterfactual).
2. F33-02 (universal calendar factor) and F33-04 (central cut stamp).
3. F33-03 (tool alias + calendar read tool).
4. F33-05 (stage restriction).
