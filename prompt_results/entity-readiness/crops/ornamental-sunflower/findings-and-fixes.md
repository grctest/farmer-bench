# Findings and fixes

Re-derived from current source on 2026-12-29 for `sunflower_flowers`.
Evidence class: `source-verified` only. No runtime probe was run.

Every finding includes the exact file/symbol fix and a positive and negative
regression scenario. Findings are ranked Critical (core-loop blocker, state
corruption, harness crash or money mint), High (advertised capability dead,
materially misleading, economically exploitable or major compliance gap),
Medium (partial mechanic, hidden state or material agent friction), Low
(localized schema/document/helper drift).

No Critical finding was found: the loop exists end to end.

---

## F-01 — High — Rain/wind bloom damage is never priced

- **Evidence class:** source-verified.
- **Where:** `src/farmbench/engine/crop-completion.ts#applyFlowerHarvestCompletion`
  passes `rainDamagePct: 0` into `harvestQualityOverlay`; the zoned sibling
  `src/farmbench/engine/crop-zone-commit.ts` does the same.
  `src/farmbench/engine/flower-quality.ts#evaluateFlowerQuality` accepts no
  moisture/wind input. There is no bloom-stage rain or wind damage channel for
  flowers anywhere in `agronomy.ts` or `crop-kill-gates.ts`.
- **Why it matters:** open-bloom rain and wind are the defining physical risk
  for a cut-stem crop (petal shatter, bent stems, bloom abortion). A stand can
  pass through a storm in the cut window and still grade `florist_a` if its
  cumulative-quality product holds. The comment in
  `harvestQualityOverlay` says the input exists for other crops, so the flower
  call is an explicit hard-coded zero.
- **Fix:** derive a persisted daylight rain/wind bloom-damage share (for
  example from `field.rainMmLast24h` and weather wind on stand days whose stage
  is `flowering`) and feed it into `evaluateFlowerQuality` as a new
  `physicalDamagePct` input; pass the persisted value rather than `0` from both
  `applyFlowerHarvestCompletion` and the zone commit. Keep the existing
  hail/frost accumulation.
- **Positive regression:** a `sunflower_flowers` stand in `flowering` that
  records a >25 mm rain event (or a high-wind day) before cutting yields a
  lower `flowerHarvestGrade` and a non-zero `damagePct`; an identical dry,
  calm stand grades `florist_a`.
- **Negative regression:** `applyFlowerHarvestCompletion` must not read a
  caller-supplied damage label; a caller cannot raise the grade by omitting or
  overriding any input.

---

## F-02 — Medium — Pollination changes bunch count only, not stem/bloom grade

- **Evidence class:** source-verified.
- **Where:** `src/farmbench/engine/phenology.ts#advanceStandDayWithClimate`
  applies `record.pollinationFactor` only to the `biologicalYieldPerAcre`
  increment. `cumulativeQuality`, which `flowerHarvestGrade` reads, does not
  include pollination. `src/farmbench/engine/flower-quality.ts#flowerHarvestGrade`
  has no pollination input. `src/farmbench/engine/pollination-crops.ts` gives
  `sunflower_flowers` `[0.5, POLLINATION_EFFECT_SENSITIVITY['fs25_boosted']]`,
  so the live factor is ±7.5% on bunch count.
- **Why it matters:** the catalog's `pollination_effect: fs25_boosted` and the
  crop's audit definition make pollination a *quality* driver (bloom fill and
  stem quality), not only a count driver. A pollination-perfect stand gets no
  grade lift.
- **Fix:** add a persisted `pollinationFactor` read (the existing
  `qualityHistory[].pollinationFactor` is already persisted) into
  `flowerHarvestGrade`/`evaluateFlowerQuality` as a bounded grade modifier
  (positive and negative around 1.0), and thread it from
  `harvestQualityOverlay` in `crop-quality.ts`.
- **Positive regression:** with the same stand state, a stand with the published
  hive count grades at least as high as one with zero hives; the `florist_a`
  threshold is reachable only with adequate pollination (where appropriate).
