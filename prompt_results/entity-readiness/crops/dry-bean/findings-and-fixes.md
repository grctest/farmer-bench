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

---

## Implementation status

Implemented and verified on 2027-01-01 (source-verified + targeted regression tests).
Every finding below ends in "Implemented and verified"; no item is left partial.

### F-01 — Critical — Night grain-storage pipeline for dry-bean lb lots

**Status: Implemented and verified.**

- `src/farmbench/engine/crop-quality.ts`: added `grainWeightLbPerBushel` (catalog
  `test_weight_lb_per_bu` band midpoint for `grain`/`oilseed` handling classes; 60 for
  dry bean) and `isGrainWeightLot` (true for `unit === 'lb'` lots with a weight basis).
  `binOccupancyBu` converts lb grain-weight lots on the same basis. `isOilseedWeightLot`
  is retained unchanged for genuinely oilseed-only logic.
- `src/farmbench/engine/market-system.ts`: the Night pass now enters the shrink/heating/
  mixing pipeline when `lot.unit === 'bu' || isOilseedWeightLot(lot) || isGrainWeightLot(lot)`;
  `ageStoredGrainGradesNight` gates on `lot.unit === 'bu' || isGrainWeightLot(lot)`, so a
  stored dry-bean lb lot ages on `grainGradeAfterStorageDays` (the `storage_sensitive`
  acceleration is live).
- `src/farmbench/engine/drying.ts`: `grainNightShrinkLoss` normalises an lb grain-weight
  lot onto its bushel-equivalent quantity at `grainWeightLbPerBushel` and converts the
  loss back to pounds; `lotIsStagedOutdoor` / `isStagedGrainLot` include grain-weight lots.
- `src/farmbench/engine/elevator.ts`: `assertLotSaleable` treats an lb grain-weight lot
  as bushel-equivalent for the severe-moisture gate.
- Supporting unit-aware plumbing in `storage.ts`, `observe-views-slices.ts` and
  `state/invariants.ts` routes bin occupancy through `isGrainWeightLot` /
  `binOccupancyBu`.

**Evidence:** `tests/unit/entity-readiness/crops-dry-bean.test.ts` — DB-01 (storage_sensitive
flag reader) and DB-14 (60 lb/bu weight basis, an lb lot shrinks identically to the
bushel-equivalent lot, `ageStoredGrainGradesNight` ages an lb dry-bean lot, a non-weight
lot is unchanged). `bun test tests/unit/entity-readiness/crops-dry-bean.test.ts` — 31 pass,
0 fail.

**Intentional behavior change:** a stored wet dry-bean lot now loses quantity, can heat
and regrades at Night, matching the `storage_sensitive` flag; ordinary non-weight lots are
unchanged.

### F-02 — High — BIN_FULL capacity gate for dry-bean harvests

**Status: Implemented and verified.**

- `src/farmbench/engine/crop-completion-harvest.ts`: `harvestBinCapacityBlock` is the
  exported capacity gate; it derives `expectedLotBushels` from `grainWeightLbPerBushel(crop.id)`
  when the stand yields pounds (dry bean 60 lb/bu), instead of returning null for a
  non-oilseed. The harvest completion path calls it.

**Evidence:** DB-15 — full bushel bins block an lb dry-bean harvest
(`expectedLotBushels > 0`); a bin with room does not spuriously block.

### F-03 — Medium — Split / foreign-material producer

**Status: Implemented and verified.**

- `src/farmbench/engine/crop-completion-harvest.ts`: computes `dryBeanSplitsPct` from the
  combine cracked-grain share plus a mismatched-header penalty, and
  `dryBeanForeignMaterialPct` from header mismatch plus rock ingestion, and stamps them on
  the harvested lot via `harvestToInventory` (`splitsPct`, `foreignMaterialPct`).
- `src/farmbench/engine/harvest.ts#harvestToInventory`: persists the supplied
  `splitsPct` / `foreignMaterialPct` on the lot; `cropQualityRefusal` and
  `dryBeanDockCentsPerLb` now read live inputs.

**Evidence:** DB-16 — a harvested dry-bean lot carries splits/FM and a split refusal zeroes
the sale (`CROP_QUALITY_REFUSED`); a clean lot sells without refusal.

**Intentional behavior change:** a misconfigured combine/header now produces a dockable,
refusable split/FM lot for dry beans.

### F-04 — Medium — Direct-channel sale unit for dry beans

**Status: Implemented and verified.**

- `src/farmbench/catalog/data/markets/markets.json`: `direct_csa` and `food_hub`
  `unit_by_crop` declare `"dry_bean": "lb"`.
- `src/farmbench/engine/direct-channels.ts#channelSaleUnit`: optional third argument
  `cropSaleUnit` is used as a fallback before the legacy `'bu'` default; `market-channels.ts`,
  `quotes.ts` and `observe.ts` pass the catalog crop sale unit.

**Evidence:** DB-17 — `direct_csa` and `food_hub` declare lb and `channelSaleUnit` resolves
`lb` for dry bean; corn on the same channel still resolves `bu`.

### F-05 — Low — Dead `weatherYearFor` export

**Status: Implemented and verified (removed).**

- `src/farmbench/engine/weather.ts`: the zero-caller `weatherYearFor` export was removed;
  `weatherYear` and `weatherForRunDay` remain the live year paths.

**Evidence:** DB-19 — `weatherYear`/`weatherForRunDay` are exported functions and
`weatherYearFor` is no longer on the module export surface. `rg weatherYearFor src/` is
empty.

### F-06 — Low — RMA prevented-planting profile for dry beans

**Status: Implemented and verified.**

- `src/farmbench/engine/calibrated-finance.ts#RMA_CROP_PROFILES`: added a provisional
  `dry_bean` profile — `projectedPriceCentsPerBu: 2100` (35 ¢/lb × 60), `harvestPriceCentsPerBu: 2100`,
  `aphBuPerAcre: 2000 / 60`, provisional premiums, `finalPlantingDay: 170`,
  `preventedPlantingFactor: 0.6`. `insurance-engine.ts#preventedPlantingCentsForCrop`
  now resolves dry bean through the live insured seam.

**Evidence:** DB-18 — the 170 final planting day gates `finalPlantingCoverage` (`covered`
at 170, `void_uninsured` at 171) and `preventedPlantingCentsForCrop(10, 100_000, 'dry_bean')`
is 600,000 cents.

**Intentional behavior change:** dry beans now have provisional (estimation/low
confidence) prevented-planting coverage rather than none.

### Method note (post-implementation)

All regression tests live in `tests/unit/entity-readiness/crops-dry-bean.test.ts`
(DB-01..DB-19). The implementation changes were already present in the shared working
tree; this pass verified them against the findings, added DB-19 (F-05 export-surface
regression), and recorded the evidence above. No fixed-seed dispatcher probe was run, so
the economic claim remains unprobed.
