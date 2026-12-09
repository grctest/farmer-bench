# Findings and fixes - warm-winter vernalization

Ranked. Source-verified unless labelled otherwise. Nothing reproduced at runtime.
Enhanced in place: original IDs and text kept; corrections annotated.

## F-60-01 - Warm hours earn 15% chill credit, so a warm winter still satisfies the requirement

- **Severity:** High
- **Evidence class:** source-verified
- **File / symbol:** `src/farmbench/engine/agronomy.ts:1115` (`chillingHoursSincePlanting`), `:1999-2001` (Night delta).
- **Why:** the rate is 1 when soil < 7 C else 0.15, applied for every hour. A fully warm winter accrues 3.6 h/night and crosses the 600 h requirement in ~167 nights, which a normal winter-crop season exceeds. The defining failure of this lens is therefore almost unreachable.
- **Exact fix:** use a cold-band response that returns 0 (or a much smaller, published partial band) above a ceiling temperature, and apply it per night from that night's soil temperature. Keep the requirement if it is recalibrated against real chilling-unit data.
- **Positive regression:** a season with no soil below the ceiling stays unsatisfied at flowering GDD and the agent sees a shortfall; a cold winter satisfies it.
- **Negative regression:** a normal cold winter still satisfies at the same or earlier date.
- Re-verified: `agronomy.ts:1115` is still `soilTempC < CHILLING_SOIL_TEMP_C ? 1 : 0.15` and the Night delta at `:1999-2001` is `24 * (updated.soil.temperatureC < 7 ? 1 : 0.15)` (source-verified).

## F-60-02 (Medium -> Low) - The fallback chilling formula is not an accumulation

- **Severity:** Low (was Medium)
- **Evidence class:** source-verified
- **File / symbol:** `src/farmbench/engine/agronomy.ts:1114-1116`.
- **Why:** it multiplies elapsed days by the rate for the *current* soil temperature, retroactively crediting or removing past days; it also uses modulo-365 days and cannot represent a multi-year stand.
- **Exact fix:** derive the fallback from the persisted counter (or a planting stamp plus year index), never from an instantaneous temperature times elapsed days.
- **Positive regression:** a cold snap followed by warmth does not erase the cold credit.
- **Negative regression:** the persisted-counter path is unchanged.
- Re-verified: `agronomy.ts:1114-1116` (source-verified). Re-graded Medium -> Low: the fallback is only reached when `stand.vernalizationHours` is undefined (`agronomy.ts:1164-1166`), and every stand created by current planting paths initializes the counter (`phenology.ts:404-406`), so only legacy stands hit it. The multi-year claim is also weak for an annual winter crop - modulo-365 elapsed days is correct within a year; the real defect is the retroactive use of one instantaneous temperature.

## F-60-03 (Medium -> Low) - The chilling requirement is hardcoded to winter wheat's 600 hours

- **Severity:** Low (was Medium)
- **Evidence class:** source-verified
- **File / symbol:** `src/farmbench/engine/phenology.ts:595,134`; `src/farmbench/engine/agronomy.ts:256,1167`.
- **Why:** every vernalizing crop is gated and displayed against 600 h regardless of its catalog definition, and two duplicate constants can drift.
- **Exact fix:** resolve the requirement from the catalog crop (`vernalization` fields) with 600 only as the winter-wheat fallback; keep one exported constant.
- **Positive regression:** a crop with a 300 h catalog requirement satisfies at 300 h in the gate and the readout.
- **Negative regression:** winter wheat behaves identically.
- Re-verified: `phenology.ts:134,595`; `agronomy.ts:256,1167`; `observe-views.ts:543,1961` all still pass or default 600 (source-verified). Re-graded Medium -> Low: `winter_wheat` is the only catalog crop with `vernalization_included: true` (`catalog/data/crops/winter_wheat.json:9`; every other crop JSON declares false), so the hardcoded number is not wrong for any crop today. It remains a latent single-authority defect with a duplicated constant.

## F-60-04 - An unsatisfied winter never marks the stand failed or raises an actionable alert

