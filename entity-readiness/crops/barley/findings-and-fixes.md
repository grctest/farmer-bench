# Findings and fixes — barley entity audit

Ranking: **Critical** = core-loop blocker / state corruption / harness crash / money mint; **High** = advertised capability dead, materially misleading, economically exploitable, or major compliance gap; **Medium** = partial mechanic, hidden state, or material agent friction; **Low** = localized schema/document/helper drift.

Counts: Critical 0, High 3, Medium 6, Low 4 (13 total). All are `source-verified` unless labeled otherwise. None were runtime-probed.

---

## B-01 — High — Split nitrogen overwrites the protein input, so best-practice split N is undercounted

**Evidence.** `src/farmbench/engine/crop-operations.ts:263-280` constructs a fresh `proteinInputs` object on **every** nitrogen work-order completion and writes it to the field (`:293`). The object stores only that pass's `nitrogenRateLbAc`, `nitrogenTiming` and a recomputed `proteinPct`; it does not sum prior passes. `src/farmbench/engine/crop-completion.ts:967-988` reads that single record at harvest and calls `barleyProteinPctFromNitrogen` on it (or uses `proteinPct` directly), then `maltingBarleyQuality`. `field.proteinInputs` is typed at `src/farmbench/engine/state/field-state.ts:157`. Consequence: a recommended split program (e.g. 40 lb pre-plant + 40 lb side-dress) is scored as if only the last 40 lb were applied; a single 80 lb pass is scored as 80 lb. The agent optimizing for the 9–12.5% malting band is penalized for the correct practice and can hide an overshoot by splitting it.

**Fix.** In `applyFertilizeWorkOrder` (`src/farmbench/engine/crop-operations.ts:263`), accumulate onto `field.proteinInputs`: keep a running `nitrogenRateLbAc` total, store per-pass timing (e.g. `passes: [{rateLbAc, timing}]`), and compute `proteinPct` from the summed timing-weighted N, not from the last pass. Update the harvest read at `src/farmbench/engine/crop-completion.ts:967-988` to consume the accumulated value, and the `ProteinInputState` type at `src/farmbench/engine/state/field-state.ts:157` with matching bounds in `src/farmbench/engine/state/invariants-foundation.ts:109-117`.

- **Positive regression:** two 40 lb N passes on one barley field (pre-plant + side-dress) produce the same persisted `proteinPct` and the same harvested grade as one 80 lb pass at equivalent timing.
- **Negative regression:** a cumulative 160 lb N program, whether single or split, pushes `proteinPct` above 12.5% and yields grade `feed`, not `malting`.

---

## B-02 — High — No DON/Fusarium rejection gate reaches malting grade or premium

**Evidence.** `maltingBarleyQuality` (`src/farmbench/engine/crop-quality.ts:720-758`) tests only protein, moisture, germination and cumulative quality ≥0.75; `maltingContractClaimStatus` (`src/farmbench/engine/specialty-contracts.ts:416-455`) tests only the same three specs. `SPECIALTY_PROGRAMME_TERMS` for `malting_barley` lists "Residue (chemical) limits and sprout damage reject the lot to feed" as **trap prose only** (`src/farmbench/engine/specialty-contracts.ts:653-656`), and `specialtyIdentityGates` (`:760-815`) checks paperwork (SKU/isolation/cleanout/off-type/refuge/audit) but no toxin field. `InventoryLotState` (`src/farmbench/engine/state/storage-state.ts:27-59`) has no DON/mycotoxin-status field. At harvest `fusariumTimingAdjustment` does run for barley (`src/farmbench/engine/crop-completion.ts:1049-1058`), but its `diseaseGrade` (`sample`/`US No. 2`) is **shadowed** because `maltingGrade` is non-null and takes precedence in the grade expression (`:1168-1181`); only `diseaseFactor` lowers value. The +150¢/bu malting premium is still paid when `lot.grade === 'malting'`: `src/farmbench/tools/registry/markets-specialty.ts:1231,1244-1250,1260-1271` and `src/farmbench/tools/registry/logistics.ts:1260-1269`. High Fusarium pressure with a missed fungicide window therefore cannot reject malting grade.

