# Findings and fixes — dry bean

Re-derived on 2026-12-29 from current `src/` and catalog JSON for
`prompts/consequences/crops/10-dry-bean.md`. Evidence class: **source-verified**
for every finding. No runtime probe was executed.

Severity follows the shared consequence contract (Critical / High / Medium /
Low): a Critical finding breaks a settlement/NAV invariant or makes a named
consequence unreachable; a High finding makes a named consequence unreachable or
mis-persists; Medium misses an observable/actionable step; Low is a bounded
unit or copy defect.

## Resolved since prior audit

The prior pass in this folder (dated 2026-12-28) recorded seven findings. None
has been fixed in the intervening source (`git log` last commit 2026-12-28,
`412ab859d`). Each prior finding is **still open** and re-confirmed below;
the new pass also adds a higher-severity reachability finding (F1 below) that
the prior pass missed.

| Prior id | Prior finding | Status | Implementing symbol today |
|---|---|---|---|
| Old F1 | Split/FM dock and refusal have readers, no writer | **Still open** (now F2) | `crop-quality.ts#dryBeanDockCentsPerLb`, `#cropQualityRefusal`; `InventoryLotState` has no `splitsPct`/`foreignMaterialPct` |
| Old F2 | Harvest window closes on the shatter deadline day | **Still open** (now F3) | `tools/harvest-gates.ts#harvestWindowBlock`; `crop-quality.ts#DRY_BEAN_SHATTER_DEADLINE_DAY = 234` |
| Old F3 | Sclerotinia host group does not reach in-season infection pressure | **Still open** (now F4) | `crop-zones.ts#cropWeatherStress` inoculum filter |
| Old F4 | `dry_bean` missing from replant / calibrated planting / flowering heat tables | **Still open** (now F5) | `timing-curves.ts#REPLANT_TRIGGERS`, `#CALIBRATED_PLANTING_WINDOWS`, `#FLOWERING_HEAT_RULES` |
| Old F5 | No dryer over-temp alert above the 35 °C bean ceiling | **Still open** (now F6) | `observe-alerts.ts` (no dryer alert), `drying.ts#DRY_BEAN_MAX_DRYING_AIR_TEMP_C` |
| Old F6 | `WET_HOLDING_LIMIT` notice has no `enablingTool` | **Still open** (now F7) | `market-system.ts` notice push |
| Old F7 | `dryBeanPodShatterLb` ignores its `acres` argument | **Still open** (now F8) | `crop-quality.ts#dryBeanPodShatterLb` |

No prior finding is resolved since the last audit.

## Findings

### F1 — Critical — A harvested dry-bean lot is `lb`-denominated but storage and drying require `bu`

- **Where.** `src/farmbench/catalog/data/crops/dry_bean.json`:
  `yield_ceiling.unit = "lb/ac"`. `src/farmbench/engine/crop-completion.ts`
  sets `yieldUnit = crop.yield_ceiling.unit.split('/')[0]` → `'lb'`.
  `crop-completion-harvest.ts` mints the lot with `unit: stand.yieldUnit`.
  `src/farmbench/tools/registry/storage.ts#store_grain` refuses when
  `lot.unit !== 'bu' && isOilseedWeightLot(lot) === false`
  (`NON_GRAIN_STORAGE_PROFILE`); `moveStorageLot` refuses the same way
  (`VALIDATION_ERROR`); `dryBatch` refuses when `lot.unit !== 'bu'`
  (`NON_GRAIN_LOT`). `isOilseedWeightLot` (`crop-quality.ts`) only bridges
  `lb` lots whose `grain-handling.json` `handling_class === 'oilseed'`; dry bean
  is `handling_class: "grain"` (committed-artifact).
- **Caller chain.** `harvest_field` → `applyHarvestCompletion` /
  `settleZonedHarvest` → `harvestToInventory` with `unit: 'lb'` →
  `inventory[]` lot. Any later `manage_storage` `store_grain` / `move` /
  `dry_batch` on that lot returns a refusal code. `effectiveDryingAirTempC`,
  `cropHeatDamageShare`, `clampDryBeanHeatRecovery` and `safeStorageMoisture`
  are therefore unreachable for dry bean.