- **Severity:** Medium
- **Evidence class:** source-verified
- **File / symbol:** `src/farmbench/engine/agronomy.ts:1895-1929`; `src/farmbench/engine/phenology.ts:603-611`; `src/farmbench/tools/registry/observability.ts:1112-1116`.
- **Why:** the stage is clamped to `vegetative`, GDD keeps accruing, book value stays non-zero, and only drought or a heat dome set `stage: 'failed'`. Harvest requires `mature`, so the agent must notice the stall and terminate manually.
- **Exact fix:** when a vernalizing stand reaches the flowering GDD fraction with unsatisfied chilling at the end of the winter window, mark it `failed` with `deathCause: 'vernalization'` (or raise a high-severity alert with a deadline and replant guidance).
- **Positive regression:** a warm winter produces a failed stand and a terminate/replant prompt before the field is stranded.
- **Negative regression:** a satisfied stand advances normally.
- Re-verified: `agronomy.ts:1915-1928` marks `failed` only for frost/drown/hail/drought/heat (`:1855,1864,1873,1900,1911`), and `phenology.ts:603-611` clamps the stage (source-verified). **Citation correction:** `observability.ts:1112-1116` is the cover-mix termination readout, not the stalled-stand path; the vernalizing-stand diagnosis is `observability.ts:1028-1034` and points to `get_field_status`, not to terminate/replant.
- **Improved fix:** extend the `deathCause` union at `phenology.ts:163` with `'vernalization'` and audit its consumers before writing it (`observe-views.ts:2465`, `crop-zones.ts:1615`, `lender.ts:266`); alternatively raise an alert only and leave the stand stage alone. Do not reuse `'frost'`. Regression: a satisfied stand and a drought-killed stand keep their current cause and valuation.

## F-60-05 - The gate trusts the stand flag rather than the catalog

- **Severity:** Low
- **Evidence class:** source-verified
- **File / symbol:** `src/farmbench/engine/phenology.ts:604`.
- **Why:** `stageForStandGdd` only clamps when `stand.vernalizationIncluded === true`; a stand created without that flag (zoned or legacy path) bypasses vernalization entirely.
- **Exact fix:** resolve the flag from the catalog crop at the gate (or assert the stand flag matches the catalog at creation).
- **Positive regression:** a vernalizing crop planted through any path is gated.
- **Negative regression:** day-neutral crops are unaffected.
- Re-verified: `phenology.ts:604` (source-verified). **Scope correction:** the zoned path does set the flag for winter wheat (`crop-zones.ts:528`), so the "zoned bypass" is not true for winter wheat; it is true for any other vernalizing crop planted into zones and for legacy winter-wheat stands without the flag (the GDD gate at `agronomy.ts:1143-1168` still treats `cropId === 'winter_wheat'` as long-day). See NEW-01 for the actual zoned bypass.

## F-60-06 - The "winter-survival/vernalization haircut" is calendar-only and never consults chilling

- **Severity:** Low
- **Evidence class:** source-verified
- **File / symbol:** `src/farmbench/engine/timing-curves.ts:326-328,381-389`.
- **Why:** the late-planting tiers are applied, but the comment claims a vernalization/winter-survival basis the code does not implement; a warm winter receives no yield haircut, only a stage stall.
- **Exact fix:** add a `vernalizationProgress`-driven stand-survival factor into the planting-fitness product, or correct the comment and docs to say late-planting only.
- **Positive regression:** a documented warm-winter haircut appears in the planting response.
- **Negative regression:** the late-planting tiers are unchanged.
- Re-verified: `timing-curves.ts:326-328,381-389`; `calibratedPlantingYieldFactor` is consumed at `crop-completion.ts:828` (source-verified).

## F-60-07 - Chilling ignores per-cell temperature in spatial mode

- **Severity:** Low
- **Evidence class:** source-verified
- **File / symbol:** `src/farmbench/engine/agronomy.ts:1329`.
- **Why:** `quarterlyCropGdd` receives the field-average soil temperature, so with spatial realism enabled a cold pocket and a warm ridge cell accrue identical chill.
- **Exact fix:** pass the zone/cell soil temperature when the stand is zoned.
- **Positive regression:** cell chill differs across a field with a real temperature gradient.
- **Negative regression:** unzoned fields are unchanged.
- Re-verified: `agronomy.ts:1329` passes `field.soil.temperatureC` (source-verified). Note: zoned stands do not call `quarterlyCropGdd` at all (NEW-01), so this applies to the field-level stand.

## New findings (enhancement pass)

## NEW-01 - [High] Zoned stands never accrue chilling and bypass the vernalization GDD gate

- **Severity:** High
- **Evidence class:** source-verified
- **File / symbol:** `src/farmbench/engine/crop-zones.ts:528` (zone stand flagged vernalizing for winter wheat), `:668-670` (plain `gddForDay`), `:685-691` (`advanceCropStandTick` without `vernalizationHoursDelta`), `src/farmbench/engine/agronomy.ts:2102-2112` (Night zone advance), `src/farmbench/engine/phenology.ts:404-406` (counter initialized to 0), `:604-610` (stage clamp), `src/farmbench/engine/crop-zones.ts:704-708,717-727` (harvest falls back to GDD).
- **Why:** a zoned winter-wheat stand is created with `vernalizationIncluded: true` and `vernalizationHours: 0`, but the zone tick never credits chill and never applies `effectiveGddForDay`, so the stand is clamped to `vegetative` all season while its GDD advances at full rate; `isZoneMature` accepts `gddAccrued >= 0.95 * gddTarget`, so a warm winter still harvests a full zone crop. The gate is cosmetic in the zoned path and the chilling observability is permanently 0/600.
- **Exact fix:** pass a per-zone Night chill delta into `advanceZoneTick` from the zone/cell soil temperature, scale zone GDD through `effectiveGddForDay` with the same vernalization input as `quarterlyCropGdd`, and require `stage === 'mature'` for non-flower zones in `isZoneMature` (or explicitly document the GDD escape hatch).
- **Positive regression:** a zoned warm-winter stand cannot reach a harvestable state; a cold winter reaches `mature` and harvests.
- **Negative regression:** zone GDD for non-vernalizing crops is unchanged (no vernalization input) and whole-field behaviour is unchanged.