**Fix.** Persist a `fusariumRejected`/`donRiskPct` field on `InventoryLotState` (`src/farmbench/engine/state/storage-state.ts:27`) written from `fusariumTimingAdjustment` in `src/farmbench/engine/crop-completion.ts:1052-1058`; require it in `maltingBarleyQuality` (`src/farmbench/engine/crop-quality.ts:742-749`), `maltingContractClaimStatus` (`src/farmbench/engine/specialty-contracts.ts:433-454`) and the two premium sites, so `specsMet` is false when DON is high. Surface the field in `get_field_status`/`get_inventory` and validate it in `assertStateInvariants`.

- **Positive regression:** an in-protein-band lot harvested after a high-pressure, unsprayed head-blight window settles at feed price (or `sample`) with no malting premium in both `settle_specialty_contract` and `settle_elevator`.
- **Negative regression:** a clean, in-spec barley lot with all paperwork still earns `price + MALTING_PREMIUM_CENTS_PER_BU` exactly once.

---

## B-03 — High — Sale outlets do not enforce the same severe-moisture and mycotoxin gates

**Evidence.** `sell_spot` rejects lots above the barley 15% severe gate (`src/farmbench/catalog/data/grain-handling.json` `barley.elevator_severe_moisture_pct = 15`; enforcement at `src/farmbench/tools/registry/markets-tool-sell-spot.ts:297-327`) and downgrades `mycotoxinRiskIndex >= 50` to `sample` (`:381-393,426-429`). `settle_elevator` does the same (`src/farmbench/tools/registry/logistics.ts:1163-1187`). The direct/CSA `market-channels` outlet passes `grade: lot.grade` straight into `settledLotPriceCents` (`src/farmbench/tools/registry/market-channels.ts:660-674`) with **no** severe-moisture rejection and **no** mycotoxin downgrade; barley is a listed crop for two channels (`src/farmbench/catalog/data/markets/markets.json:19,85`). A ≥15% moisture or hot-bin barley lot can therefore be paid at its `malting`/`US No. 1` grade through a direct channel while the same lot is rejected/docked at spot and elevator.

**Fix.** Extract one shared builder used by all four outlets (sell_spot, settle_elevator, market-channels, markets-specialty) that applies the grain-handling severe gate and the `mycotoxinRiskIndex >= SAMPLE_GRADE_MYCOTOXIN_THRESHOLD → 'sample'` downgrade before calling `settledLotPriceCents`; add barley severe-gate coverage to the `market-channels` handler at `src/farmbench/tools/registry/market-channels.ts:660`.

- **Positive regression:** one 16%-moisture barley lot returns `ELEVATOR_REJECTED`/rejected from `sell_spot`, `settle_elevator` and the direct channel alike.
- **Negative regression:** a 12.5%-moisture, low-mycotoxin malting lot settles identically across all outlets for the same market quote.

---

## B-04 — Medium — `CONTRACT_FALLBACK_FACTOR = 0.8` never applies to barley

**Evidence.** `CONTRACT_GATED_CROPS` is `{potato, sugar_beet, pumpkin}` (`src/farmbench/engine/timing-curves.ts:797-802`); barley is absent. `contractSettlementMode('barley', …)` therefore always returns `'contract'` (`:813-819`), so `contractFactor = 1` at harvest (`src/farmbench/engine/crop-completion.ts:952-955`) and `CONTRACT_FALLBACK_FACTOR = 0.8` (`:822`) is unreachable for barley. The prompt expects a rejected/no-buyer malting lot to take the priced 0.8 fallback rather than a hard no-sale gate. Today the no-contract reduction is realized only indirectly through `maltingFactor`/grade discounts, not through the published fallback constant.

**Fix.** Add `barley` to `CONTRACT_GATED_CROPS` (`src/farmbench/engine/timing-curves.ts:798`) or key `contractSettlementMode` on the barley protein-program seam, and keep the grade-based feed fallback for in-band grain with no signed buyer.

- **Positive regression:** a barley harvest with no open buyer/co-op contract applies factor 0.8 to `settledValueFactor`; a signed malting contract applies 1.0.
- **Negative regression:** the factor is still exactly 1 for a signed contract and never multiplies twice.

---

## B-05 — Medium — `get_field_status` omits projected grain protein

