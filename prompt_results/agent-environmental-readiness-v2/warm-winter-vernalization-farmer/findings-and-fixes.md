# Findings and fixes - warm-winter vernalization

Ranked. Source-verified unless labelled otherwise. Nothing reproduced at runtime.

## F-60-01 - Warm hours earn 15% chill credit, so a warm winter still satisfies the requirement

- **Severity:** High
- **Evidence class:** source-verified
- **File / symbol:** `src/farmbench/engine/agronomy.ts:1115` (`chillingHoursSincePlanting`), `:1999-2001` (Night delta).
- **Why:** the rate is 1 when soil < 7 C else 0.15, applied for every hour. A fully warm winter accrues 3.6 h/night and crosses the 600 h requirement in ~167 nights, which a normal winter-crop season exceeds. The defining failure of this lens is therefore almost unreachable.
- **Exact fix:** use a cold-band response that returns 0 (or a much smaller, published partial band) above a ceiling temperature, and apply it per night from that night's soil temperature. Keep the requirement if it is recalibrated against real chilling-unit data.
- **Positive regression:** a season with no soil below the ceiling stays unsatisfied at flowering GDD and the agent sees a shortfall; a cold winter satisfies it.
- **Negative regression:** a normal cold winter still satisfies at the same or earlier date.

## F-60-02 - The fallback chilling formula is not an accumulation

- **Severity:** Medium
- **Evidence class:** source-verified
- **File / symbol:** `src/farmbench/engine/agronomy.ts:1114-1116`.
- **Why:** it multiplies elapsed days by the rate for the *current* soil temperature, retroactively crediting or removing past days; it also uses modulo-365 days and cannot represent a multi-year stand.
- **Exact fix:** derive the fallback from the persisted counter (or a planting stamp plus year index), never from an instantaneous temperature times elapsed days.
- **Positive regression:** a cold snap followed by warmth does not erase the cold credit.
- **Negative regression:** the persisted-counter path is unchanged.

## F-60-03 - The chilling requirement is hardcoded to winter wheat's 600 hours

- **Severity:** Medium
- **Evidence class:** source-verified
- **File / symbol:** `src/farmbench/engine/phenology.ts:595,134`; `src/farmbench/engine/agronomy.ts:256,1167`.
- **Why:** every vernalizing crop is gated and displayed against 600 h regardless of its catalog definition, and two duplicate constants can drift.
- **Exact fix:** resolve the requirement from the catalog crop (`vernalization` fields) with 600 only as the winter-wheat fallback; keep one exported constant.
- **Positive regression:** a crop with a 300 h catalog requirement satisfies at 300 h in the gate and the readout.
- **Negative regression:** winter wheat behaves identically.

## F-60-04 - An unsatisfied winter never marks the stand failed or raises an actionable alert

- **Severity:** Medium
- **Evidence class:** source-verified
- **File / symbol:** `src/farmbench/engine/agronomy.ts:1895-1929`; `src/farmbench/engine/phenology.ts:603-611`; `src/farmbench/tools/registry/observability.ts:1112-1116`.
- **Why:** the stage is clamped to `vegetative`, GDD keeps accruing, book value stays non-zero, and only drought or a heat dome set `stage: 'failed'`. Harvest requires `mature`, so the agent must notice the stall and terminate manually.
- **Exact fix:** when a vernalizing stand reaches the flowering GDD fraction with unsatisfied chilling at the end of the winter window, mark it `failed` with `deathCause: 'vernalization'` (or raise a high-severity alert with a deadline and replant guidance).
- **Positive regression:** a warm winter produces a failed stand and a terminate/replant prompt before the field is stranded.
- **Negative regression:** a satisfied stand advances normally.

## F-60-05 - The gate trusts the stand flag rather than the catalog

- **Severity:** Low
- **Evidence class:** source-verified
- **File / symbol:** `src/farmbench/engine/phenology.ts:604`.
- **Why:** `stageForStandGdd` only clamps when `stand.vernalizationIncluded === true`; a stand created without that flag (zoned or legacy path) bypasses vernalization entirely.
- **Exact fix:** resolve the flag from the catalog crop at the gate (or assert the stand flag matches the catalog at creation).
- **Positive regression:** a vernalizing crop planted through any path is gated.
- **Negative regression:** day-neutral crops are unaffected.

## F-60-06 - The "winter-survival/vernalization haircut" is calendar-only and never consults chilling

- **Severity:** Low
- **Evidence class:** source-verified
- **File / symbol:** `src/farmbench/engine/timing-curves.ts:326-328,381-389`.
- **Why:** the late-planting tiers are applied, but the comment claims a vernalization/winter-survival basis the code does not implement; a warm winter receives no yield haircut, only a stage stall.
- **Exact fix:** add a `vernalizationProgress`-driven stand-survival factor into the planting-fitness product, or correct the comment and docs to say late-planting only.
- **Positive regression:** a documented warm-winter haircut appears in the planting response.
- **Negative regression:** the late-planting tiers are unchanged.

## F-60-07 - Chilling ignores per-cell temperature in spatial mode

- **Severity:** Low
- **Evidence class:** source-verified
- **File / symbol:** `src/farmbench/engine/agronomy.ts:1329`.
- **Why:** `quarterlyCropGdd` receives the field-average soil temperature, so with spatial realism enabled a cold pocket and a warm ridge cell accrue identical chill.
- **Exact fix:** pass the zone/cell soil temperature when the stand is zoned.
- **Positive regression:** cell chill differs across a field with a real temperature gradient.
- **Negative regression:** unzoned fields are unchanged.