## NEW-02 - [Low] Vernalization readout is published for every stand against the winter-wheat requirement

- **Severity:** Low
- **Evidence class:** source-verified
- **File / symbol:** `src/farmbench/engine/observe-views.ts:538-554`, `:721-724`, `:2487-2490`.
- **Why:** `vernalizationReadout` has no crop or flag check, so a corn or soybean stand reports `hours: 0`, `requiredHours: 600` and the basis "short of the winter-wheat requirement". The observability projection correctly conditions on the catalog flag (`tools/registry/observability.ts:998-1036`), but the field-status readout does not, so the agent sees a spurious winter-wheat diagnosis on day-neutral crops.
- **Exact fix:** return `undefined` unless the catalog crop or stand declares vernalization, and thread the catalog requirement (F-60-03) into the readout.
- **Positive regression:** a corn field status has no `vernalization` block; winter wheat still shows hours and shortfall.
- **Negative regression:** the observability projection's `vernalizationProgress`/`vernalizationSatisfied` fields are unchanged.

## Enhancement pass summary

| ID | Disposition |
| --- | --- |
| F-60-01 | Confirmed |
| F-60-02 | Corrected (Medium -> Low) |
| F-60-03 | Corrected (Medium -> Low) |
| F-60-04 | Confirmed (observability citation corrected; improved fix) |
| F-60-05 | Confirmed (scope corrected) |
| F-60-06 | Confirmed |
| F-60-07 | Confirmed |
| NEW-01 | New (High) |
| NEW-02 | New (Low) |

Totals: confirmed 5, corrected 2, invalidated 0, new 2.

<!-- closure-pass:start -->
## Closure pass

| Finding | Severity | Disposition | Evidence / canonical |
| --- | --- | --- | --- |
| F-60-01 | High | OPEN | `agronomy.ts:1130` still credits 0.15/h above 7 C and `:2019` adds the same at Night; 600/(24x0.15) = 166.7 nights, so the warm-winter failure case is nearly unreachable. No register fix. |
| F-60-02 | Low | DEFERRED legacy stands without persisted `vernalizationHours` | The `chillingHoursSincePlanting` fallback (`agronomy.ts:1111,1180`) is now reached only by legacy stands; current planting seeds the counter (`phenology.ts:404-406`). Needs a save migration before removal. |
| F-60-03 | Low | DUPLICATE prompt_results/agent-environmental-readiness-v2/sunlight-day-length-farmer#S-04 | Same duplicate 600-h authority (`agronomy.ts:271`, `phenology.ts:134`, `observe-views.ts:543`); the catalog carries no per-crop requirement field. |
| F-60-04 | Medium | OPEN | `agronomy.ts:1938-1940` marks `failed` only on frost/drown/hail/drought/heat and `phenology.ts:163` has no `vernalization` death cause; the stand stalls with value and no deadline alert. |
| F-60-05 | Low | DEFERRED catalog-driven vernalization flag at `phenology.ts:604` | Both current planting paths set the stand flag for winter wheat (`crop-completion.ts:1115-1117`, `crop-zones.ts:531`); legacy stands and any future vernalizing crop can still bypass it. |
| F-60-06 | Low | BY-DESIGN timing-curves.ts:326-328,381-389 | The comment itself labels the calendar tiers a "provisional late vernalization/winter-survival haircut"; `calibratedPlantingYieldFactor` (`:433-450`) takes only crop and day. |
| F-60-07 | Low | DEFERRED per-cell soil temperature input | `quarterlyCropGdd` receives the field-average soil temperature (`agronomy.ts:1181`); zoned stands bypass it entirely (NEW-01), so per-cell chill needs the zone path first. |
| NEW-01 | High | OPEN | `crop-zones.ts:531` flags a zoned winter-wheat stand, but `advanceZoneTick` (`:671-694`) uses plain `gddForDay` and passes no `vernalizationHoursDelta`; `isZoneMature` (`:707-711`) still accepts 0.95 GDD. |
| NEW-02 | Low | OPEN | `vernalizationReadout` (`observe-views.ts:538-554`) publishes hours and the 600-h requirement for every stand with no crop or vernalization check. |
<!-- closure-pass:end -->
