# Findings and fixes

Re-derived on 2026-12-29 from the current tree for
`prompts/environmental-prompts/65-potato-late-blight-wet-canopy-farmer.md`.

Evidence classes: `source-verified` for every code path and `runtime-probed` (seed 1)
for the claims marked `[probe]`. Probe outputs live in `probes/`.

## Severity-ranked findings

### 1. [High] Zoned fields (the default farm) never persist blight pressure or expose wet-canopy reads

- **Where:** `src/farmbench/engine/agronomy.ts#createAgronomySystem` (zone branch
  lines 2286-2351, field `cropQuality` write at 1605);
  `src/farmbench/tools/registry/observability.ts#get_field_status` (lines 724-725,
  1159-1166) and `#get_zone_detail` (lines 1268-1530);
  `src/farmbench/engine/observe-views.ts#fieldObservationView` (lines 5351-5405,
  5968-5974).
- **Why it matters:** `createRun` starts `F-001` with `zones: 2`; `plant_field`
  writes the stand onto zones only. In the zone branch `zoneBlight` is computed from
  `potatoBlightPressure` (2288-2295) but only feeds that tick's `pestQuality`. The
  whole-field write at 1605 is gated on `field.cropStand`, which is undefined on a
  zoned field.
- **Evidence:** `[probe]` `probe-orientation-pressure.seed1.out` — zoned arm:
  `persistedCropQuality: null`, `get_field_status.blightPressure: null`,
  `leafWetnessHours: null`, `infectionPressure: null`, `get_observation.cureForecast:
  null`; whole-field arm: `0.8875`, `24`, `0.8667`, `sample`.
- **Fix:**
  - After the zone advance, persist the max zone pressure onto the field:
    `field.cropQuality = { cropId: 'potato', blightPressure: max(zoneBlight) }`
    in `agronomy.ts` zone branch.
  - In `observability.ts`, add `leafWetnessHours`, `infectionPressure`,
    `blightPressure` to zone rows and `get_zone_detail`.
  - In `observe-views.ts#fieldObservationView`, compute `cureForecast` from the
    acreage-weighted zone stand when `field.cropStand` is undefined.

### 2. [High] Zoned harvest settlement has no potato branch, so a protectant spray does nothing

- **Where:** `src/farmbench/engine/crop-zone-commit.ts#settleZonedHarvest`
  (lines 395-700; disease chain at 540-650 has wheat/barley, dry bean/sunflower,
  corn/soybean but no potato).
- **Why it matters:** the default potato field is zoned. `settleZonedHarvest` never
  calls `potatoBlightProtectantWindow` or `potatoBlightTimingAdjustment`, so
  `sprayedProtectant` is always false and `diseaseValueFactor` stays 1. This is the
  prompt's exact intervention and it is dead on the default farm.
- **Evidence:** `[probe]` `probe-intervention.seed1.out` —
  `zonedHarvestSettlement.withSpray` and `.withoutSpray` both have
  `sprayedProtectant: false`, `diseasePressure: 0`, `valueFactor: 0.7785972`,
  `sprayChangesZonedValueFactor: false`; the whole-field timing adjustment at the
  same pressure is `{ valueFactor: 0.92, grade: "US No. 2" }`.
- **Fix:** add the potato branch in `settleZonedHarvest` mirroring
  `crop-completion-harvest.ts:1234-1255`, using the zone stand's blight pressure
  (finding 1) and `completedHarvestSprays`, and fold the result into
  `diseaseValueFactor` / `diseaseGrade`.

### 3. [Medium-High] A fungicide never changes persisted blight pressure

- **Where:** `src/farmbench/engine/crop-quality.ts#potatoBlightPressure` (line 87)
  and its callers `agronomy.ts:1578`, `2289`; `potatoBlightQuality` applied
  unconditionally at `agronomy.ts:1793` and `2291`.
- **Why it matters:** the helper signature has no spray input, and the sprayed
  pressure is recomputed from weather + rotation every Night. A spray only reduces
  the generic `infectionPressure` (`crop-zones.ts:2077-2095`, 0.3× for 21 days), so
  the daily blight quality tax is unchanged all season. Only the whole-field harvest
  timing factor pays.
- **Evidence:** `[probe]` `probe-intervention.seed1.out` — `sprayHeadToHead`:
  `persistedBlightPressure` is `0.8875` for `none`, `in-window` and `late`, while
  `standInfectionPressure` drops `0.8667 → 0.26` only for the in-window spray.
