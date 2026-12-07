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

---

## PK-02 — Medium — `hold_produce` accepts caller-declared cool conditions with no cooler prerequisite

- **Location:** `src/farmbench/tools/registry/storage.ts:2507-2600` (`hold_produce`).
- **Claim vs current source:** the persona and the reachability gate assume a cool holding space. The handler validates only physical ranges (`−30…50 °C`, `0…100%`) and writes them to the lot; it does not require a serviceable cooling structure, does not compare against the catalog band, and emits no out-of-band warning (unlike `configure_root_store`, which reports `withinCatalogBand`).
- **Why it matters:** the agent can declare ideal 11.5 °C / 72.5% holding with no asset or cost, so the rot/chilling model is driven by a caller assertion rather than state-derived capacity.
- **Exact fix:** in `hold_produce`, resolve a produce-cooling structure (or reuse the flower-cooler serviceability pattern in `infrastructure-assets.ts:413-530`) and either require it or return `withinCatalogBand: false` with an alert and the catalog band, as `configure_root_store` does.
- **Positive regression scenario:** a 4 °C hold with no cooler is flagged (or refused) and the lot still prices chilling; an 11.5 °C hold with a serviceable cooler is accepted.
- **Negative regression scenario:** a warm/wet (20 °C / 90% RH) hold is still accepted as a physical reading but flagged out-of-band and rots faster.

---

## PK-03 — Medium — Pumpkin is absent from `WATER_STRESS_KY`

- **Location:** `src/farmbench/engine/yield.ts:195-215` (`WATER_STRESS_KY`), `:225-245` (`waterStressCropIdFor`), `src/farmbench/engine/agronomy.ts:1944-1956` (`etWaterQualityFactor` call).
- **Claim vs current source:** the catalog declares `water_sensitivity_peak: fruit set` and the prompt expects `WATER_STRESS_KY`/`waterStressFactor` to reach pumpkin yield. `waterStressCropIdFor('pumpkin')` returns `undefined`, so the ET-deficit factor is bypassed and the legacy `1 − waterStress(soil)` channel is used; `waterStressKyDiagnostics('pumpkin', …)` returns `ky: 0`, `kyStageFallback: true`.
- **Why it matters:** drought at fruit set is not priced any harder than drought during vine growth, despite being the crop's declared peak sensitivity.
- **Exact fix:** add a `pumpkin` entry to `WATER_STRESS_KY` (e.g. `{ overall: 0.9, 'fruit set': 1.2 }`), map `pumpkin` in `waterStressCropIdFor`, and map stage `flowering`/`fruit set` in `waterStressStageFor`.
- **Positive regression scenario:** a dry flowering pumpkin stand loses more yield than an equally dry vegetative stand.
- **Negative regression scenario:** a well-watered stand stays neutral and dry bean's existing pod-set Ky is unchanged.

---

## PK-04 — Medium — No harvest-moisture/drydown forecast in `get_field_status`

- **Location:** `src/farmbench/tools/registry/observability.ts:840-870` (frost projection only); `src/farmbench/engine/observe-views.ts:816-855` (moisture preview only for stored lots).
- **Claim vs current source:** the prompt asks for a frost and drydown forecast before hand labour is booked. Frost risk is published; `estimateFieldHarvestMoisturePct`/`drydownMoisture` are consumed at harvest and for stored-lot previews, but no field-level projection is exposed.
- **Why it matters:** the agent commits a crew and cash without seeing whether the crop will still be too wet to grade or hold.
- **Exact fix:** add `projectedHarvestMoisturePct` (using `estimateFieldHarvestMoisturePct` with the field weather profile and the catalog drydown rate) and the frost-adjusted harvest window to the `get_field_status` row.
- **Positive regression scenario:** a rainy field shows a projected moisture above the ideal band and the agent delays.
- **Negative regression scenario:** a dry field shows a projection at or below the ideal band and the agent books harvest.

---

## PK-05 — Medium — No pumpkin disease/spray window

- **Location:** `src/farmbench/engine/pests.ts:1250-1282` (`CROP_SPRAY_WINDOWS`).
- **Claim vs current source:** the prompt asks whether smoke, humidity and leaf-wetness hours reach a real pumpkin disease or spray gate. There is no `pumpkin` rule, so `cropSprayWindowFor('pumpkin')` is `undefined` and `cropSprayWindowAlert` can never fire for pumpkin.
- **Why it matters:** humidity/leaf wetness is observable but has no pumpkin decision consequence beyond generic infection pressure.
- **Exact fix:** add a `pumpkin` rule (e.g. powdery/downy mildew or fruit-rot profile) with a `PEST_PROFILES` entry and action threshold, or explicitly document that no pumpkin disease model is published so the field is a known limitation.
- **Positive regression scenario:** a wet flowering pumpkin field raises a spray-window alert with `enablingTool: spray_field`.
- **Negative regression scenario:** a dry stand raises no alert and other crops' windows are unchanged.

---

## PK-06 — Low — Dead `handHarvestHandling` careful/rough branch

- **Location:** `src/farmbench/engine/crop-quality.ts:837`, `:857`; `src/farmbench/engine/harvest.ts:116`, `:870`.
- **Claim vs current source:** `lat.md` says rough hand-picking prices a bounded bruise. No caller passes `handHarvestHandling`, so the 18% rough-pick bruise can never occur; only stone/delay bruise applies.
- **Why it matters:** an advertised handling-quality lever is inert.
- **Exact fix:** pass `handHarvestHandling` from the harvest work-order args through `crop-completion-harvest.ts:667` and `harvestToInventory`, with a schema field; or delete the branch and its docs.
- **Positive regression scenario:** a `rough` harvest produces a bruise grade ceiling; a `careful` harvest does not.
- **Negative regression scenario:** the default (unset) keeps today's zero handling bruise.

---

## PK-07 — Low — Prompt drift: 10 °C soil gate vs published 12 °C

- **Location:** `src/farmbench/engine/timing-curves.ts:126-133`; `src/farmbench/tools/work-order-planning.ts:238-243`; `catalog/source-register.ts:1068-1080`.
- **Claim vs current source:** the prompt says the soil-temperature gate is 10 °C; the published gate is 12 °C, explicitly registered as a warm-cucurbit 60 °F gate. This is prompt drift, not a code regression.
- **Why it matters:** an auditor or agent using the prompt figure would mis-plan planting.
- **Exact fix:** update the prompt (not code) to 12 °C, or recalibrate the gate with a new source-register entry.
- **Positive regression scenario:** planting at 11 °C is refused with the 12 °C reason.
- **Negative regression scenario:** planting at 13 °C is allowed.

---

## PK-08 — Low — Elevator channel advertises pumpkin but cannot receive it

- **Location:** `src/farmbench/catalog/data/markets/markets.json:29`; `src/farmbench/tools/registry/logistics.ts:963`.
- **Claim vs current source:** the elevator channel lists `pumpkin`, but `haul_load` rejects any non-`bu` lot with `VALIDATION_ERROR` ("elevator hauling handles bushel grain lots only"), and pumpkin lots are pounds.
- **Why it matters:** discovery shows an outlet the logistics path cannot reach.
- **Exact fix:** remove `pumpkin` from the elevator channel's `crop_ids`, or add a produce receiving path with a weight basis.
- **Positive regression scenario:** the channel list matches what `haul_load` accepts.
- **Negative regression scenario:** `sell_spot` for a pumpkin lot remains available as the weight-unit outlet.