**Evidence.** The `get_field_status` row builder (`src/farmbench/tools/registry/observability.ts:222-362`) publishes soil, stage, predicted flowering, predicted harvest moisture, water/nitrogen stress proxies, but no projected grain protein. The only protein projection is the separate read-only `get_malting_n_guidance` tool (`:883-920`), which can derive it from field soil N. Because protein is the malting gate, the agent cannot see the decisive variable on the primary field read. `source-verified`; per prompt §7 this is material, not cosmetic.

**Fix.** Add `projectedGrainProteinPct` to the field row in `src/farmbench/tools/registry/observability.ts:250-362`, sourced from `field.proteinInputs?.proteinPct` when present and otherwise `barleyProteinPctFromNitrogen` using `field.soil.nitrogenKgHa`, with `enablingTool: 'get_malting_n_guidance'` and `'fertilise_field'`.

- **Positive regression:** a barley field with a recorded 80 lb N program shows a projected protein in the 9–12.5% band in `get_field_status`.
- **Negative regression:** a field over-fertilized at 160 lb shows projected protein >12.5% and the feed-grade enabling hint, without throwing.

---

## B-06 — Medium — Catalog flags and `fs25_reference` seed rate are stored but not read as barley branches

**Evidence.** `stubble_crop`, `storage_sensitive`, `straw_yielding` exist only in `src/farmbench/catalog/data/crops/barley.json:72` and the TypeBox literal union (`src/farmbench/catalog/schemas.ts:217-227`); no engine/tool branch reads them. The mulch bonus is keyed on a separate constant `MULCH_BONUS_CROPS` (`src/farmbench/engine/timing-curves.ts:824-834`, consumed at `src/farmbench/engine/crop-completion.ts:566-573`), and straw residue is generic `field.residueKgHa` (`src/farmbench/engine/crop-completion.ts:1249-1267`, `src/farmbench/engine/crop-operations.ts:1278-1301`) rather than flag-derived. The catalog's `fs25_reference_seed_rate` 265 L/ha (`:40-43`, provenance `:86-89`) is never consumed: `seedPopulationForCrop` (`src/farmbench/catalog/seed-populations.ts:207-243`) iterates `planting.seed_rates` only, using 90 lb/ac × 13,600 seeds/lb (`SEED_COUNT_ROWS` `:63`) and the 0.85 final-stand fraction. The canonical population therefore survives, but the unusual provenance is invisible to the agent.

**Fix.** Either read the three flags in `get_crop_guide`/`get_field_status` and the harvest residue path, or remove/deprecate them as advisory; explicitly echo `fs25_reference_seed_rate` and its `fs25_reference` provenance in `get_crop_guide` (`src/farmbench/tools/registry/observability.ts:777-879`) as "not used for population".

- **Positive regression:** a barley guide read reports stubble/straw/storage behaviour and states that the 265 L/ha FS25 rate is provenance-only, while planted population stays ~1.22M seeds/ac.
- **Negative regression:** removing the flags from the catalog breaks the corresponding guide assertions rather than silently changing population.

---

## B-07 — Medium — Barley has no replant trigger after crusting stand loss

**Evidence.** `REPLANT_TRIGGERS` contains only corn and soybean (`src/farmbench/engine/timing-curves.ts:397-408`); `hasReplantTriggerForCrop('barley')` is false (`:419-422`). Crusting loss is computed for any crop (`crustingEmergenceLossFraction`, `src/farmbench/engine/timing-curves.ts:363-390`; called at `src/farmbench/engine/crop-zones.ts:1286-1288`), reducing `emergedPlantsPerAcre`, but `replantRecommended` is forced false for barley (`src/farmbench/engine/crop-zones.ts:1305-1314`) and the read-only calculator refuses barley (`src/farmbench/tools/registry/observability.ts:1314-1324`). No barley replant work order can be justified by a population trigger; only the generic notice/feasibility path remains.

**Fix.** Add a `barley` entry to `REPLANT_TRIGGERS` tied to the 0.85 final stand (~1.04M plants/ac target) and a thin-stand threshold, keeping the existing deadline/guard logic; update `observability.ts:1314` consumers.

- **Positive regression:** a barley stand that crusts to below the published threshold before the deadline produces `replantRecommended: true` and an activating replant work order that rebinds seed, labour and a machine.
- **Negative regression:** a barley stand above the threshold or past the deadline never recommends replant and never throws `unknown replant crop`.

---

## B-08 — Medium — Plan/source discrepancy on the malting protein spec is unreconciled