- **Before / after state.** No mutation is attempted: `dry_batch` returns
  `NON_GRAIN_LOT`, `store_grain` returns `NON_GRAIN_STORAGE_PROFILE`, so the
  lot stays unstored with no `storageStructureId` and never gets a
  `heatDamageShare`.
- **Ledger / NAV.** No drying fee/fuel can post for a dry-bean lot; the
  `heat_damaged` grade (0.30 discount) and the residual recovery clamp have no
  reachable writer. The prompt "Bin/dryer" row is effectively unimplemented
  through the public surface.
- **Evidence class.** source-verified (catalog values committed-artifact).
- **Fix.** Extend the weight bridge in `crop-quality.ts#isOilseedWeightLot` to
  cover *any* lb lot whose `grain-handling` profile carries a
  `test_weight_lb_per_bu` (dry bean has 60 lb/bu), renaming the helper
  (e.g. `isWeightBasisLot`) and using the catalog test weight in `storage.ts`
  (`store_grain`, `move`, `dryBatch`) the same way `isOilseedWeightLot` is
  used; or change the harvest unit for grain-handling crops to `bu` using the
  test-weight basis. Do not require the `oilseed` handling class.
- **Regressions.**
  - Negative: harvest a dry bean lot at 22% moisture then
    `manage_storage action=dry_batch` — assert the call succeeds and
    `lot.moisturePct` drops with `dryingFeePaidCents` posted once.
  - Positive: `manage_storage action=store_grain` on the same lot — assert
    `storageStructureId` is set and the lot appears in bin occupancy.

### F2 — High — Split / foreign-material dock and refusal are unreachable (no writer)

- **Where.** Readers: `crop-quality.ts#dryBeanDockCentsPerLb` (splits/FM dock
  terms), `#cropQualityRefusal` (`DRY_BEAN_REFUSAL_SPLITS_PCT = 10`,
  `DRY_BEAN_REFUSAL_FM_PCT = 6`), `market-sale-paths.ts` `lotQualityPricingInputs`.
  Writers: **none** — `splitsPct` / `foreignMaterialPct` are read-only in
  `market-sale-paths.ts` and are **not declared on `InventoryLotState`**
  (`state/storage-state.ts` / `types.ts`).
- **Caller chain.** `settledLotPriceCents` reads `input.splitsPct` /
  `input.foreignMaterialPct`, which `lotQualityPricingInputs` copies from a lot
  that can never carry them.
- **Before / after state.** None — no lot ever has a non-zero split/FM share.
- **Ledger / NAV.** None; a `sample` lot is refused on moisture and grade only.
- **Evidence class.** source-verified.
- **Fix.** Add optional `splitsPct?: number` and `foreignMaterialPct?: number`
  to `InventoryLotState`; write them in `crop-completion-harvest.ts` from state
  already available (e.g. `combineLoss.crackedGrainPct` → splits;
  header-mismatch dockage + `stoneDockage` → FM) and from `dryGrainLot`'s
  `heatDamageShare`; surface them in `observe-views-slices.ts`.
- **Regressions.**
  - Negative: harvest a dry bean lot with `combineLoss.crackedGrainPct > 10`
    then `sell_spot` — assert `CROP_QUALITY_REFUSED` with `payableCents: 0`.
  - Positive: the same lot below thresholds sells at the quote.

### F3 — High — Harvest window closes on the pod-shatter deadline, blocking direct shatter settlement

- **Where.** `tools/harvest-gates.ts#harvestWindowBlock` blocks
  `state.clock.day > window.endDay` with `OUTSIDE_HARVEST_WINDOW` (applies to
  `dry_bean` explicitly). `DRY_BEAN_SHATTER_DEADLINE_DAY = 234`
  (`crop-quality.ts`) and the catalog harvest window end (Oct 20 = run-day 234)
  coincide.