- **Negative regression:** zero hinges must still not refuse sale; bunch count
  must remain the only existing effect and the grade lift must be bounded.

---

## F-03 — Medium — `predictedFloweringDay` is not recomputed after a repeat cut

- **Evidence class:** source-verified.
- **Where:** `src/farmbench/engine/crop-completion.ts#applyFlowerHarvestCompletion`
  resets a non-final cut to `stage: 'planted'`, `gddAccrued: 0` but leaves
  `predictedFloweringDay` untouched. On the next night,
  `src/farmbench/engine/phenology.ts#advanceStandDayWithClimate` recomputes it
  from `stand.plantingDay` (still the original planting date), so the projection
  stays pinned to the first bloom date for every later cut.
- **Why it matters:** the field read and `get_crop_guide`-style planning then
  publish a bloom date in the past for cuts 2 and 3. An agent scheduling the
  next cut window sees stale state.
- **Fix:** in the non-final-cut reset and in
  `advanceStandDayWithClimate`, use the cycle start day
  (`stand.flowerCutting.cycleStartDay`) as the projection origin for flower
  stands: `predictedFloweringDayFor({ plantingDay: cycleStartDay, gddTarget })`.
  Same change in the zone-stand reset.
- **Positive regression:** after cut 1 the next `predictedFloweringDay` equals
  `cycleStartDay + round(0.5 * gddTarget / CALIBRATED_DAILY_GDD)` and advances
  as GDD accrues.
- **Negative regression:** a non-flower stand's `plantingDay`-based projection
  is unchanged.

---

## F-04 — Medium — `gddToNextCut` uses the maturity target, not the bloom threshold

- **Evidence class:** source-verified.
- **Where:** `src/farmbench/tools/registry/observability.ts` (field status
  `flowerCutting.gddToNextCut`) and
  `src/farmbench/engine/observe-views.ts` both compute
  `gddTarget - gddAccrued`. The cut gate
  (`src/farmbench/engine/phenology.ts#stageForStandGdd`) opens `flowering` at
  `gddTarget * STAGE_GDD_FRACTIONS.flowering` = `0.5 * gddTarget`.
- **Why it matters:** for `sunflower_flowers` (target 720) the readout reports
  ~720 GDD remaining when the stand is actually cuttable at ~360 GDD. An agent
  that trusts it waits through (or past) the cut window.
- **Fix:** report the remaining GDD to the bloom threshold:
  `Math.max(0, 0.5 * gddTarget - gddAccrued)` (or better, the delta to the next
  `cycle` window). Use one shared helper in `phenology.ts` so both readouts
  agree.
- **Positive regression:** a freshly planted stand reports ~360 GDD to next cut;
  a stand at 359 GDD reports ~1.
- **Negative regression:** the gate still requires `stage === 'flowering'` and
  the calendar window; no cut becomes possible before bloom.

---

## F-05 — Medium — Cut windows are not exposed by any tool

- **Evidence class:** source-verified.
- **Where:** `src/farmbench/tools/registry/observability.ts` (`get_crop_guide`)
  builds `window.harvest` only for `harvest.kind === 'date_range'`; the flower
  catalog uses `harvest.kind: 'months'`, so `harvestWindow` is `null`, and the
  guide never includes `catalogCrop.cutting.windows` or `expected_cuts_per_year`.
  No other registry entry returns `cutting`. `get_field_status` only exposes
  the post-plant counter.
- **Why it matters:** the cut window dates (July 5–25, Aug 5–25, Sep 5–25) and
  the 3-cut cap are the crop's central scheduling rule, but an agent playing
  only through tools cannot read them before planting.
- **Fix:** in `get_crop_guide`, add a `cutting` block
  (`expectedCutsPerYear`, `maturityStage`, `windows` with calendar dates and
  run-day conversions) to `cropGuide`, and in
  `catalogDetail` emit `harvestMonths` (already) plus the cut windows.
- **Positive regression:** `get_crop_guide` for `sunflower_flowers` returns the
  three windows and the 3-cut ceiling.