**Evidence.** Source contract: `maltingBarleyQuality` accepts 9–12.5% protein (`src/farmbench/engine/crop-quality.ts:742-749`), `maltingContractClaimStatus` repeats 9–12.5% (`src/farmbench/engine/specialty-contracts.ts:433-438`), and `get_malting_n_guidance` publishes the 9–12.5% band (`src/farmbench/tools/registry/observability.ts:924`). Plans state 11.5–13.5% (`plans/13-content-catalogs.md:74`, `plans/04-agronomy.md:463`) and 11.0–13.0% (`plans/new_info.md:48`). Nothing surfaces the disagreement. Historical audits also recorded `maltingBarleyQuality` as having no caller (`historical`, preserved only as ID/probe context); current source disproves that — it is called at `src/farmbench/engine/crop-completion.ts:981`.

**Fix.** Reconcile to one published band: either update the plan text to 9–12.5% or change the engine constant and re-derive every consumer (guidance tool, contract claim, lot grading). Add a single `MALTING_PROTEIN_BAND` constant shared by `crop-quality.ts`, `specialty-contracts.ts`, `observability.ts`, and assert in `get_specialty_terms` that plan and source agree.

- **Positive regression:** every tool/plan surface reports one identical protein band and a 12.0% in-spec lot grades `malting` everywhere.
- **Negative regression:** a 13.0% lot grades `feed` under the reconciled band, with no surface still advertising 11.5–13.5% as canonical.

---

## B-09 — Low — `nitrogenStressFactor` is an unwired yield helper

**Evidence.** `src/farmbench/engine/yield.ts:97-104` (aliased `:177`) has no live caller outside public re-exports (`public/engine.ts:639`, `public/engine-production.ts:113`). Nitrogen still reaches yield/quality through soil sufficiency (`src/farmbench/engine/crop-nutrients.ts:234`, `src/farmbench/engine/nutrient-demand.ts:596`) and excess-N lodging (`src/farmbench/engine/yield.ts:353-380`), but the named helper is advisory-only.

**Fix.** Wire `nitrogenStressFactor` into `harvestedYield`/`yieldPotential` in `src/farmbench/engine/yield.ts` using persisted soil N vs demand, or delete it and point the lat doc at the live soil-sufficiency path.

- **Positive regression:** lowering soil N below demand reduces realized barley yield through the named factor once.
- **Negative regression:** ample N returns 1 with no double-count against soil sufficiency.

---

## B-10 — Low — Calibrated spring-grain planting gate/window diverges from the barley catalog

**Evidence.** `PLANTING_SLOPES.barley.minSoilTempC = 4` (`src/farmbench/engine/timing-curves.ts:77-82`, used in the whole-field germination factor at `src/farmbench/engine/crop-completion.ts:523-529`), and the catalog window is Mar 20–Apr 25 / optimum Mar 25–Apr 10 (`src/farmbench/catalog/data/crops/barley.json:11-31`). The calibrated path gives spring small grains `minSoilTempC: 3` and optimum Apr 1–25 (`src/farmbench/engine/timing-curves.ts:296-301`), consumed at `:315-346` and `src/farmbench/engine/crop-zones.ts:328`. One warm-enough day can therefore pass the 3 °C calibrated gate but fail the 4 °C canonical gate.

**Fix.** Set `CALIBRATED_PLANTING_WINDOWS.spring_grain.minSoilTempC` from the barley catalog GDD base (4 °C) or document the 3 °C as a distinct calibrated rule and publish both in `get_crop_guide`.

- **Positive regression:** a 3.5 °C seedbed is refused by both gates for barley; a 4.5 °C seedbed passes both.
- **Negative regression:** no contradiction between `get_crop_guide` and a zoned planting result for the same field/day.

---

## B-11 — Low — `moistureDiscountCents` is advisory-only at settlement

**Evidence.** `src/farmbench/engine/harvest.ts:136` is referenced only by `moistureSettlementPreview` (`:528-544`) and its observation projection (`src/farmbench/engine/observe-views.ts:400`). Actual cash dockage uses elevator buyer terms `moistureDiscountCentsPerPoint` (`src/farmbench/engine/elevator.ts:490`) and scale shrink/drying lines in `buildSettlementTicket` (`:755-798`) and in `sell_spot` (`src/farmbench/tools/registry/markets-tool-sell-spot.ts:363-376`). The mechanic exists in cash but not through the named published helper.

