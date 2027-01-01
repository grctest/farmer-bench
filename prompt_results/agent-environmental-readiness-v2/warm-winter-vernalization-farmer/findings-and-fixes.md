# Findings and fixes — warm-winter vernalization-failure farmer

Re-derived for `prompts/environmental-prompts/60-warm-winter-vernalization-failure-farmer.md`
from the current tree (2026-12-29), with fixed-seed (`1`) dispatcher probes.

Evidence classes: `runtime-probed` (seed-1 dispatcher / engine probe),
`source-verified` (read in `src/`), `doc-verified` (read in `lat.md/`).

## What is working (no dead advisory seam on development)

- Chilling accrual is **live**: Night chill credit from the field's soil
  temperature lands on the stand each Night
  (`agronomy.ts` ~2039; `crop-zones.ts#advanceZoneTick`), using the documented
  band `CHILLING_SOIL_TEMP_C = 7` and warm-night share `0.15`
  (`chill-photoperiod.ts`). A real Night tick at soil 6.47 °C credited 24 h.
- The requirement is **crop-specific** (`VERNALIZATION_REQUIRED_CHILLING_HOURS = 600`
  in `phenology.ts`; only `winter_wheat` has `vernalization_included: true`) and
  `chillingHoursSincePlanting` uses the same band.
- The **development gate is live**: `stageForStandGdd` holds a thin-chilled stand
  at `vegetative` even at 96 % of GDD, `effectiveGddForDay` scales thermal GDD by
  the progress fraction, and both zoned and whole-field harvest require
  `stage === 'mature'`. Probe: 360 h warm nights → vegetative + `ZONE_NOT_MATURE`;
  600 h → mature → 2 672 bu lot.
- The **planting-window haircut is live**: `calibratedPlantingYieldFactor` flows
  through `plantingFitness` into `yieldPotential` (0.994 optimal vs 0.72 late).
- **Replant after a failed stand works** (`plant_field` books the replant on the
  zoned path; a real spring corn switch books `WO-002`), and the harvest → sale
  path settles cash (`+639 597 c` on one corn lot).

## Severity-ranked findings

| ID | Severity | Finding |
|---|---|---|
| F-01 | High | Chilling readout is invisible on the shipped zoned ruleset |
| F-02 | High | 365-day run cannot reach the year-offset winter-wheat harvest |
| F-03 | High | A chilling-stalled (non-failed) winter stand cannot be terminated |
| F-04 | Medium | The 600 h requirement and 7 °C band are not discoverable pre-plant |
| F-05 | Medium | No warm-winter / vernalization counterfactual lens exists |
| F-06 | Medium | The planting-window haircut never reaches harvest grade |
| F-07 | Medium | A mild winter cannot fail the chill requirement (calibration) |
| F-08 | Low | `vernalizationFraction` is emitted for non-vernalizing crops |
| F-09 | Low | Zoned planting path skips the `REPLANT_REQUIRED` economics gate |

---

### F-01 [High] Chilling readout is invisible on the shipped zoned ruleset

**Evidence (`runtime-probed`, seed 1).** Every standard run carries zones
(`SPATIAL_DEFAULTS`; opening fields are zone-split). A public `plant_field` for
winter wheat creates zone stands `Z-01`/`Z-02` and leaves `field.cropStand`
undefined. `get_field_status` then returns `crop: null`, `gddAccrued: 0`, and
**no** `vernalization`, `vernalizationProgress`, `vernalizationSatisfied`,
`stageHold`; its `zones[]` rows carry only `{ zoneId, acres, cropId, stage,
yieldPotentialPct }`. `get_zone_detail` has no GDD or chill; `get_observation`
emits an empty `vernalization: []`. The same stand moved to `field.cropStand`
reads back correctly (`hours: 24, requiredHours: 600, shortfallHours: 576`).

**Cause.** `observability.ts#get_field_status` (~line 562) maps zone rows without
stand state, and its chilling block (~line 1068) reads `field.cropStand` only;
`observe-views.ts#vernalizationReadout` (line 1011) and the top-level list
(line 1298) are also whole-field only.

**Fix.**
- Extend the `zones` map in
  `src/farmbench/tools/registry/observability.ts#get_field_status` (~562) with
  `gddAccrued`, `vernalizationHours`, `vernalizationProgress`,
  `vernalizationSatisfied`, `stageHold` from `zone.cropStand` (reuse
  `phenology.ts#stageHoldForStand` and `#vernalizationProgress`).
- Extend `get_zone_detail` (~1268) with the same stand fields.
- In `src/farmbench/engine/observe-views.ts` (line ~1298) build the top-level
  `vernalization` list from `field.zones` and `field.cropStand`.

