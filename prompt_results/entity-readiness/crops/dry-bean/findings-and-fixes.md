# Dry-bean findings and fixes

Severity-ranked. Every finding is source-derived; none was runtime-probed. No source, test, catalog or `lat.md` file was modified.

---

## DB-01 — High — Real pound-denominated dry-bean lots cannot be dried

- **Location:** `src/farmbench/tools/registry/storage.ts:822-830` (`dry_batch`, code `NON_GRAIN_LOT`); `src/farmbench/engine/drying.ts:467-469` (`dryGrainLot` throws "only bushel grain lots can be dried").
- **Claim vs current source:** the prompt and the crop's grain profile require bringing a 16–22% harvest lot to 15%. Harvest lots are pounds: the catalog yield unit is `lb/ac` (`catalog/data/crops/dry_bean.json:59-62`) and the stand's `yieldUnit` is copied from it (`engine/crop-completion.ts:1137-1141`). `dry_batch` and `dryGrainLot` accept only `unit === 'bu'`.
- **Why it matters:** a wet dry-bean harvest cannot be dried, so it carries a wet-holding clock, rots at Night, and is refused above 22% or docked below it. The central post-harvest operation for this crop is unavailable.
- **Re-verified:** `tools/registry/storage.ts:821-832` (`NON_GRAIN_LOT` before any profile lookup); `engine/drying.ts:467-469` (`RangeError` for non-bu). (source-verified)
- **Fix assessment:** Valid as written. Needs improvement: gate the bridge on `handling_class === 'grain'` only (not oilseed, which has its own bridge) and keep dry-matter conservation from `dryGrainLot`; the same lb->bu bridge is proposed by DB-03, so implement one shared helper rather than two.
- **Exact fix:** in `dry_batch` (`tools/registry/storage.ts`) and `dryGrainLot` (`engine/drying.ts`), accept pound lots whose grain-handling profile is `handling_class: grain` by converting to bushel-equivalents with the catalog `test_weight_lb_per_bu` (60 for dry bean), running the existing drying math, and converting the dried quantity and loss back to pounds. Do not extend this to produce/root classes.
- **Positive regression scenario:** a 2,000 lb dry-bean lot at 20% moisture dries to 15% and its wet-holding clock/value improve; a 5,000 lb corn lot is unchanged.
- **Negative regression scenario:** a pumpkin produce lot still returns `NON_GRAIN_LOT`, and an oilseed pound lot keeps its existing oilseed conversion.

---

## DB-02 — High — The 35 °C drying-air ceiling is not enforced on the live `dry_batch` path

- **Location:** `src/farmbench/tools/registry/storage.ts:897` (`dryingTempC`), `:903` (`planDryerBatch` without crop/temperature options), `:906-911` (`dryingHeatShare`), `:926` (`dryGrainLot(lot, target, rate)`); `src/farmbench/tools/registry/infrastructure.ts:99-107` (`dryingHeatShare` calls generic `heatDamageShare`); `src/farmbench/engine/drying.ts:1467` (`MAX_DRYING_AIR_TEMP_C = 60`), `:1476` (`DRY_BEAN_MAX_DRYING_AIR_TEMP_C = 35`).
- **Claim vs current source:** the crop-aware `cropHeatDamageShare` (35 °C for dry bean) exists, but the tool path computes heat damage with the generic 60 °C helper and never passes `dryingTempC` into `dryGrainLot`, so a 40 °C dryer on wet beans yields no heat damage. The committed acceptance test asserts `MAX_DRYING_AIR_TEMP_C === 35` and damage at 40 °C (`tests/unit/entity-readiness/crops-dry-bean.test.ts:142-166`), contradicting current source.
- **Why it matters:** the advertised dry-bean handling limit is not enforced where the agent acts; seed coats can be "split" for free. The test suite cannot be trusted to detect this while the assertion disagrees with source.
- **Re-verified:** `storage.ts:897-911` (generic `dryingHeatShare`, `planDryerBatch` without options), `:950` (`dryGrainLot(lot, target, rate)` with no air temperature), `:1059` (returns `maxDryingAirTempC: MAX_DRYING_AIR_TEMP_C` = 60 even for beans); `drying.ts:1467` (60), `:1476` (35), `:1482-1486` (`maxDryingAirTempCForCrop`). (source-verified)
- **Fix assessment:** Valid as written, and cheaper than stated: the engine support already exists - `planDryerBatch` accepts `{dryingTempC, cropId}` options (`drying.ts:750-805`), `cropHeatDamageShare` applies the 35 C bean ceiling (`:1530-1551`), and `dryGrainLot` accepts `dryingTempC` and has the bean heat seam (`:500-535`). Only the three call sites in `tools/registry/storage.ts` (plan, heat share, dry call) need wiring, plus the response's `maxDryingAirTempC`. Avoid double-docking: the tool currently applies `heatShare` to value/grade at `:968-981` and `dryGrainLot` would apply its own seam if given the temperature - pass the temperature to only one of them or reconcile the stamps.
- **Exact fix:** pass `dryingTempC` (and `cropId: lot.productId`) into `planDryerBatch` and `dryGrainLot` from `tools/registry/storage.ts`, and replace `dryingHeatShare` with `cropHeatDamageShare(..., lot.productId)`; update `MAX_DRYING_AIR_TEMP_C` references in the test to `DRY_BEAN_MAX_DRYING_AIR_TEMP_C` if the generic ceiling is intentionally 60.
- **Positive regression scenario:** a persisted dryer at 40 °C on an 18% dry-bean lot produces `heat_damaged` grade and a lower value; at 34 °C it does not.
- **Negative regression scenario:** corn at 40 °C remains undamaged (below its 60 °C ceiling).