- **Caller chain.** `createHarvestWorkOrder` → `harvestWindowBlock` returns
  `OUTSIDE_HARVEST_WINDOW`. The only route to `dryBeanPodShatterLb` is an order
  booked on/before day 234 that completes after it. The `crop:bean_shatter`
  alert points at `harvest_field`, which will refuse post-234.
- **Before / after state.** Stand stays `mature`; the shatter curve never
  settles at harvest; the `unharvested_dry_bean` marker is the only outcome.
- **Ledger / NAV.** None — the field yields nothing once the window closes.
- **Evidence class.** source-verified.
- **Fix.** Split the gate: keep `OUTSIDE_HARVEST_WINDOW` only for harvesting
  *before* Sep 20, and allow a late dry-bean harvest after Oct 20 with
  `dryBeanPodShatterLb` applied at settlement (or an explicit priced override).
  Add a pre-deadline `crop:bean_shatter_warning` at ~5 days before day 234.
- **Regressions.**
  - Negative: leave a mature stand past day 234 and call `harvest_field` —
    assert a priced lot with `dryBeanShatterLb > 0` (or refusal only pre-start).
  - Positive: harvest on day 234 yields `dryBeanShatterLb` absent (0) and the
    window open.

### F4 — High — Sclerotinia host group does not reach in-season infection pressure

- **Where.** `engine/crop-zones.ts#cropWeatherStress` inoculum term filters
  `record.cropId === stand.cropId`; `harvestQualityOverlay` accepts
  `sclerotiniaPressure` (`crop-quality.ts`) but no production caller passes it
  (`crop-completion-harvest.ts`, `crop-zone-commit.ts`).
- **Caller chain.** `cropWeatherStress` → `diseaseInfectionPressure` with
  `inoculum = count(history where cropId === stand.cropId)/3`. A preceding
  `sunflower` is a host-group sibling (`ROTATION_PATHOGEN_HOST_GROUPS`) but
  yields 0 inoculum. `sclerotiniaHarvestSettlement` reads only
  `stand.infectionPressure` / `leafWetnessHours`.
- **Before / after state.** `stand.infectionPressure` does not rise for a
  sunflower predecessor; `harvestReport.diseasePressure` stays weather-only.
- **Ledger / NAV.** The missing grade haircut understates the loss.
- **Evidence class.** source-verified.
- **Fix.** In `cropWeatherStress`, compute `inoculum` over host-group siblings
  from `ROTATION_PATHOGEN_HOST_GROUPS`; and pass the harvest-path
  `sclerotiniaPressure` (from `fieldDiseasePressureFromState`) into
  `harvestQualityOverlay`.
- **Regressions.**
  - Negative: field grown after sunflower → assert
    `sclerotiniaDiseasePressure > 0` and harvest grade ≤ US No. 2 unsprayed.
  - Positive: clean field → `infectionPressure` unchanged, grade US No. 1.

### F5 — Medium — `dry_bean` missing from replant, calibrated planting and flowering-heat tables

- **Where.** `timing-curves.ts#REPLANT_TRIGGERS` (no key),
  `#CALIBRATED_PLANTING_WINDOWS` + `#calibratedPlantingCropForCrop` (returns
  null), `#FLOWERING_HEAT_RULES` (no `dry_bean`).
- **Caller chain.** `cropWeatherStress` sets `replantRecommended` false
  (`hasReplantTriggerForCrop`); planting uses legacy `PLANTING_SLOPES` only;
  flowering heat has no loss/kill band for dry bean.
- **Before / after state.** `replantRecommended` stays false;
  `floweringHotDays` has no dry-bean effect.
- **Ledger / NAV.** Missed replant decision and missed heat loss.
- **Evidence class.** source-verified.
- **Fix.** Add `dry_bean` to `REPLANT_TRIGGERS` (threshold from the catalog
  105,000 seeds/ac × 0.875 final stand, deadline ~day 150),
  `CALIBRATED_PLANTING_WINDOWS` (catalog May 15–Jun 20, optimal May 25–Jun 5),
  and `FLOWERING_HEAT_RULES` (stage `'flowering'`).
