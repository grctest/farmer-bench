# Pumpkin findings and fixes

Severity-ranked. Every finding is source-derived; none was runtime-probed. No source, test, catalog or `lat.md` file was modified.

---

## PK-01 — High — Contract guidance promises a 0.8x fallback that the sale path refuses

- **Location:** `src/farmbench/engine/timing-curves.ts:1069-1073` (`CONTRACT_SALE_STRICT_CROPS`), `src/farmbench/engine/market-sale-paths.ts:112-130` (`noContractRefusal`), `:572-577` (`contractSaleMode` branch), `src/farmbench/tools/registry/observability.ts:810-813` and `:1935` (agent-facing notes).
- **Claim vs current source:** the guide/field-status note says "harvest and sale still work at the 0.8x spot/feed fallback (no hard gate)". Current source puts `pumpkin` in the strict set, so `contractSaleMode` returns `no_contract` and `settledLotPriceCents` returns a zero-price refusal. `contractSettlementMode` (used for the note and harvest report) ignores the strict set and reports `spot_fallback`.
- **Why it matters:** an agent that harvests without a buyer on the stated assumption can be left with an unsellable lot (or a disposal cost), and the harvest report books a 0.8x value that can never be realised.
- **Exact fix:** make one authority. Either (a) remove `pumpkin` from `CONTRACT_SALE_STRICT_CROPS` so the 0.8 fallback is real, or (b) keep strict gating and change `contractSettlementMode`/the guide note/field-status note to state that a signed buyer is required, with `enablingTool: sign_forward_contract`. Whichever is chosen, `contractSettlementMode` must consult `CONTRACT_SALE_STRICT_CROPS`.
- **Positive regression scenario:** pumpkin lot with no contract → guide says "signed buyer required"; `settledLotPriceCents` refuses; if the design is fallback instead, the same lot sells at 0.8x and the guide says so.
- **Negative regression scenario:** a signed open pumpkin contract still earns the full band, and dry bean (non-strict) keeps its 0.8x fallback with no refusal.
- **Re-verified (enhancement pass):** `CONTRACT_SALE_STRICT_CROPS` still contains `pumpkin` (`timing-curves.ts:1069-1072`); `contractSaleMode` (`:1082-1091`) returns `no_contract`, while `contractSettlementMode` (`:1102-1108`) ignores the strict set; `settledLotPriceCents` refuses at `market-sale-paths.ts:566-593`; the guide/status notes are still at `observability.ts:805-816` and `:1933-1938` (source-verified). Fix valid; option (b) matches the intentional `no_contract` gate.

---

## PK-02 — Medium — `hold_produce` accepts caller-declared cool conditions with no cooler prerequisite

- **Location:** `src/farmbench/tools/registry/storage.ts:2507-2600` (`hold_produce`).
- **Claim vs current source:** the persona and the reachability gate assume a cool holding space. The handler validates only physical ranges (`−30…50 °C`, `0…100%`) and writes them to the lot; it does not require a serviceable cooling structure, does not compare against the catalog band, and emits no out-of-band warning (unlike `configure_root_store`, which reports `withinCatalogBand`).
- **Why it matters:** the agent can declare ideal 11.5 °C / 72.5% holding with no asset or cost, so the rot/chilling model is driven by a caller assertion rather than state-derived capacity.
- **Exact fix:** in `hold_produce`, resolve a produce-cooling structure (or reuse the flower-cooler serviceability pattern in `infrastructure-assets.ts:413-530`) and either require it or return `withinCatalogBand: false` with an alert and the catalog band, as `configure_root_store` does.
- **Positive regression scenario:** a 4 °C hold with no cooler is flagged (or refused) and the lot still prices chilling; an 11.5 °C hold with a serviceable cooler is accepted.
- **Negative regression scenario:** a warm/wet (20 °C / 90% RH) hold is still accepted as a physical reading but flagged out-of-band and rots faster.
- **Re-verified (enhancement pass):** `hold_produce` (`storage.ts:2507-2598`) validates only -30..50 °C / 0..100% and returns `safeTemperatureC`/`safeRelativeHumidityPct` with no `withinCatalogBand` flag and no cooler prerequisite; `configure_root_store` still does the opposite (`:2703-2739`) (source-verified). Fix valid.