- **Fix:** multiply the moisture term in `potatoBlightPressure` by a treatment
  suppression (e.g. `recentFungicide ? 0.3 : 1` from `sprayControlRecently`) or
  persist a treated-pressure field. Keep the timing adjustment separate so a late
  spray still fails to protect.

### 4. [Medium] No resistant potato variety exists

- **Where:** `src/farmbench/catalog/data/varieties/varieties.json` (only
  `potato_russet_standard`, line 45-53) and `crop-quality.ts#potatoBlightPressure`
  (no variety input); `crop-completion.ts#resolveVarietyTraits` (line 417) only
  scales generic pest sensitivity at planting (line 1080).
- **Why it matters:** the prompt offers "spray or resistant variety" as
  interventions; a variety choice cannot reduce blight pressure.
- **Fix:** either add potato variety rows (e.g. a late-blight-resistant variety) and
  accept a `varietyResistance` input in `potatoBlightPressure`, or drop the resistant
  variety claim for this lens.

### 5. [Medium] Sale refusal uses an unregistered code and a non-existent enabling tool

- **Where:** `src/farmbench/engine/market-sale-paths.ts#noContractRefusal`
  (lines 111-118: `NO_CONTRACT_CODE` and `enablingTool: 'sign_forward_contract'`);
  `src/farmbench/engine/timing-curves.ts#CONTRACT_SALE_STRICT_CROPS` (lines 1069-1071);
  `src/farmbench/tools/tool-codes.ts` (no `NO_CONTRACT` entry).
- **Why it matters:** potato is a strict contract crop, so the first `sell_spot` or
  `sell_direct` attempt fails with an unregistered code that the dispatcher turns
  into `HARNESS_ERROR`; the hint names `sign_forward_contract`, which is not
  registered (`sign_marketing_contract` is, `markets.ts:862`).
- **Evidence:** `[probe]` `probe-quality-profit.seed1.out` shows `sell_spot` /
  `sell_direct` returning
  `"tool sell_direct returned unregistered result code NO_CONTRACT"` before the
  contract is signed, and `OK` after `sign_marketing_contract`.
- **Fix:** register `NO_CONTRACT`, `UNSELLABLE_CROP` and `CROP_QUALITY_REFUSED` in
  `tool-codes.ts`; change `noContractRefusal.enablingTool` to
  `'sign_marketing_contract'`.

### 6. [Low] Direct root sales mislabel the sale unit as bushels

- **Where:** `src/farmbench/tools/registry/market-channels.ts#sell_direct`
  (`channelUnit` / `saleUnit` from `channelSaleUnit`), `direct_local` has no
  `unit_by_crop.potato` in `catalog/data/markets/markets.json`.
- **Why it matters:** a `cwt` potato lot sells with `channelUnit: "bu"`,
  `saleUnit: "bu"` in the sale envelope even though `quantity` is cwt and the price
  is per cwt.
- **Evidence:** `[probe]` `probe-quality-profit.seed1.out` — sale data has
  `quantity: 10560`, `channelUnit: "bu"`, `saleUnit: "bu"`, `priceCentsPerUnit: 460`.
- **Fix:** derive the channel sale unit from the lot unit when the channel does not
  declare `capacity_unit` / `unit_by_crop`, or add `potato: "cwt"` to
  `direct_local` / `direct_csa`.

### 7. [Low] Pest forecast and threshold alerts skip zoned fields

- **Where:** `src/farmbench/engine/observe-alerts.ts#pestForecastAlerts` (2445) and
  `src/farmbench/engine/pests.ts#pestObservationAlerts` (749) iterate
  `field.cropStand`; the spray-window alert at `observe-alerts.ts:1695-1715` falls
  back to the absent stand pressure.
- **Why it matters:** the default zoned farm gets no early blight warning before
  the treatment window.
- **Fix:** iterate the owning zone stands when `field.cropStand` is undefined and
  write per-zone alert ids.

### 8. [Info] Cure grade masks the timing grade at high pressure

- **Where:** `crop-quality.ts#potatoCureOutcome` (blight ≥ 0.55 → `sample`, line 206)
  vs `potatoBlightTimingAdjustment` (in-window `US No. 2` above 0.6).