---

## DB-03 — High — Pound dry-bean lots cannot be stored in a bushel bin

- **Location:** `src/farmbench/tools/registry/storage.ts:1668-1680` and `:1925-1935` (`store_grain`, code `NON_GRAIN_STORAGE_PROFILE`).
- **Claim vs current source:** `store_grain` accepts `unit === 'bu'` grain or pound oilseed lots. Dry bean is `handling_class: grain` with a 60 lb/bu test weight but a pound lot, and it is not an oilseed (`isOilseedWeightLot` is false, `oilseedLbPerBushel` returns undefined). It is therefore rejected.
- **Why it matters:** a `storage_sensitive` crop cannot be put in a prepped, baited, aerated bin, so bin-based silo heating and bin-mixing management are unreachable even though the Night code supports them.
- **Re-verified:** `storage.ts:1919-1936` rejects `lot.unit !== 'bu'` unless the lot is an oilseed pound lot; `dry_bean` is `handling_class: grain` and not an oilseed. (source-verified)
- **Fix assessment:** Valid as written; share the lb->bu bridge helper with DB-01 so the two fixes cannot diverge.
- **Exact fix:** in `store_grain`, convert pound grain lots to bushel-equivalent occupancy with the catalog test weight (mirroring the oilseed bridge) and convert back on readout; keep produce/root classes rejected.
- **Positive regression scenario:** a 60,000 lb dry-bean lot occupies 1,000 bu in a bin, gets aeration/prep multipliers, and bin-mixing risk can be evaluated.
- **Negative regression scenario:** a pumpkin produce lot is still rejected with `NON_GRAIN_STORAGE_PROFILE`, and an oilseed lot keeps its 30 lb/bu bridge.

---

## DB-04 — Medium — No replant trigger for dry bean

- **Location:** `src/farmbench/engine/timing-curves.ts:522-580` (`REPLANT_TRIGGERS`), `:593` (`hasReplantTriggerForCrop`).
- **Claim vs current source:** the prompt expects a replant work order after crusting/stand kill. `REPLANT_TRIGGERS` has corn, soybean, oats, barley, pumpkin, canola, potato and others but no `dry_bean`, so `replantTriggered('dry_bean', …)` is never true and `get_replant_advice` has no target.
- **Why it matters:** a crusted dry-bean stand cannot trigger the replant decision/economics path.
- **Re-verified:** `timing-curves.ts:522-580` has no `dry_bean` key; `:592-594` (`hasReplantTriggerForCrop`). (source-verified)
- **Fix assessment:** Valid as written. Note `replantTriggered` throws `RangeError` for an unknown crop (`:602-605`), so callers must keep guarding with `hasReplantTriggerForCrop` after the entry is added.
- **Exact fix:** add `dry_bean` to `REPLANT_TRIGGERS` using 105,000 seeds/ac × 0.875 = 91,875 target and roughly 60% as the thin-stand threshold, with a deadline inside the Jun 20 window.
- **Positive regression scenario:** a stand at 40,000 plants/ac before the deadline recommends replant.
- **Negative regression scenario:** a healthy 85,000 plants/ac stand does not.

---

## DB-05 — Medium — No flowering-heat rule for dry bean