- **Regressions.**
  - Negative: crust a dry-bean stand below threshold before the deadline →
    `replantRecommended: true` and `get_replant_advice` returns a recommendation.
  - Positive: a stand above threshold stays `replantRecommended: false`.

### F6 — Medium — No pre-damage alert for drying air above the 35 °C bean ceiling

- **Where.** `drying.ts#DRY_BEAN_MAX_DRYING_AIR_TEMP_C` (35),
  `#effectiveDryingAirTempC`; `observe-alerts.ts` has no alert comparing
  `state.dryer.airTemperatureC` against `maxDryingAirTempCForCrop`.
- **Caller chain.** `manage_storage action=set_drying_temp` writes the global
  `state.dryer.airTemperatureC` (cropId defaults to `'corn'`); `dry_batch` reads
  the same setpoint via `effectiveDryingAirTempC`. The only disclosure is
  `get_storage_status` (`dryBeanMaxAirTemperatureC`) and the `dry_batch`
  response after the damage (which currently never runs — F1).
- **Before / after state.** None until `dry_batch` writes `heatDamageShare`.
- **Ledger / NAV.** None until the batch settles.
- **Evidence class.** source-verified.
- **Fix.** Add an alert in `observe-alerts.ts` raising an `event` when a
  persisted `dryer.airTemperatureC` exceeds
  `maxDryingAirTempCForCrop('dry_bean')` and a dry-bean lot is wet, naming
  `manage_storage` and `set_drying_temp`.
- **Regressions.**
  - Negative: set the dryer to 60 °C for corn then dry a 22% bean lot → alert
    present before the call; `heatDamageShare > 0` after.
  - Positive: set drying temp 35 °C for dry bean → no alert, zero heat share.

### F7 — Low — `WET_HOLDING_LIMIT` notice carries no `enablingTool`

- **Where.** `engine/market-system.ts` inline `WET_HOLDING_LIMIT` notice (no
  `enablingTool` field).
- **Caller chain.** `advanceWetHoldingClocks` returns `limitsReached`; the
  notice is created without the `enablingTool` used by other notices (e.g.
  `SILO_HEATING` sets `enablingTool: 'manage_storage'`).
- **Before / after state.** Notice persisted but non-actionable.
- **Ledger / NAV.** None.
- **Evidence class.** source-verified.
- **Fix.** Add `enablingTool: 'manage_storage'` (and an action hint of
  `dry_batch`/`aerate`).
- **Regressions.**
  - Negative: hold a 22% bean lot 48 h → notice includes
    `enablingTool: 'manage_storage'`.
  - Positive: a dry lot produces no `WET_HOLDING_LIMIT` notice.

### F8 — Low — `dryBeanPodShatterLb` ignores its `acres` argument

- **Where.** `crop-quality.ts#dryBeanPodShatterLb` (`raw = Math.min(400, past * 12)`;
  `input.acres` used only for `> 0`).
- **Caller chain.** `applyHarvestCompletion` passes `field.acres`; the result is
  subtracted once from total harvested pounds and published in the alert. A
  1-acre and a 100-acre stand lose the same ≤400 lb.
- **Before / after state.** Lot quantity reduced by a field-sized, not
  acre-scaled, amount.
- **Ledger / NAV.** Understates loss on larger fields.
- **Evidence class.** source-verified.
- **Fix.** Scale the curve by acres (e.g. `12 lb/ac/day`, cap `400 lb/ac`) or
  document explicitly that the constant is a per-field cap and rename the
  parameter.
- **Regressions.**
  - Negative: two fields 1 ac and 100 ac, both 20 days late → assert
    `dryBeanPodShatterLb` scales with acres.
  - Positive: 0 days late → 0 lb.

## Notes

- Every other helper referenced by the prompt has a live caller chain and is
  counted as implemented consequence (see the gate trace tuples).
- No issues were found in the ledger/NAV settlement keys, the drying batch
  once-keys or the year-boundary unharvested marker.