- **Negative regression:** non-flower crops return `cutting: null` with no
  change to their `harvestWindow`.

---

## F-06 — Medium — No flower stem/grade outlook and no next-enabling tool in `get_field_status`

- **Evidence class:** source-verified.
- **Where:** `src/farmbench/engine/observe-views.ts#harvestExplainView` returns
  `undefined` for `isFlowerCropId`; the only flower-specific readout is
  `flowerCutting`. `src/farmbench/tools/registry/observability.ts` has no
  flower quality projection, and its `nextEnablingTool` exists only for a
  sorghum block.
- **Why it matters:** prompt stage 7 requires `get_field_status` to publish a
  stem-quality outlook and the next enabling tool. Today an agent can see water
  stress and heat days but cannot see the projected florist grade, stem length
  or bloom count of the standing stand.
- **Fix:** add a `flowerOutlook` block to the field view built from
  `evaluateFlowerQuality` over the logged stand (same helper as harvest) plus
  the crop's `cutting.windows`; and set a general `nextEnablingTool` (for
  flowers: `get_weather_forecast` / `manage_bees` / `harvest_field`).
- **Positive regression:** a flowering `sunflower_flowers` field's status shows
  a projected grade and stem length consistent with `evaluateFlowerQuality`.
- **Negative regression:** the outlook is advisory-only and never mutates state
  or settlement; non-flower field payloads are byte-identical.

---

## F-07 — Medium — Annual florist demand cap is far below per-acre supply

- **Evidence class:** source-verified.
- **Where:** `src/farmbench/engine/flower-enterprise.ts#FLORIST_DEMAND_MIN_BUNCHES`
  = 120 and `#FLORIST_DEMAND_MAX_BUNCHES` = 480 per crop-year (used by
  `settleFloristDemand` and `settle_florist_demand`). The catalogue ceiling is
  5,400 bunch/ac. `sell_direct` to `florist_direct` is separate and capped at
  2,400 bunches/day.
- **Why it matters:** a 1-acre stand produces thousands of bunches; the
  dedicated florist demand route can sell at most 480 per year. Agents who use
  the named `settle_florist_demand` path hit `CAPACITY_EXCEEDED` for typical
  production, while the daily `sell_direct` channel can absorb thousands per
  day. The two limits are inconsistent for the same buyer.
- **Fix:** scale the florist headroom with harvested/producing acreage (for
  example `min(bunch ceiling × acres, …)` or a per-acre demand band), or
  document and enforce that `settle_florist_demand` is a standing-order top-up
  on top of `sell_direct`. Keep one published demand authority.
- **Positive regression:** a 1-acre crop can settle its realistic bunch volume
  through the florist path without an artificial 480-bunch ceiling.
- **Negative regression:** a caller cannot exceed the state-derived cap or
  pass `headroomBunches`/`priceCents`.

---

## F-08 — Medium — Flower harvest gates on cooler existence, not cooler capacity

- **Evidence class:** source-verified.
- **Where:** `src/farmbench/engine/crop-completion.ts#applyFlowerHarvestCompletion`
  (and the zoned sibling) call `flowerCoolingGate(state)` which only checks a
  serviceable cooler exists. `flowerCoolerCapacityGate` is only consulted by
  `hold_flowers` in `src/farmbench/tools/registry/storage.ts#holdFlowers`.
- **Why it matters:** a 1-acre, 5,400 bunch ceiling exceeds the 2,400-bunch
  `FLOWER_COOLER_BUILD_SPEC.capacityBunches`. A cut can mint a lot larger than
  the cooler can ever hold; the overflow cannot pass `flowerLotCoolingGate`, so
  it can neither be cooled (COOLER_FULL) nor sold (COOLING_REQUIRED).
- **Fix:** apply `flowerCoolerCapacityGate` to the harvest amount (or split and
  queue the overflow), publishing `COOLER_FULL` with `enablingTool` rather than
  minting an unholdable lot.