- **Location:** `src/farmbench/engine/timing-curves.ts:624-694` (`FLOWERING_HEAT_RULES`).
- **Claim vs current source:** the prompt expects `FLOWERING_HEAT_RULES`/`floweringHeatYieldFactor` to model heat at flowering. The table has no `dry_bean` key, so the yield factor is neutral.
- **Why it matters:** a hot bloom has no yield cost for a crop whose pod set is heat-sensitive.
- **Re-verified:** `timing-curves.ts:624-694` has no `dry_bean` key. (source-verified)
- **Fix assessment:** Valid as written. Regression check: `FLOWERING_HEAT_RULES` is shared with the flower grading path, so keep the new entry stage-scoped (`flowering`) and confirm pumpkin/canola untouched.
- **Exact fix:** add a dry-bean rule (e.g. threshold 32 °C, 2–4% per hot day, minimum 2 hot days, stage `flowering`) and a test.
- **Positive regression scenario:** sustained >32 °C at flowering lowers dry-bean yield.
- **Negative regression scenario:** normal bloom temperatures stay neutral, and pumpkin's existing 32 °C rule is unchanged.

---

## DB-06 (Medium -> Low) — No drydown/harvest-moisture forecast in `get_field_status`

- **Severity:** Low (was Medium). A forecast is available through a dedicated observation tool, so the gap is convenience/consistency, not a missing capability.
- **Location:** `src/farmbench/tools/registry/observability.ts:840-870`; `src/farmbench/engine/observe-views.ts:816-855`.
- **Claim vs current source:** the prompt asks for a drydown forecast before booking the combine and for it in `get_field_status`. Frost risk is published; the field-status row has no projected moisture. **Correction:** the original claim that the moisture preview "only exists for stored lots" is wrong - `get_field_harvest_outlook` publishes a per-field predicted harvest moisture from field-resolved weather and the calibrated drydown estimate (`src/farmbench/tools/registry/quotes.ts:1076-1135`; `engine/harvest-moisture.ts:270-315`). What is missing is only its inclusion in `get_field_status`.
- **Why it matters:** the agent must call a second tool instead of reading the primary status row; the decision information exists.
- **Exact fix:** in the `get_field_status` row, add `projectedHarvestMoisturePct` by reusing the same `estimateCalibratedHarvestMoisturePct` inputs as `get_field_harvest_outlook` (do not duplicate the drydown constants), plus days-to-15%.
- **Positive regression scenario:** a wet field projects above 15% in both tools and the agent delays.
- **Negative regression scenario:** a dry field projects at or below 15% and both tools agree.

---

## DB-07 — Low — Elevator channel advertises dry bean but cannot receive it

- **Location:** `src/farmbench/catalog/data/markets/markets.json:30`; `src/farmbench/tools/registry/logistics.ts:963`.
- **Claim vs current source:** the channel lists `dry_bean`, but `haul_load` rejects any non-`bu` lot and dry-bean lots are pounds.
- **Why it matters:** the discovery surface advertises an outlet the logistics path cannot reach.
- **Exact fix:** remove `dry_bean` from the elevator channel, or add a pound-grain receiving path.
- **Positive regression scenario:** channel lists match `haul_load` acceptance.
- **Negative regression scenario:** `sell_spot` and direct channels remain available for dry bean.
- **Re-verified:** `markets.json:30` lists `dry_bean` under `spot_elevator`; `tools/registry/logistics.ts:963-973` rejects non-bu lots for `haul_load`. (source-verified)
- **Fix assessment:** Valid as written. `sell_spot` itself is not bushel-gated (its `bushelOnlyLotBlock` only rejects flower lots, `markets-tool-sell-spot.ts:136-151`), so keep the direct spot sale while fixing the advertised haul path.

---

## Enhancement pass summary

| ID | Disposition | Severity now | Fix assessment |
|---|---|---|---|
| DB-01 | Confirmed | High | Valid; share the lb->bu bridge with DB-03 |
| DB-02 | Confirmed | High | Valid and cheaper than stated: engine helpers already exist; only tool call sites need wiring; avoid double heat-docking |
| DB-03 | Confirmed | High | Valid; share the bridge with DB-01 |
| DB-04 | Confirmed | Medium | Valid; keep `hasReplantTriggerForCrop` guards (unknown id throws) |
| DB-05 | Confirmed | Medium | Valid; stage-scope the new rule |
| DB-06 | Corrected (Medium -> Low; "only stored lots" claim wrong) | Low | Needs improvement; reuse `get_field_harvest_outlook` inputs |
| DB-07 | Confirmed | Low | Valid |

Invalidated: none. Superseded: none. Needs-runtime: the committed `crops-dry-bean.test.ts` DB-02 expectations (`:141-166`) contradict current source; they are a committed artifact and were not run.