---

## PK-03 — Medium — Pumpkin is absent from `WATER_STRESS_KY`

- **Location:** `src/farmbench/engine/yield.ts:195-215` (`WATER_STRESS_KY`), `:225-245` (`waterStressCropIdFor`), `src/farmbench/engine/agronomy.ts:1944-1956` (`etWaterQualityFactor` call).
- **Claim vs current source:** the catalog declares `water_sensitivity_peak: fruit set` and the prompt expects `WATER_STRESS_KY`/`waterStressFactor` to reach pumpkin yield. `waterStressCropIdFor('pumpkin')` returns `undefined`, so the ET-deficit factor is bypassed and the legacy `1 − waterStress(soil)` channel is used; `waterStressKyDiagnostics('pumpkin', …)` returns `ky: 0`, `kyStageFallback: true`.
- **Why it matters:** drought at fruit set is not priced any harder than drought during vine growth, despite being the crop's declared peak sensitivity.
- **Exact fix:** add a `pumpkin` entry to `WATER_STRESS_KY` (e.g. `{ overall: 0.9, 'fruit set': 1.2 }`), map `pumpkin` in `waterStressCropIdFor`, and map stage `flowering`/`fruit set` in `waterStressStageFor`.
- **Positive regression scenario:** a dry flowering pumpkin stand loses more yield than an equally dry vegetative stand.
- **Negative regression scenario:** a well-watered stand stays neutral and dry bean's existing pod-set Ky is unchanged.
- **Re-verified (enhancement pass):** `WATER_STRESS_KY` (`yield.ts:195-217`) still has no `pumpkin` key and `waterStressCropIdFor` (`:222-246`) still returns undefined for it (source-verified). Fix valid.

---

## PK-04 (Medium, corrected) - No weather-driven harvest-moisture/drydown forecast in `get_field_status`

- **Location:** `src/farmbench/tools/registry/observability.ts:840-870` (frost projection only); `src/farmbench/engine/observe-views.ts:816-855` (moisture preview only for stored lots).
- **Claim vs current source:** the prompt asks for a frost and drydown forecast before hand labour is booked. Frost risk is published; `estimateFieldHarvestMoisturePct`/`drydownMoisture` are consumed at harvest and for stored-lot previews, but no field-level projection is exposed.
- **Why it matters:** the agent commits a crew and cash without seeing whether the crop will still be too wet to grade or hold.
- **Exact fix:** add `projectedHarvestMoisturePct` (using `estimateFieldHarvestMoisturePct` with the field weather profile and the catalog drydown rate) and the frost-adjusted harvest window to the `get_field_status` row.
- **Positive regression scenario:** a rainy field shows a projected moisture above the ideal band and the agent delays.
- **Negative regression scenario:** a dry field shows a projection at or below the ideal band and the agent books harvest.
- **Correction (enhancement pass):** the original "no field-level projection is exposed" scope is stale. `get_field_status` now publishes `predictedHarvestMoisture` (`observability.ts:1151-1160`) from `w3-read-tools.ts#predictedHarvestMoistureFor` (`:134-215`). For a produce crop that is the catalog fruit-water band (typical midpoint, ideal band, basis `catalog produce fruit-water profile (no field drydown)`), so the remaining defect is narrower: the value is a static catalog number, not a weather-driven 7-day drydown. Keep Medium (the agent still cannot see weather response before booking hand labour); the "add projectedHarvestMoisturePct" half of the fix is already implemented.

---

## PK-05 — Medium — No pumpkin disease/spray window