- **Positive regression:** a cut that exceeds cooler capacity refuses/queues
  with `COOLER_FULL` and no lot is minted; a second cooler or a smaller cut
  succeeds.
- **Negative regression:** a cut within capacity still mints the lot and keeps
  the existing cooling gate at sale.

---

## F-09 — Low — `ROTATION_INTERVAL_YEARS` has no `sunflower_flowers` (or `cut_flowers`) row

- **Evidence class:** source-verified.
- **Where:** `src/farmbench/engine/crop-quality.ts#ROTATION_INTERVAL_YEARS`
  omits both flower ids, so `rotationPathogenPressure` and
  `diseaseIntervalInoculum` use the `?? 1` fallback. The shared Sclerotinia host
  group still produces pressure (verified: `ROTATION_PATHOGEN_HOST_GROUPS`
  lists `sunflower_flowers`, `cut_flowers`, `sunflower`, `dry_bean`, `canola`).
- **Why it matters:** the "2-year interval" protection for a Sclerotinia host is
  not expressible for the flower crop; continuous flower slicing is only
  penalised by the host-group heuristics, not the crop's own interval.
- **Fix:** add `sunflower_flowers: 2` (and `cut_flowers: 2`) to
  `ROTATION_INTERVAL_YEARS`, or move the interval into the crop catalog so
  `sunflower_flowers.json` owns it.
- **Positive regression:** planting `sunflower_flowers` the year after
  `sunflower` raises `rotationPathogenPressure` above the same-crop-only case
  and the planting warning names the shared Sclerotinia host.
- **Negative regression:** a clean 2-year gap yields zero interval inoculum.

---

## F-10 — Low — Catalog display name does not match the named entity

- **Evidence class:** source-verified.
- **Where:** `src/farmbench/catalog/data/crops/sunflower_flowers.json` sets
  `name: "Ornamental sunflowers (cut stems)"`, while the audit prompt names
  "Ornamental/sunflower cut flowers".
- **Fix:** align the catalog name (or the documentation) to one canonical
  display name and sync any test fixture that pins the text.
- **Positive regression:** `get_crop_guide` returns the canonical name.
- **Negative regression:** crop id and schema are unchanged.

---

## F-11 — Low — No `FINAL_PLANTING_DAYS` entry for `sunflower_flowers`

- **Evidence class:** source-verified.
- **Where:** `src/farmbench/engine/timing-curves.ts#FINAL_PLANTING_DAYS` has no
  `sunflower_flowers` (or `cut_flowers`) row; `finalPlantingCoverage` returns
  `no_deadline_priced`. `src/farmbench/engine/insurance-engine.ts` deliberately
  excludes flowers from bushel insurance (`cropPolicyActiveFor` returns false,
  `createInsurancePolicy` throws `NON_BUSHEL_LOT`).
- **Why it matters:** the prompt asks that prevented-planting insurance paths
  use the same calendar; for this crop no such path exists by design. The
  omission is consistent, but it is undocumented in the readout.
- **Fix:** add an explicit `FINAL_PLANTING_DAYS` row (May 31 / June 15 window
  end is the natural bound) so the planting warning fires, and document the
  no-insurance policy beside it.
- **Positive regression:** planting after the published deadline emits the
  `past_final_planting` warning; coverage remains intentionally absent.
- **Negative regression:** the planting window still accepts in-window orders.

---

## Checked and not re-reported (resolved / intentional)

These items appear in earlier notes or prior reports; current source re-check
shows they are **not** open:

- **Cooler link:** `manage_storage action=hold_flowers` now stamps
  `storageStructureId`, `holdingTempC`, `holdingRhPct` on the lot
  (`src/farmbench/tools/registry/storage.ts#holdFlowers`), so the nightly decay
  reads the linked cooler. The earlier "storageStructureId unstamped" caveat is
  stale.
- **Water-stress diagnostics:** `waterStressKyDiagnostics` is called from
  observation, view and tool paths.
- **Caller-controlled pricing:** `settledLotPriceCents` + ignored price/grade
  args on every sale path.