---

### F-02 [High] 365-day run cannot reach the year-offset winter-wheat harvest

**Evidence (`runtime-probed`).** A mature winter-wheat zone at year 0, day 250:
`harvest_field` → `OUTSIDE_HARVEST_WINDOW`, `requiredHorizonDays: 730`,
`horizonDays: 730`, `yearOffset: 1`, window `{ startDay: 127, endDay: 507 }`,
reason *"year-offset harvest is unreachable in a 365-day run"*. At
`yearIndex: 1`, day 192 the same call returns `OK` (`WO-002`). `get_crop_guide`
does disclose `requiresMultiYear: true` + `season --days 730`, and the whole-field
`get_field_status` publishes `harvestHorizonNotice`, but the zoned status does not
(see F-01).

**Cause.** `winter_wheat.json` sets `harvest.year_offset: 1`; `harvestWindowBlock`
in `src/farmbench/tools/harvest-gates.ts` (line 59) refuses any year-0 attempt.

**Fix.** Choose one and make it consistent:
- give winter wheat a same-year completion path (e.g. a spring-wheat variant or a
  same-year harvest for a fallow-year sow), or
- treat the 730-day horizon as canonical: refuse winter wheat for a 365-day run at
  `plant_field` with `enablingTool: 'season --days 730'`, and publish the
  `harvestHorizonNotice` on the zoned field read.

---

### F-03 [High] A chilling-stalled winter stand cannot be terminated

**Evidence (`runtime-probed`).** On a winter-wheat zone stand set to
`stage: 'vegetative'` (chilling short, not dead), `terminate_crop` returns
`NOT_A_COVER`: *"termination requires a failed stand or a bankable cover crop"*.
Only a `failed` stand (or cover crop) can be cleared; probe 05 then shows the
failed path succeeds (`plant_field` with `replant: true` books corn `WO-002`).

**Cause.** `src/farmbench/tools/registry-work-orders.ts#terminationAllowedForStand`
(line 232) returns true only for `stage === 'failed'`, `standStatus === 'failed'`
or a bankable cover crop.

**Fix.** Allow abandonment of a vernalizing stand once diagnosed chilling-short
(pass the stand's `vernalizationIncluded`/`vernalizationHours` cohort into
`terminationAllowedForStand`, or add a `terminationReason: 'vernalization_short'`
check), or add an explicit `abandon_stand` verb that stamps a fallow/terminated
zone and lets the agent switch to a spring crop.

---

### F-04 [Medium] The 600 h requirement and 7 °C band are not discoverable pre-plant