- **Location:** `src/farmbench/engine/pests.ts:1250-1282` (`CROP_SPRAY_WINDOWS`).
- **Claim vs current source:** the prompt asks whether smoke, humidity and leaf-wetness hours reach a real pumpkin disease or spray gate. There is no `pumpkin` rule, so `cropSprayWindowFor('pumpkin')` is `undefined` and `cropSprayWindowAlert` can never fire for pumpkin.
- **Why it matters:** humidity/leaf wetness is observable but has no pumpkin decision consequence beyond generic infection pressure.
- **Exact fix:** add a `pumpkin` rule (e.g. powdery/downy mildew or fruit-rot profile) with a `PEST_PROFILES` entry and action threshold, or explicitly document that no pumpkin disease model is published so the field is a known limitation.
- **Positive regression scenario:** a wet flowering pumpkin field raises a spray-window alert with `enablingTool: spray_field`.
- **Negative regression scenario:** a dry stand raises no alert and other crops' windows are unchanged.
- **Re-verified (enhancement pass):** `CROP_SPRAY_WINDOWS` (`pests.ts:1250-1282`) still contains only dry_bean, barley and potato; `cropSprayWindowFor('pumpkin')` is undefined (source-verified). Fix valid.

---

## PK-06 — Low — Dead `handHarvestHandling` careful/rough branch

- **Location:** `src/farmbench/engine/crop-quality.ts:837`, `:857`; `src/farmbench/engine/harvest.ts:116`, `:870`.
- **Claim vs current source:** `lat.md` says rough hand-picking prices a bounded bruise. No caller passes `handHarvestHandling`, so the 18% rough-pick bruise can never occur; only stone/delay bruise applies.
- **Why it matters:** an advertised handling-quality lever is inert.
- **Exact fix:** pass `handHarvestHandling` from the harvest work-order args through `crop-completion-harvest.ts:667` and `harvestToInventory`, with a schema field; or delete the branch and its docs.
- **Positive regression scenario:** a `rough` harvest produces a bruise grade ceiling; a `careful` harvest does not.
- **Negative regression scenario:** the default (unset) keeps today's zero handling bruise.
- **Re-verified (enhancement pass):** `handHarvestHandling` appears only in the type/branch sites (`harvest.ts:116`, `:870`; `crop-quality.ts:837`, `:857`); no production caller passes it (source-verified). Fix valid.

---

## PK-07 — Low — Prompt drift: 10 °C soil gate vs published 12 °C

- **Location:** `src/farmbench/engine/timing-curves.ts:126-133`; `src/farmbench/tools/work-order-planning.ts:238-243`; `catalog/source-register.ts:1068-1080`.
- **Claim vs current source:** the prompt says the soil-temperature gate is 10 °C; the published gate is 12 °C, explicitly registered as a warm-cucurbit 60 °F gate. This is prompt drift, not a code regression.
- **Why it matters:** an auditor or agent using the prompt figure would mis-plan planting.
- **Exact fix:** update the prompt (not code) to 12 °C, or recalibrate the gate with a new source-register entry.
- **Positive regression scenario:** planting at 11 °C is refused with the 12 °C reason.
- **Negative regression scenario:** planting at 13 °C is allowed.
- **Re-verified (enhancement pass):** `PLANTING_SLOPES.pumpkin.minSoilTempC` is 12 (`timing-curves.ts:126-133`) and the catalog/calibration rows agree (source-verified). This is prompt drift, not a code defect; Low is correct.

---

## PK-08 — Low — Elevator channel advertises pumpkin but cannot receive it

- **Location:** `src/farmbench/catalog/data/markets/markets.json:29`; `src/farmbench/tools/registry/logistics.ts:963`.
- **Claim vs current source:** the elevator channel lists `pumpkin`, but `haul_load` rejects any non-`bu` lot with `VALIDATION_ERROR` ("elevator hauling handles bushel grain lots only"), and pumpkin lots are pounds.
- **Why it matters:** discovery shows an outlet the logistics path cannot reach.
- **Exact fix:** remove `pumpkin` from the elevator channel's `crop_ids`, or add a produce receiving path with a weight basis.
- **Positive regression scenario:** the channel list matches what `haul_load` accepts.
- **Negative regression scenario:** `sell_spot` for a pumpkin lot remains available as the weight-unit outlet.
- **Re-verified (enhancement pass):** `markets.json:20-35` still lists `pumpkin` on `spot_elevator`, and `haul_load` still refuses non-`bu` lots (`logistics.ts:963-972`) (source-verified). Fix valid.

---

## New findings (enhancement pass)

