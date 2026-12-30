# Findings and fixes — dry bean

Derived from current source on 2026-12-29. Evidence class `source-verified` only; no
fixed-seed runtime probe was executed (see [verification.md](verification.md)).

Ranking: **Critical** (core-loop blocker / state corruption / money mint), **High**
(advertised capability dead), **Medium** (partial mechanic / hidden state / friction),
**Low** (local schema/document/helper drift).

---

## F-01 — Critical — Dry-bean `lb` lots bypass the Night grain-storage consequence pipeline

**Evidence (source-verified):**

- `src/farmbench/engine/market-system.ts` (Night shrink map):
  `const grainLot = lot.unit === 'bu'; const oilseedLot = isOilseedWeightLot(lot);`
  then `if (!grainLot && !oilseedLot) return lot;` — before `grainNightShrinkLoss`,
  `binMixingSpoilageShare`, `siloHeatingRisk` / `siloHeatingLossBu`, and the wet-bin
  heating notice.
- `src/farmbench/engine/crop-quality.ts#isOilseedWeightLot` → `#oilseedLbPerBushel`
  filters `handling_class === 'oilseed'`. The dry-bean grain profile is
  `handling_class: "grain"` (`src/farmbench/catalog/data/grain-handling.json`), so
  `isOilseedWeightLot` is false even though the lot unit is `lb`.
- `market-system.ts#ageStoredGrainGradesNight` returns early unless `lot.unit === 'bu'`,
  so dry-bean storage grade aging (`grainGradeAfterStorageDays`, the
  `isStorageSensitiveCrop` branch) never runs.
- `crop-quality.ts#advanceStoredCropQuality` only ages lots carrying `storageQuality.storability`;
  `crop-completion-harvest.ts` sets that only for `barley` (and root crops), so the
  agronomy Night sweep leaves dry beans unchanged too.
- Net effect: a wet/hot, `storage_sensitive` dry-bean lot never loses bushels, never
  heats, never suffers mixing spoilage and never regrades in storage. The 35 °C drying
  ceiling and the wet-holding clock are wired, but the spoilage consequence is dead.

**Fix (exact):**

- Introduce one shared predicate, e.g. `isGrainWeightLot(lot)` in
  `src/farmbench/engine/crop-quality.ts`, true for `unit === 'lb'` when the crop's
  grain-handling profile has a `test_weight_lb_per_bu` (any `grain` or `oilseed`
  handling class), and use it in place of `isOilseedWeightLot` in
  `market-system.ts` (`grainLot || oilseedLot`), `ageStoredGrainGradesNight`,
  `drying.ts#grainStorageRiskReadout`, and `harvest.ts#assertLotSaleable`'s weight-lot
  conversion. Alternatively, normalize dry-bean to `bu` at lot mint time on the 60 lb/bu
  basis so the existing `bu` pipeline applies (but then update `base_price`/dock units).
- Keep `isOilseedWeightLot` for genuinely oilseed-specific logic; do not widen its
  meaning silently.

**Regression scenarios:**

- Positive: harvest a 20 %-moisture dry-bean lot, bin it, run Night twice; assert
  `quantity` decreases, a storage/heating loss is posted and `grade` ages.
- Negative: a dry 12 %-moisture dry-bean lot in a prepped, baited bin must lose nothing
  beyond the residual shrink threshold, and a non-`storage_sensitive` crop's night
  loss must be unchanged.

---

## F-02 — High — BIN_FULL storage capacity is not checked for dry-bean harvests

**Evidence (source-verified):** `src/farmbench/engine/crop-completion-harvest.ts` computes
`expectedLotBushels = stand.yieldUnit === 'bu' ? … : oilseedBushelWeight === undefined ? null : …`.
`oilseedLbPerBushel('dry_bean')` is undefined (grain class), so the BIN_FULL gate is
skipped and a dry-bean harvest mints into inventory with no storage-capacity check.

**Fix:** derive the pound→bushel weight for dry beans from the catalog test weight
(60 lb/bu) and reuse it in `expectedLotBushels`; share the predicate with F-01.

**Regression scenarios:**

- Positive: harvest a dry-bean crop when all bushel bins are full → order requeues
  (`BIN_FULL`) with the stand and ledger untouched.
- Negative: with a bin of sufficient capacity, the same harvest completes normally and
  is not spuriously blocked.

---

## F-03 — Medium — Dry-bean split / foreign-material grading has no producer

**Evidence (source-verified):** `crop-quality.ts#dryBeanDockCentsPerLb` and
`#cropQualityRefusal` read `lot.splitsPct` / `lot.foreignMaterialPct`, and
`market-sale-paths.ts#lotQualityPricingInputs` forwards them, but no code under
`src/farmbench` ever assigns `splitsPct` or `foreignMaterialPct` to a lot. The
`DRY_BEAN_REFUSAL_SPLITS_PCT` (10) and `DRY_BEAN_REFUSAL_FM_PCT` (6) refusals and the
split/FM docks can never fire.