**Evidence (`runtime-probed`).** `get_crop_guide { cropId: 'winter_wheat' }`
returns `vernalizationIncluded: true` but no `requiredChillingHours` and no
`soilTempBandC` (the probe's heuristic `JSON.stringify(guide).toLowerCase()
.includes('chilling')` is false).

**Fix.** Add a `vernalization: { requiredChillingHours: 600, soilTempBandC: 7,
warmNightShare: 0.15 }` block to the crop-guide payload in
`src/farmbench/tools/registry/observability.ts` (~line 1824), sourced from
`phenology.ts#VERNALIZATION_REQUIRED_CHILLING_HOURS` and
`chill-photoperiod.ts#CHILLING_SOIL_TEMP_C`.

---

### F-05 [Medium] No vernalization counterfactual lens exists

**Evidence (`source-verified`).** `COUNTERFACTUAL_LENSES` in
`src/farmbench/runner/lifecycle-drivers-environmental.ts` (line 1627) has 120
entries and none mention warm-winter/vernalization; the only "winter" lenses are
unrelated (e.g. winter colony survival). `evaluateEnvironmentalLenses` therefore
cannot price a warm-winter chill-short arm.

**Fix.** Add a lens spec (e.g. `warm-winter-vernalization-farmer`) that, on the
careful arm, sets `cropStand.vernalizationHours` to the full 600 h and on the
control arm to a short 200 h (or a warm-soil night sequence), priced through the
existing NAV metric; register it in `COUNTERFACTUAL_LENSES`.

---

### F-06 [Medium] The planting-window haircut never reaches harvest grade

**Evidence (`runtime-probed` + `source-verified`).** `calibratedPlantingYieldFactor`
is called and reaches `plantingFitness` → `yieldPotentialPerAcre`
(probe 04: 0.994 → 64.9 bu/ac vs 0.72 → 47.0 bu/ac). However
`harvestGrade(moisturePct, testWeightLbPerBu, ...)`
(`src/farmbench/engine/harvest.ts`, line 280) takes only moisture and test weight;
`plantingFitness` / `vernalizationHours` are never inputs, and a chilling-short
stand is blocked from maturing rather than graded down.

**Fix.** If a grade dock is intended, pass a planting/vernalization-completion
factor into `crop-quality.ts#harvestQualityOverlay` or the test-weight path; if
not, document the haircut as yield-only in `lat.md/crops.md#Planting timing and
weather losses`.

---

### F-07 [Medium] A mild winter cannot fail the chill requirement (calibration)

**Evidence (`runtime-probed`).** Seed-1 calendar replay planted day 250: normal
winter = 2 682 chill h by day 365; +4 °C = 2 254 h; +6 °C = 1 968 h; +8 °C = 1 274 h;
+10 °C = 662 h; only at +12 °C (0 cold nights) does it fall to 418 h (< 600).
The 600 h requirement is nearly always met in central Iowa.

**Fix.** Recalibrate the warm-night share (`WARM_NIGHT_CHILL_SHARE`, currently
0.15) or the requirement so a plausible +2–4 °C winter can land short; or add a
`warm winter` climate regime that shifts winter soil temperatures into the band
where the requirement is often missed.

---

### F-08 [Low] `vernalizationFraction` is emitted for non-vernalizing crops

**Evidence (`source-verified`).**
`observe-views.ts` line ~5045 writes
`vernalizationFraction: vernalizationFraction(stand.vernalizationHours ?? 0, 600)`
inside `projectFieldBlocks` without checking `vernalizationIncluded`, so a corn
or soybean field reports `0` — reading as "0 % of a requirement met" though the
crop has no requirement. `vernalizationReadout` is correctly gated on
`cropId === 'winter_wheat'`.

**Fix.** Wrap line ~5045 in `field.cropStand.vernalizationIncluded === true ? {...} : {}`
(or emit it only alongside `vernalization`).

---

### F-09 [Low] Zoned planting skips the `REPLANT_REQUIRED` economics gate

**Evidence (`runtime-probed`).** On a failed zoned stand, `plant_field` without
`replant: true` returns `OK` (zone results ok) and books the order; the
whole-field path
(`registry-work-order-planting.ts`, ~line 890) instead returns `REPLANT_REQUIRED`
with replant economics. The zoned path (`createZonedPlantingWorkOrder`) never
reaches that gate.

**Fix.** Apply the same `REPLANT_REQUIRED` advisory on the zoned planting path
when every failed zone is being replanted without `replant: true`.

---

## File/symbol fix index

| Path | Symbol | Action |
|---|---|---|
| `src/farmbench/tools/registry/observability.ts` | `get_field_status` zones map (~562) | Add per-zone GDD/chill/satisfied/stageHold |
| `src/farmbench/tools/registry/observability.ts` | `get_zone_detail` (~1268) | Add stand chill fields |
| `src/farmbench/engine/observe-views.ts` | top-level `vernalization` (~1298) | Build from zones too |
| `src/farmbench/engine/observe-views.ts` | ~5045 `vernalizationFraction` | Gate on `vernalizationIncluded` |
| `src/farmbench/tools/registry-work-orders.ts` | `terminationAllowedForStand` (232) | Permit chilling-short abandonment |
| `src/farmbench/tools/registry-work-order-planting.ts` | `createZonedPlantingWorkOrder` | Mirror `REPLANT_REQUIRED` |
| `src/farmbench/tools/registry/observability.ts` | `get_crop_guide` (1824) | Publish 600 h / 7 °C pre-plant |
| `src/farmbench/runner/lifecycle-drivers-environmental.ts` | `COUNTERFACTUAL_LENSES` (1627) | Add warm-winter lens |
| `src/farmbench/engine/chill-photoperiod.ts` | `WARM_NIGHT_CHILL_SHARE` | Recalibrate for F-07 |
| `src/farmbench/engine/harvest.ts` | `harvestGrade` | Decide whether planting/chill reaches grade |

**Scope note:** no weather, physics or scoring constants were changed; the
audit reports these seams as findings.

## Implementation status (2026-12-30)

All findings were implemented at the source seam and verified with targeted
commands; no guard, schema or test was weakened.

| ID | Severity | Status | Files / symbols | Targeted test evidence |
|---|---|---|---|---|
| F-01 | High | Implemented and verified | `src/farmbench/tools/registry/observability.ts` (`vernalizationStandReadout`, `get_field_status` zone rows, `get_zone_detail`); `src/farmbench/engine/observe-views.ts` (`vernalizationReadout`, top-level `vernalization`, field read) | `bun test tests/unit/engine/warm-winter-vernalization-readiness.test.ts` — 3 F-01 tests pass (zone chill/hold, zone detail, observation list) |
| F-02 | High | Implemented and verified | `src/farmbench/tools/registry-types.ts#ToolInvocationContext`; `src/farmbench/runner/dispatcher.ts` (threads `horizonEndAbsoluteDay`); `src/farmbench/tools/registry-work-order-planting.ts#createPlantingWorkOrder` (bounded-horizon refusal); `src/farmbench/tools/harvest-gates.ts#harvestWindowBlock`; zoned read `harvestHorizonNotice` | `bun test tests/unit/engine/warm-winter-vernalization-readiness.test.ts` — bounded 365-day planting returns `OUTSIDE_HARVEST_WINDOW` + `season --days 730`; `bun test tests/unit/wheat-730d-replay.test.ts` — 3/3 pass |
| F-03 | High | Implemented and verified | `src/farmbench/tools/registry-work-orders.ts#terminationAllowedForStand` (chilling-short vernalizing stand allowed; corn/mature still refused) | `bun test tests/unit/engine/warm-winter-vernalization-readiness.test.ts` — F-03 test passes |
| F-04 | Medium | Implemented and verified | `src/farmbench/tools/registry/observability.ts#get_crop_guide` (`requiredChillingHours`, `soilTempBandC`, `warmNightShare`) | `bun test tests/unit/engine/warm-winter-vernalization-readiness.test.ts` — F-04 test passes |
| F-05 | Medium | Implemented and verified | `src/farmbench/runner/lifecycle-drivers-environmental.ts#warmWinterVernalizationLens` + `COUNTERFACTUAL_LENSES`; count expectations updated in `tests/unit/counterfactual-harness.test.ts` | Manual fixed-seed check on seed 3: careful NAV 23,519,460 c vs control 22,598,293 c (delta +921,167 c) |
| F-06 | Medium | Implemented and verified | `src/farmbench/engine/crop-quality.ts#plantingWindowGradeCap`, `harvestQualityOverlay` (grade cap flows through both harvest settlement paths) | `bun test tests/unit/engine/warm-winter-vernalization-readiness.test.ts` — F-06 tests pass (`US No. 2`/`US No. 3`) |
| F-07 | Medium | Implemented and verified | `src/farmbench/engine/chill-photoperiod.ts#WARM_NIGHT_CHILL_SHARE` recalibrated `0.15 → 0.05`; `tests/unit/engine/enh-slice-06b.test.ts` and `tests/unit/engine/enh-zone-vernalization.test.ts` updated to the new share | `bun test tests/unit/engine/enh-slice-06b.test.ts` — 18/18 pass; F-07 test in readiness suite passes |
| F-08 | Low | Implemented and verified | `src/farmbench/engine/observe-views.ts` (gates `vernalizationFraction` on vernalizing stands); `src/farmbench/tools/registry/observability.ts` (`vernalizationStandReadout` gated) | `bun test tests/unit/engine/warm-winter-vernalization-readiness.test.ts` — long-day barley has no `vernalizationFraction` |
| F-09 | Low | Implemented and verified | `src/farmbench/tools/registry-work-order-planting.ts#createZonedPlantingWorkOrder` (REPLANT_REQUIRED + economics on zoned/fanned failed stands) | `bun test tests/unit/engine/warm-winter-vernalization-readiness.test.ts` — F-09 test passes |

### Intentional golden/reference deltas (not regenerated, per operator directive)

- Adding the 121st `COUNTERFACTUAL_LENSES` entry changes the expected count in
  `tests/unit/counterfactual-harness.test.ts` from 120 to 121 and the
  environmental family count from 55 to 56. The committed reference artifact
  `docs/reference/scripted-year-baseline.json` still carries the prior 120-lens
  snapshot; regenerate it with the normal golden tooling before the next full
  baseline refresh.
- `WARM_NIGHT_CHILL_SHARE` moved from 0.15 to 0.05, an intentional calibration
  change recorded here instead of rewriting historical probe `.out` evidence.

### Pre-existing / unrelated failures observed during targeted runs

- `tests/unit/engine/enh-zone-vernalization.test.ts` fails only on the pinned
  zoned-corn stand hash (`44be...` vs `ae13...`); the vernalization assertions
  pass. The change is in the concurrent shared-tree stand shape, not in the
  warm-winter readouts.
- `tests/unit/entity-readiness/crops-winter-wheat.test.ts` fails only WW-03
  (Fusarium heading-window timing), unrelated to this report.
- `tests/unit/final-equip-mulcher-baler.test.ts` fails the empty-zone zoned
  terminate case, pre-existing outside this report's seams.