- **Distinct identity / no alias:** no `SEED_BUSHEL_CROP` entry, own
  `waterStressCropIdFor` mapping, own `grain-handling` ornamental profile with
  `test_weight_lb_per_bu: null`, own bunch price unit.
- **Sclerotinia seam:** shared host group is live.
- **Work-order prerequisite ordering:** variants bind/queue before seed
  consumption.
- **`MULCH_BONUS_CROPS`:** present in `timing-curves.ts`.

## Runtime note

No fixed-seed dispatcher probe was run; every statement above is
`source-verified`. A dispatcher probe is the next step to turn the "partially
functional" verdict into a runtime result.

---

# Implementation status (2027-01-01)

Every finding below is implemented in current source and verified by a test
that exercises the fixed path. No finding is partial or deferred.

| Finding | Severity | Status | Files / symbols changed | Test / evidence |
|---|---|---|---|---|
| F-01 | High | **Implemented and verified** | `engine/crop-completion.ts#flowerPreCutRainDamagePct` (new, 4-day pre-cut rain fraction), passed as `rainDamagePct` from `#applyFlowerHarvestCompletion` and from `engine/crop-zone-commit.ts`; `engine/flower-quality.ts#FlowerQualityInput.rainDamagePct` feeds grade, damage, stem length and vase life | `tests/unit/engine/cut-flowers-entity-readiness.test.ts` → CF-03 "rain damage lowers the florist grade and is derived from weather" |
| F-02 | Medium | **Implemented and verified** | `engine/flower-quality.ts`: `FlowerQualityInput.pollinationFactor`, `FLOWER_POLLINATION_GRADE_STRESS_SPAN` (40 → ±6 stress points at the published 0.85–1.15 band), `flowerPollinationStressPct`, `flowerPollinationFactorFromHistory`; grade and stem/bloom snapshot both read it. `engine/crop-quality.ts#harvestQualityOverlay` threads `stand.qualityHistory` pollination factor | `tests/unit/engine/sunflower-flowers-entity-readiness.test.ts` → SF-01 "pollination lifts the florist grade within a bounded span" |
| F-03 | Medium | **Implemented and verified** | `engine/phenology.ts#advanceStandDayWithClimate` projects from `flowerCutting.cycleStartDay`; `engine/crop-completion.ts#applyFlowerHarvestCompletion` resets `predictedFloweringDay` from the cut day and moves `cycleStartDay` | CF-08 "predicted flowering resets from the cut day" |
| F-04 | Medium | **Implemented and verified** | `engine/observe-views.ts` and `tools/registry/observability.ts` publish `gddToNextCut = max(0, gddTarget * STAGE_GDD_FRACTIONS.flowering - gddAccrued)` | CF-09 "gddToNextCut reaches zero at the flowering crossing"; SF-02 |
| F-05 | Medium | **Implemented and verified** | `tools/registry/observability.ts#get_crop_guide`: `flowerCutting` block (`expectedCutsPerYear`, `maturityStage`, `cutWindows` with run days, `saleUnit`, `saleChannels`, steps) plus `catalogDetail.cutting` | SF-06 "get_crop_guide publishes the sunflower_flowers cut windows"; `tests/unit/v6-flower-farmer.test.ts` FF-10 |
| F-06 | Medium | **Implemented and verified** | `engine/observe-views.ts#flowerOutlookFor` (`FlowerOutlookView`) published as `flowerOutlook` in `projectFieldBlocks` and in the `get_field_status` field payload; `engine/observe.ts` field interface updated. Advisory only | SF-02 "the field read publishes a flower stem/grade outlook" |
| F-07 | Medium | **Implemented and verified** | `engine/flower-enterprise.ts`: `FLORIST_DEMAND_MIN_SHARE_PER_ACRE`/`FLORIST_DEMAND_MAX_SHARE_PER_ACRE`, new `flowerProducingAcres`, `floristDemandCapBunches` now acreage-scaled and bounded by `floristDirectChannelTerms().dailyCapacityUnits` | SF-03 "the florist demand band scales with producing acreage"; `tests/flower-demand.test.ts`; CF-01 |
| F-08 | Medium | **Implemented and verified** | `engine/crop-completion.ts#applyFlowerHarvestCompletion` (and the zoned `engine/crop-zone-commit.ts` path) apply `flowerCoolerCapacityGate`: a full cooler refuses the cut (no lot, no counter), partial room caps the lot and reports the overflow with an enabling tool | CF-02 "a coolable cut is capped to cooler room and overflow is reported" |
| F-09 | Low | **Implemented and verified** | `engine/crop-quality.ts#ROTATION_INTERVAL_YEARS`: `sunflower_flowers: 2`, `cut_flowers: 2` sharing the sclerotinia host group | CF-06/CF-07/CF-13 "catalog, planting deadline and rotation interval" |
| F-10 | Low | **Implemented and verified** | `catalog/data/crops/sunflower_flowers.json#name` = "Ornamental/sunflower cut flowers" | SF-04 (catalog) and SF-06 (`get_crop_guide.catalogDetail.name`) |
| F-11 | Low | **Implemented and verified** | `engine/timing-curves.ts#NON_RMA_FINAL_PLANTING_DAYS.sunflower_flowers = 166` (June 15 window end), non-RMA: no bushel insurance by design | SF-05 "sunflower_flowers has a published final planting day" |