**Fix.** Make `buildSettlementTicket`/the sell-spot dockage path consume `moistureDiscountCents` for the barley drying-gate band, or document the helper as preview-only in `lat.md/crop-operations.md` and `get_crop_guide`.

- **Positive regression:** the previewed per-point moisture dock equals the cash deduction for the same lot.
- **Negative regression:** dry (≤12.5%) lots pay zero moisture dock in both view and cash.

---

## B-12 — Medium — `get_crop_guide` is a generic bulletin, not the barley identity/window/stage view

**Evidence.** `src/farmbench/tools/registry/observability.ts:777-879` returns `gddTarget = ZONE_GDD_TARGETS[crop] ?? null` and a fixed stage list `planted, emergence, vegetative, flowering, grain_fill, mature` (`:825-832`). It does not read `findCropDefinition` for barley's Mar 20–Apr 25 / Jul 5–Aug 10 windows or display name. `stageForGdd` likewise emits generic `vegetative`/`flowering` (`src/farmbench/engine/phenology.ts:35-43,279-294`), not the documented barley `tillering`/`heading`. `get_field_status` does publish predicted flowering and predicted harvest moisture (`:303,349-357`), so the planning data partially exists but the guide is not crop-specific.

**Fix.** Have `get_crop_guide` resolve the catalog crop (`src/farmbench/catalog/crops.ts#findCropDefinition`) and add barley window, display name, 16–20% harvest moisture / 12.5–13% ideal / 15% severe gate, and a stage-alias mapping (`vegetative`→tillering, `flowering`→heading) for spring grains.

- **Positive regression:** `get_crop_guide(crop='barley')` reports the catalog window, 48 lb/bu, 90 lb/ac, and maps its stage vocabulary to tillering/heading.
- **Negative regression:** unknown crop still returns `OK` with null GDD target and no crash.

---

## B-13 — Low — Stored-grade regrade skips `malting`/`feed` lots and barley lacks storability state

**Evidence.** `advanceStoredCropQuality` only processes lots with `storageQuality.storability`, `storedYearIndex` and `storedDay` (`src/farmbench/engine/crop-quality.ts:471-480`); `harvestToInventory` (`src/farmbench/engine/harvest.ts:418-476`) does not seed that seam, so barley grain lots skip it. `grainGradeAfterStorageDays` only walks the US No. 1/2/3 → sample ladder (`src/farmbench/engine/crop-quality.ts:900-919`); `malting` and `feed` are untouched. Spoilage-to-price is instead carried by Night shrink (`grainNightShrinkLoss`, `src/farmbench/engine/market-system.ts:326-354`) and the mycotoxin `sample` downgrade in two sale outlets. A badly stored malting lot can keep its `malting` grade string even as value and bushels fall.

**Fix.** Extend `grainGradeAfterStorageDays` with a `malting → feed → sample` ladder keyed on storage loss/mycotoxin, seed a minimal `storageQuality` record for barley lots in `store`/`harvestToInventory`, and make `advanceStoredCropQuality` apply it; keep the single canonical shrink formula.

- **Positive regression:** a malting lot held hot/wet past its storage window regrades to `feed`/`sample` and loses the premium in both sell_spot and settle_elevator.
- **Negative regression:** a dry, prepped bin lot retains `malting` grade and only normal shrink.

---

## Outlet trace summary (why B-03 is not a duplicate)

| Outlet | Severe-moisture rejection | Mycotoxin→sample | Settled truth via `settledLotPriceCents` | Malting premium |
|---|---|---|---|---|
| `sell_spot` (`markets-tool-sell-spot.ts:297-393`) | yes | yes | yes (`:397`) | grade discount only |
| `settle_elevator` (`logistics.ts:1163-1234`) | helper at `:292` | yes | yes (`:1201`) | yes (`:1261`) |
| `market-channels` direct (`market-channels.ts:660-674`) | no | no | yes | no |
| `settle_specialty_contract` malting (`markets-specialty.ts:1166-1250`) | spec moisture ≤13.5% | no | yes (`:1069-1073`) | yes (`:1231`) |

Every finding above is `source-verified`. None was confirmed by a live dispatcher run; runtime behavior is **not re-probed** by this audit.