**Fix:** in `crop-completion-harvest.ts` (dry-bean branch), derive splits/foreign material
from combine/header settings and harvest conditions (e.g. combine concave/fan penalty,
mismatched header, rock ingestion) and stamp them on the harvested lot; otherwise remove
the dead dock/refusal branches from the published surface.

**Regression scenarios:**

- Positive: harvest dry beans with a misconfigured combine/header → `splitsPct > 10`
  and the sale refuses at `CROP_QUALITY_REFUSED`.
- Negative: harvest with matched header and in-window settings → `splitsPct`/`fmPct`
  stay low and the lot sells at full grade.

---

## F-04 — Medium — Direct-channel sale unit resolves to `bu` for dry beans

**Evidence (source-verified):** `market-channels.ts` calls
`channelSaleUnit(channel, crop)` which defaults to `'bu'` when
`channel.unit_by_crop?.[crop]` and `channel.capacity_unit` are absent. `markets.json`
declares `unit_by_crop` only for `sunflower` on `direct_csa` / `food_hub`, so
`saleUnit === 'bu'`; `unitDeclared === false` therefore `expectedUnit === undefined`.
The `oilseedLbPerBushel` conversion is gated on `expectedUnit === 'lb'`, so it never
fires, `channelQuantity` returns the raw lb quantity (because `oilseedLbPerBushel('dry_bean')`
is undefined), the daily capacity (600 / 2500) is enforced in lb, and the result reports
`saleUnit: 'bu'` for an lb lot.

**Fix:** add `"dry_bean": "lb"` to `unit_by_crop` for `direct_csa` and `food_hub` (and
coop if it accepts lb units) in `markets.json`, or make `channelSaleUnit` fall back to the
crop's catalog `base_price.unit` / grain profile weight; normalize `marketPriceUnit` to
report the seeded unit consistently.

**Regression scenarios:**

- Positive: sell 1,000 lb of dry beans on `direct_csa` → result reports `saleUnit: 'lb'`,
  capacity counts 1,000 units, and payable matches `35 ¢/lb × premium`.
- Negative: a bushel lot (corn) on the same channel still reports `bu` and capacity
  behaviour is unchanged.

---

## F-05 — Low — `weatherYearFor` is exported with no production caller

**Evidence (source-verified):** `src/farmbench/engine/weather.ts#weatherYearFor` has no
caller under `src/` (only its declaration). The live year path is `weatherYear` /
`weatherForRunDay`.

**Fix:** either wire it into the calendar/observation readout or remove it from the
public export surface.

**Regression scenario:** a type/lint check that enumerates exported helpers with zero
callers (or a `get_weather_outlook` test that exercises the path) passes for both a
positive run and a negative removal.

---

## F-06 — Low — Dry beans have no RMA prevented-planting profile

**Evidence (source-verified):** `src/farmbench/engine/timing-curves.ts` sources dry bean's
170 final planting day from `NON_RMA_FINAL_PLANTING_DAYS`, and
`src/farmbench/engine/calibrated-finance.ts#RMA_CROP_PROFILES` has no `dry_bean` entry.
`insurance-engine.ts` checks `Object.hasOwn(RMA_CROP_PROFILES, cropId)`, so
prevented-planting indemnity is unavailable to dry beans.

**Fix:** either add a provisional `dry_bean` RMA profile (projected price, APH, prevented
planting factor) so the 170 day gates real insurance, or document in the crop guide that
dry bean has no prevented-planting coverage.

**Regression scenarios:**

- Positive: plant dry beans after day 170 and file a prevented-planting claim → coverage
  voids with the 0.7 factor (or is reported as excluded).
- Negative: plant before day 170 under an RMA profile → coverage remains `covered`.

---

## Resolved items (do not re-report)

- The previous report's "0.875 stand fraction not applied to dry-bean yield" caveat is
  stale: `crop-completion.ts#applyPlantCompletion` now multiplies
  `yieldPopulationFactor = planterPopulationFactor * finalStandFraction` for every crop.
- `advanceCropStandTick` is the live per-day stand authority; the prompt-named
  `advanceStandDayWithClimate` is a test-only wrapper (expected, not a defect).
- `waterStressKyDiagnostics` reaches observation/view/tool paths; not advisory-only.
- `settledLotPriceCents` is the single price authority and caller prices cannot override
  it.

## Method note

Every finding needs a positive and negative regression test in the source suite
(`tests/unit/...`) and a fixed-seed dispatcher probe before it can be promoted to a
`runtime-probed` claim. No probe was run in this pass.