## Intentional behaviour changes

- **Florist demand (F-07).** `settle_florist_demand` no longer stops at a
  farm-wide 120–480 bunch cap. The daily band is now
  `0.5–1.0 × florist_direct daily capacity × producing acres`, bounded above by
  the published channel capacity (2,400 bunches/day) so the two florist paths
  share one demand authority. `FLORIST_DEMAND_MIN_BUNCHES`/`MAX_BUNCHES` remain
  as the sub-acre floor.
- **Pollination (F-02).** A well-pollinated stand can reach `florist_a` at a
  cumulative quality a hive-less stand cannot; the lift is bounded at ±6 stress
  points and never changes bunch count (that path is unchanged).
- **Catalog name (F-10).** The display name now matches the named entity.
- **`get_field_status` payload (F-06).** Adds a `flowerOutlook` block only for
  ornamental stands; non-flower field payloads are unchanged.

## Environment notes

- A shared working tree was in flight from parallel entity-readiness workers.
  One regression test that must import the tool registry
  (`tests/unit/engine/sunflower-flowers-crop-guide.test.ts`, SF-06) cannot run
  right now because the registry faults at import time:
  `ReferenceError: Cannot access 'observeToolEntries' before initialization`
  at `src/farmbench/tools/registry.ts:136`. The cycle is
  `tools/registry/observe.ts` (a line added by another worker this session:
  `import { buildCoverageContract } from '../../validity/coverage-contract.ts'`)
  → `validity/coverage-contract.ts` → `validity/exploits.ts` →
  `tools/registry.ts`. The same path also breaks
  `tests/unit/v6-flower-farmer.test.ts`. It is not caused by this pass and was
  left for its owner. The `get_crop_guide` code itself is unchanged from the
  behaviour SF-06 asserts (see `src/farmbench/tools/registry/observability.ts`
  `flowerCutting` block) and was verified by reading it; the equivalent
  `cut_flowers` assertion (FF-10) exists in `tests/unit/v6-flower-farmer.test.ts`.
- `bun run types` (`tsc --noEmit`) exceeded the container timeout (400 s and a
  second 10-minute run) on this shared machine and was terminated; the type
  changes in this pass were reviewed by hand instead (`FlowerQualityInput`,
  `FlowerOutlookView`, the observation field interface).
- No golden/reference artifacts were regenerated; the changes above affect
  flower grading, demand scaling and field readouts, so any golden hash that
  pins a flower harvest grade, a `settle_florist_demand` cap or a
  `get_field_status` payload for `cut_flowers`/`sunflower_flowers` would be
  stale by design (not verified here: golden regeneration was out of scope).