- **Why it matters:** at high pressure the "timing adjustment reaches grade" claim is
  false; only the value factor changes. This is a calibration/documentation choice,
  not a wiring break.

## Notes

- Prior static-only report contents were replaced; this run re-derives findings from
  the current tree and adds fixed-seed runtime evidence.
- Scope: only the potato late-blight wet-canopy lens was audited; no weather, physics
  or scoring constants were changed.

## Implementation status

Implemented and verified against the current tree. Targeted regression suite:
`tests/unit/engine/potato-late-blight-zoned.test.ts` (5 tests).

| # | Severity | Status | Files / symbols | Targeted evidence |
|---|---|---|---|---|
| 1 | High | Implemented and verified | `src/farmbench/engine/agronomy.ts#createAgronomySystem` (zone branch persists max zone blight to `field.cropQuality`, writes zone telemetry), `src/farmbench/engine/phenology.ts#CropStand.blightPressure`, `src/farmbench/engine/crop-zones.ts#CropStandTelemetry`, `src/farmbench/tools/registry/observability.ts#get_field_status`, `#get_zone_detail` | `probe-orientation-pressure.seed1.ts`: zoned arm `persistedCropQuality.blightPressure = 0.6775`, `get_field_status` returns `blightPressure 0.6775`, `leafWetnessHours 24`, `infectionPressure 0.8667`, zone row carries all three, `get_observation.cureForecast = sample` |
| 2 | High | Implemented and verified | `src/farmbench/engine/crop-zone-commit.ts#settleZonedHarvest` (potato branch + authored zone pressure into `harvestQualityOverlay`) | `bun test tests/unit/engine/potato-late-blight-zoned.test.ts`: zoned potato settlement `sprayedProtectant true`, `diseasePressure 0.8`, protected `valueFactor >` unprotected |
| 3 | Medium-High | Implemented and verified | `src/farmbench/engine/crop-quality.ts#potatoBlightPressure` (`recentFungicide` 0.3x weather suppression, `varietyResistance`); `src/farmbench/engine/agronomy.ts` passes `sprayControlRecently(..., 'disease')` for whole-field and zone stands | `probe-intervention.seed1.ts`: persisted blight `0.6775` (none) → `0.31525` (in-window) → `0.6775` (late); targeted test asserts 0.75 → 0.225 |
| 4 | Medium | Implemented and verified | `src/farmbench/catalog/data/varieties/varieties.json` + `src/farmbench/engine/varieties.ts` (`potato_russet_standard`, `potato_blight_resistant` 85%); `agronomy.ts` threads resolved variety resistance into `potatoBlightPressure` | targeted test: resistant variety discoverable in catalog and engine; 0.85 resistance lowers pressure to 0.5925 vs 0.75 baseline |
| 5 | Medium | Implemented and verified | `src/farmbench/tools/tool-codes.ts` (`NO_CONTRACT`, `UNSELLABLE_CROP` registered as domain rejections); `src/farmbench/engine/market-sale-paths.ts#noContractRefusal`; `src/farmbench/tools/registry/observability.ts` (`sign_marketing_contract`) | targeted test: codes known, `contractSaleRefusal` returns `NO_CONTRACT` with `enablingTool: sign_marketing_contract`; `probe-quality-profit.seed1.ts` completes the contract + sale path |
| 6 | Low | Implemented and verified | `src/farmbench/catalog/data/markets/markets.json` (`direct_local`, `direct_csa`, `food_hub` declare `potato: "cwt"` and `pumpkin: "lb"`) | `probe-quality-profit.seed1.ts`: sale reports `channelUnit: cwt`, `saleUnit: cwt`, `counterKey: direct_local:potato:cwt:0:240`; targeted test asserts `channelSaleUnit` |
| 7 | Low | Implemented and verified | `src/farmbench/engine/observe-alerts.ts#pestForecastAlerts` and crop-alert representative stand; `src/farmbench/engine/pests.ts#pestObservationAlerts` iterate zone stands with per-zone ids | targeted test: zoned threshold alert id contains `:Z-01:`; next-day forecast alert `pest:forecast:F-001:Z-01:potato_late_blight` |
| 8 | Info | Implemented and verified | `lat.md/crop-operations.md`, `lat.md/crops.md` document that cure grade forces `sample` at blight ≥ 0.55 so the timing adjustment protects value (not grade) above that threshold | source-verified documentation update |