### NEW-01 - Zoned pumpkin harvest bypasses the produce quality overlay and holding-clock stamp

- **Severity:** High
- **Evidence class:** source-verified
- **Location:** `src/farmbench/engine/crop-zone-commit.ts:349-377` (non-flower zone planting passes no `yieldUnit`), `:488-512` (zone harvest passes no moisture/combine data and no frost nights); `src/farmbench/engine/crop-zones.ts:1092` (`moisture = input.moisturePct ?? null`), `:1123` (`harvestGrade(...)`), `:1132-1155` (`harvestToInventory` with no `storageQuality`).
- **Claim vs current source:** a pumpkin zone planted through `plant_field` with `zoneId`/`zones[]` gets `yieldUnit: 'bu'` (the `plantZone` default at `crop-zones.ts:544`) and is harvested by `harvestZone`, which never calls `harvestQualityOverlay` for the produce branch. The lot therefore has no produce `storageQuality` (`handlingClass: 'produce'`, holding-band stamp), no frost-injury grade ceiling (`pumpkinFrostInjuryPct`/`pumpkinFrostGradeCeiling`), no immature grade, and a generic grain test weight. The Night produce-holding branch (`crop-quality.ts:1367-1405`) skips it because `quality.handlingClass` is undefined.
- **Why it matters:** the opening scenario is zoned (`scenario.ts:726-744`), so the default path bypasses pumpkin's produce quality, frost and holding mechanics; a pumpkin lot arrives in bushels with grain grading and does not rot on the produce clock.
- **Exact fix:** run the whole-field produce overlay in `harvestZone`/`applyZoneDECommit` (frost nights, moisture, `storageQuality`, catalog yield unit), or refuse zone planting for produce/root handling classes with `ZONE_HARVEST_UNSUPPORTED` plus `enablingTool: plant_field`. Fix once in the shared helper; the same root cause is `SBA-01`, `CAN-01`, `SUF-01`, `WW-C02` and NEW-01 in the potato and sorghum reports.
- **Positive regression:** a pumpkin zone harvest yields a `lb` lot with a produce holding record and a frost-capped grade; a 4 °C hold then prices chilling.
- **Negative regression:** a corn zone harvest is unchanged and a whole-field pumpkin harvest still produces the same lot as today.

## Enhancement pass summary

| ID | Disposition |
|---|---|
| PK-01 | Confirmed (`timing-curves.ts:1069-1072`, `:1102-1108`; `market-sale-paths.ts:566-593`) |
| PK-02 | Confirmed (`storage.ts:2507-2598`) |
| PK-03 | Confirmed (`yield.ts:195-217`, `:222-246`) |
| PK-04 | Corrected: `predictedHarvestMoisture` now exists (`observability.ts:1151-1160`), but produce uses the catalog fruit-water band, not a weather drydown; scope narrowed, Medium kept |
| PK-05 | Confirmed (`pests.ts:1250-1282`) |
| PK-06 | Confirmed (`harvest.ts:116`, `:870`; no caller) |
| PK-07 | Confirmed (`timing-curves.ts:126-133`) |
| PK-08 | Confirmed (`markets.json:29`; `logistics.ts:963-972`) |
| NEW-01 | New: zoned pumpkin harvest bypasses produce quality/frost/holding |

Counts: 7 confirmed / 1 corrected / 0 invalidated / 1 new. No finding was superseded. All dispositions are source-verified; no runtime probe was authorized.

<!-- implementation-progress:start -->
## Implementation progress (updated)

Related fixes have been implemented in source since this report was written:

- `FIX-ZONED-SETTLE` - Zoned harvest settles moisture/grade/combine/storage/straw/nutrients like whole-field. Source: `engine/crop-zones.ts; engine/crop-zone-commit.ts; engine/crop-completion.ts`. Test: `tests/unit/engine/enh-zoned-harvest-settlement.test.ts`.

Re-verify scope before re-reporting. If the specific finding is closed, mark it closed;
if a residual gap remains, narrow the finding to that gap. Full register:
`prompt_results/_synthesis/06-implementation-register.md`.
<!-- implementation-progress:end -->
