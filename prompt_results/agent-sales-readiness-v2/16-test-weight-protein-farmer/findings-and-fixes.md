# Findings and fixes — test weight & protein sales lens

Fixed seed `1`. Each finding cites either a file/symbol live-caller chain or a runtime probe. Probe scripts live in [probes/](probes/); transcripts and exact outputs are in [verification.md](verification.md).

## Severity-ranked findings

### F1 — HIGH — Zoned harvest ignores the recorded barley N program

**Evidence (source-verified, `runtime-probed` in [08-settlement-and-evidence.md](08-settlement-and-evidence.md))**

- `crop-zone-commit.ts:691-699` constructs `zoneProteinInputs` as `{ nitrogenRateLbAc: 0, soilNSupplyLbAc: zoneSoil.nitrogenKgHa / 1.12085 }` and never reads `field.proteinInputs`.
- `applyFertilizerWorkOrder` ([crop-operations.ts:621](/workspace/farmer-bench/src/farmbench/engine/crop-operations.ts:621)) records `proteinInputs` only when `field.cropStand?.cropId === 'barley'`; in zoned mode the field-level `cropStand` is undefined, so even the recording branch is skipped. It also writes only `field.soil`.
- `zoneSoils` are cloned from the opening field soil in [scenario.ts:369](/workspace/farmer-bench/src/farmbench/engine/scenario.ts:369); no fertilizer path writes them.
- `createPlantingWorkOrder` ([registry-work-order-planting.ts:864](/workspace/farmer-bench/src/farmbench/tools/registry-work-order-planting.ts:864)) routes to the zoned path whenever `field.zones.length > 0`; every default field has two opening zones ([scenario.ts](/workspace/farmer-bench/src/farmbench/engine/scenario.ts#buildOpeningStripZonesForField)).

**Effect:** on the shipped 2-zone farm, a nitrogen program cannot raise the harvested protein; the zoned lot's protein is pinned to the opening zone soil N (≈10.05% on seed 1) regardless of the applied rate or timing. The seed-1 season probe (`probe-barley-season.ts`) plants zoned (`zoneResults Z-01/Z-02 ok`, no field-level `cropStand`) and its 80 lb/ac N order has no effect on the recorded protein.

**Fix:** in [crop-zone-commit.ts:691](/workspace/farmer-bench/src/farmbench/engine/crop-zone-commit.ts:691), prefer the field's recorded N program:
```ts
const zoneProteinInputs =
  cropId === 'barley'
    ? field.proteinInputs !== undefined
      ? field.proteinInputs
      : zoneSoil.nitrogenKgHa !== undefined
        ? { nitrogenRateLbAc: 0, soilNSupplyLbAc: Math.round((zoneSoil.nitrogenKgHa / 1.12085) * 10) / 10 }
        : undefined
    : undefined;
```
and propagate the whole-field fertilizer N into every `zoneSoils[id].nitrogenKgHa` in `applyFertilizerWorkOrder` (or maintain a per-zone `proteinInputs`).

---

### F2 — HIGH — Default certified barley seed fails the malting germination gate, and a caller can mint a passing one

**Evidence (runtime-probed)**

- `order_input seed-barley` (no extra args) → `seedLot.germinationPct: 92` (`mintOrderedSeedLot`, [input-market.ts:544](/workspace/farmer-bench/src/farmbench/engine/input-market.ts:544)).
- `maltingBarleyQuality` needs `germinationPct >= 95`; probe: `{proteinPct: 11, moisturePct: 12, germinationPct: 92}` → `accepted: false, grade: 'feed', reason: 'germination energy below malting standard'`.
- `order_input` accepts a caller-supplied `germinationPct` and stores it verbatim ([inputs.ts:286-348](/workspace/farmer-bench/src/farmbench/tools/registry/inputs.ts:286)); probe with `germinationPct: 99` returns `seedLot.germinationPct: 99`.
- `resolvedSeedGerminationPct` ([crop-completion.ts:382](/workspace/farmer-bench/src/farmbench/engine/crop-completion.ts:382)) reads that value straight into the harvest lot.

**Effect:** a correctly fertilized, in-band barley lot settles `feed` from standard seed; meanwhile an agent can type `germinationPct: 99` on the order and mint a malting-eligible seed lot, bypassing the seed-quality gate.

**Fix:** remove `germinationPct`/`vigor`/`purity` from the public `order_input` seed order (derive them from the catalog seed profile), and raise the certified dealer default (or the malting gate) so catalogue seed can reach the malting band. Validate at `mintOrderedSeedLot` that caller germination is not accepted.

---

### F3 — HIGH — `get_malting_n_guidance` rejects every argument (no `inputSchema`)

**Evidence (runtime-probed)**

- `get_malting_n_guidance {}` → `OK` with `soilNSupplyLbAc: 20` (hard default).
- `get_malting_n_guidance {fieldId: 'F-001'}` → `VALIDATION_ERROR: must NOT have additional properties`.
- `get_malting_n_guidance {soilNSupplyLbAc: 85}` → `VALIDATION_ERROR`.

**Effect:** the handler reads `fieldId`, `soilNSupplyLbAc` and `nitrogenTiming` ([observability.ts:2300-2320](/workspace/farmer-bench/src/farmbench/tools/registry/observability.ts:2300)), but the schema-less tool definition rejects them in the dispatcher, so the guidance always reflects an invented 20 lb/ac soil N. On seed 1's 84.8 lb/ac field the published surface is off by ~1.4 protein points at 0 N.

**Fix:** add the `inputSchema` (via `schemaWithExtraArgs('get_malting_n_guidance', 'observe', { fieldId/field_id, soilNSupplyLbAc/soil_n_supply_lb_ac, nitrogenTiming/nitrogen_timing, seedLotId/lotId })`) to the tool entry.

---

### F4 — HIGH — The advertised 150 c/bu malting premium is not paid by `sell_spot`

**Evidence (runtime-probed)**

- `get_quality_schedule` → `maltingPremiumCentsPerBu: 150`, `enablingTool: "sell_spot"`; `GRADE_DISCOUNTS.malting = 0`.
- `sell_spot` on a malting barley lot → 450c/bu (par), not 600c/bu.
- `settle_elevator` on the same lot → 602c/bu (`maltingApplied: true`).
- Premium callers: [logistics.ts:1980](/workspace/farmer-bench/src/farmbench/tools/registry/logistics.ts:1980) and [markets-specialty.ts:1700](/workspace/farmer-bench/src/farmbench/tools/registry/markets-specialty.ts:1700). No spot caller.

**Effect:** an agent that follows the published `enablingTool: sell_spot` for a malting lot loses 150c/bu on 1,000 bu (~150,000c). The spot result carries no hint to use `settle_elevator`.

**Fix:** either add the malting increment to `settledLotPriceCents` (only for a lot-carried `malting` grade that passes `cropQualityRefusal`, with the existing anti-mint guard) or change `get_quality_schedule` to advertise `enablingTool: 'settle_elevator'` for malting and have `sell_spot` return an `enablingTool: 'settle_elevator'` hint when the lot's grade is `malting`.

---

### F5 — MEDIUM — The `light test weight` band is unreachable from harvest state

**Evidence (runtime-probed + source-verified)**

- `grainTestWeightBand` ([crop-quality.ts:2936](/workspace/farmer-bench/src/farmbench/engine/crop-quality.ts:2936)): `derived = base - 2 + quality*6`; `minTestWeight = base - 2`; `quality` clamped to `[0,1]`. Therefore `derived >= min` always.
- `harvestGrade` only returns `light test weight` when `testWeight < minTestWeight` ([harvest.ts:280](/workspace/farmer-bench/src/farmbench/engine/harvest.ts:280)).
- Probe: `grainTestWeightBand('barley', 0.15)` → `46.9` vs `minTestWeight 46` → `harvestGradeForCrop` → `US No. 2` (never `light test weight`).
- `GRADE_DISCOUNTS['light test weight'] = 0.08` is therefore dead for the live harvest path.

**Effect:** a low test-weight barley lot can only fall to US No. 2 (2% haircut), so the 8% light-test-weight discount the schedule advertises cannot be reached. Test-weight discrimination is much narrower than documented.

**Fix:** make the derived band cross the floor (e.g. `derived = base - 3 + quality*6` after rounding, or raise the `minTestWeight` floor to `base - 1`), or have `harvestGrade` use `<=` against `minTestWeight` at the bottom of the band.

---

### F6 — MEDIUM — Observation hides the harvested barley lot and prunes buyer terms

**Evidence (runtime-probed** — see `OBSERVATION_LOT` in [verification.md](verification.md) and the sibling seed-1 observation probe)

- `saleableLots` is `state.inventory.filter(q>0).sort(byId).slice(0, SALES_SLICE_LIMIT)` with `SALES_SLICE_LIMIT = 4` ([observe-views-slices.ts:109](/workspace/farmer-bench/src/farmbench/engine/observe-views-slices.ts:109), [observe-views.ts:1596](/workspace/farmer-bench/src/farmbench/engine/observe-views.ts:1596)). Seed 1 opens with four lots (`L-001`…`L-004`).
- A new harvested lot (`L-F-001-Z...` or `L-WO-...`) sorts after them and is dropped with no `saleableLotsDropped` counter.
- `buyerTerms` is first in `SALES_SLICE_PRUNE_ORDER` and the whole slice is pruned to a 900-character budget.

**Effect:** `get_observation` does not show the protein/test-weight row of the lot just harvested; an agent has to know to call `get_inventory` / `get_spot_quote`.

**Fix:** in `buildSalesObservationSlices`, rank saleable grain lots (or exclude zero-value consumables from the slice) and publish a dropped count; keep a compact `buyerTerms` pointer in `SALES_SLICE_FLOOR`.

---

### F7 — MEDIUM — No recorded N program forces feed even when soil N is in the malting band

**Evidence (runtime-probed)**

- `maltingBarleyHarvestSettlement({cropId:'barley', harvestMoisturePct:12, germinationPct:96, cumulativeQuality:0.9})` (no `proteinInputs`) → `{factor: 0.7, grade: 'feed', proteinPct: undefined}`.
- `barleyProteinPctFromNitrogen({nitrogenRateLbAc: 0, soilNSupplyLbAc: 84.8})` → `10.05` (inside the 9–12.5 band).
- `get_malting_n_guidance`'s `rateBandLbAc` on a 84.8 lb/ac soil starts at 0.

**Effect:** an agent that follows the published guidance and skips fertilizer gets a feed lot; the guidance never says an N pass is mandatory.

**Fix:** in `maltingBarleyHarvestSettlement`, when `proteinInputs` is absent, fall back to `barleyProteinPctFromNitrogen({ nitrogenRateLbAc: 0, soilNSupplyLbAc: fieldSoilN })` (requires passing the field soil N into the helper) instead of the 0.7 feed fallback — or state the mandatory N pass in `get_malting_n_guidance` and the field-status hint.

---

### F8 — MEDIUM — Within-band protein has no cash gradient

**Evidence (source-verified + runtime-probed)**

- `maltingBarleyQuality` returns `valueFactor` 0.95–1.08 around 11% ([crop-quality.ts:2158](/workspace/farmer-bench/src/farmbench/engine/crop-quality.ts:2158)).
- `settledLotPriceCents` caps payable at `gradeAdjustedMarketPriceCents` (malting discount 0), so the >1 value factor is discarded on spot.
- `settle_elevator` pays a flat `price + 150` for any in-band spec, ignoring `valueFactor`.

**Effect:** protein 10.0 and 12.4 both pay the same; only pass/fail matters.

**Fix:** multiply the elevator premium by the lot's `valueFactor` (bounded) or let a state-derived `settledValueFactor > 1` raise payable the way sugar beet's state factor does ([market-sale-paths.ts](/workspace/farmer-bench/src/farmbench/engine/market-sale-paths.ts)).

---

### F9 — LOW — `sell_spot` publishes two conflicting `priceCentsPerUnit` reads

**Evidence (runtime-probed)**

- Feed lot `sell_spot` result: `priceCentsPerUnit: 451`, `effectivePriceCentsPerUnit: 397`, `grossRevenueCents: 397000`.

**Effect:** an agent reading `priceCentsPerUnit` as the paid price over-reports revenue by ~14%.

**Fix:** rename the first field to `marketQuoteCentsPerUnit` (or set `priceCentsPerUnit = effectivePrice` and add `marketQuoteCentsPerUnit`).

---

### F10 — LOW — `proteinPct` on the lot is not declared on `InventoryLotState`

**Evidence (source-verified)**

- `crop-completion-harvest.ts:1663` spreads a top-level `proteinPct` onto `realizedQualityLot`; `InventoryLotState` ([storage-state.ts:40](/workspace/farmer-bench/src/farmbench/engine/state/storage-state.ts:40)) has no `proteinPct` field.
- `readGrainLotQuality` and `lotQualityPricingInputs` read both the top-level and `harvestReport.proteinPct`.

**Effect:** works by structural typing today, but a schema/type drift could silently drop the field. Fix: declare `readonly proteinPct?: number | null` on `InventoryLotState` and set it only in the harvest writer.

---

### F11 — LOW — Pre-harvest protein is only in `get_field_status`

**Evidence (runtime-probed)**

- `get_observation` has no projected-protein field; `explain.qualitySplit` carries test weight only.
- `get_field_status` publishes `projectedGrainProteinPct` and `projectedGrainProteinHint` ([observability.ts:782](/workspace/farmer-bench/src/farmbench/tools/registry/observability.ts:782)).

**Effect:** orientation requires knowing the second tool. Fix: mirror a compact `proteinBand` read into the field observation (or its alert pointer).

---

### F12 — MEDIUM — The opening fleet cannot apply nitrogen

**Evidence (runtime-probed + source-verified)**

- No opening machine in `state.machinery.machines` carries the `fertilize` capability (`row_crop_tractor_150` → `transport_machine`, `planter_8row` → `plant`, `sprayer_pull_60ft` → `spray`, …). The only catalog entry with `fertilize` is `lime_capable_spreader` (T1, 2,400,000c new / 1,260,000c used, 7-day lead).
- `plant_field`/`harvest_field` also require `configure_machine` first: the seed-1 probe returned `NO_CAPABLE_EQUIPMENT` with `enablingTool: configure_machine` until the planter/header was attached.
- Machines start winter-laid-up: `plant_field` returned `QUEUED` with `enablingTool: unlay_machine` until `unlay_machine` was called.

**Effect:** an agent must discover `buy_machine` (or `lease`), `unlay_machine` and `configure_machine` before it can even write a nitrogen program; without the spreader `fertilise_field` is refused. This is a legitimate prerequisite chain, but none of it is signposted from the crop observations.

**Fix:** surface a bottled pointer from the field observation (`nitrogenEnablingTools: ['buy_machine','unlay_machine','configure_machine','fertilise_field']`) and mention the spreader requirement in `get_malting_n_guidance`'s `enablingTool` response.

---

## What is not a defect

- `harvestGrade` consuming test weight and moisture but not protein is intentional: protein is folded in through `maltingBarleyHarvestSettlement` → `worstGrade`. Update the `lat.md` wording if confusion persists.
- `yieldPotential` not taking quality is intentional: quality enters at `biologicalYield(potential, dailyQualityProduct)`.
- `spotQuoteForLot` → `settledLotPriceCents` being the sole price authority works and rejects caller prices.

## Implementation status

Implemented and verified on 2026-12-30. Each finding below ends in a verified state; all changes are in the current tree and covered by targeted tests (`tests/unit/entity-readiness/crops-barley-protein-sales.test.ts` unless noted) and `probes/probe-sales-fixes.ts`.

### F1 — HIGH — Zoned harvest consumes the recorded barley N program — Implemented and verified

- **Status:** Implemented and verified.
- **Files / symbols:** `src/farmbench/engine/crop-operations.ts#applyFertilizerWorkOrder` (recognizes zoned barley stands and propagates the nutrient application into `field.zoneSoils`), `src/farmbench/engine/crop-zone-commit.ts#settleZonedHarvest` (prefers `field.proteinInputs`, falls back to zone soil N), `src/farmbench/tools/registry/observability.ts#getFieldStatus` (projects protein for zoned barley).
- **Evidence:** `tests/unit/entity-readiness/crops-barley-protein-sales.test.ts` — "F1 zoned harvest consumes the recorded N program"; `probe-sales-fixes.ts` guidance/soil. The regression test applies an 80 lb/ac N pass to a zoned barley field and confirms `proteinInputs` is recorded, both `zoneSoils` gain N, and the zoned settlement returns the program protein.
- **Intentional behavior change:** a zoned barley harvest now uses the field-level N program; zone-soil N is only the fallback when no pass was recorded.

### F2 — HIGH — Default certified barley seed fails malting gate; caller could mint germination — Implemented and verified

- **Status:** Implemented and verified.
- **Files / symbols:** `src/farmbench/engine/input-market.ts#mintOrderedSeedLot` (certified dealer default 96%, rejects caller `germinationPct` for certified seed), `src/farmbench/tools/registry/inputs.ts` (public `order_input` refuses `germinationPct`/`vigor`/`purity` on certified dealer seed, `VALIDATION_ERROR`).
- **Evidence:** `probes/probe-default-seed-and-guidance.ts` now reports default germination 96 and `VALIDATION_ERROR` for the forged 100; `probe-sales-fixes.ts`; test "certified dealer seed reaches the malting gate and rejects caller claims"; updated `tests/unit/engine/planting-establishment.test.ts` expectation 92 → 96.
- **Intentional behavior change:** certified dealer seed germination is catalog-derived; farm-saved seed may still supply a recorded germination.

### F3 — HIGH — `get_malting_n_guidance` rejects every argument — Implemented and verified

- **Status:** Implemented and verified.
- **Files / symbols:** `src/farmbench/tools/registry/observability.ts#getMaltingNGuidance.inputSchema` (`schemaWithExtraArgs` exposing fieldId/field_id, soilNSupplyLbAc/soil_n_supply_lb_ac, nitrogenTiming/nitrogen_timing, seedLotId/lotId/seedLotKey); handler also reads the snake_case spellings.
- **Evidence:** `tests/unit/runner/malting-n-guidance.test.ts` passes; `probes/probe-sales-fixes.ts` `get_malting_n_guidance {fieldId: 'F-001'}` → OK with soil N 84.8 and rate band 0–111.

### F4 — HIGH — Advertised malting premium not paid by `sell_spot` — Implemented and verified

- **Status:** Implemented and verified.
- **Files / symbols:** new `maltingBarleyPriceAdjustment` in `src/farmbench/engine/market-sale-paths.ts` (shared premium/feed-deduction authority); `src/farmbench/tools/registry/markets-tool-sell-spot.ts` applies it after the lot-value cap; `src/farmbench/tools/registry/logistics.ts#settle_elevator` uses the same helper.
- **Evidence:** `probe-sales-fixes.ts` (11% protein spot 600 vs feed 358 C/bu; elevator 603); `probe-quality-chain.ts` now shows spot malting 598 vs feed 357; regression test "sell_spot pays the premium with a within-band gradient and one paid price".
- **Intentional behavior change:** spot malting barley now earns the published premium; off-spec feed lots receive the same 40 c/bu feed deduction as the elevator rail.

### F5 — MEDIUM — `light test weight` band unreachable — Implemented and verified

- **Status:** Implemented and verified.
- **Files / symbols:** `src/farmbench/engine/crop-quality.ts#grainTestWeightBand` (published grain bands derive below the published floor at poor stand quality; crops without a published band keep legacy behavior).
- **Evidence:** regression test "F5 light test weight is reachable from live harvest state"; `probe-sales-fixes.ts` shows barley quality 0.15 → 45.9 lb/bu < 46 → `light test weight`.
- **Intentional behavior change:** low-quality barley/oats/corn-type lots can now reach the 8% `light test weight` discount.

### F6 — MEDIUM — Observation hides harvested barley lot and prunes buyer terms — Implemented and verified

- **Status:** Implemented and verified (already enforced in the current tree at the time of this pass; verified, no source change required by this pass).
- **Files / symbols:** `src/farmbench/engine/observe-views.ts#buildSalesObservationSlices` (`rankedSaleable`, `saleableLotsDropped`), `src/farmbench/engine/observe-views-slices.ts` (`SALES_SLICE_FLOOR` keeps `buyerTerms`, 10k budget, 4-row limit).
- **Evidence:** `probes/probe-observation-barley.ts` now returns the barley row first with protein/test weight and non-null `buyerTerms`; regression test "a harvested barley lot is not hidden behind starter consumables".

### F7 — MEDIUM — No N program forces feed when soil N is in band — Implemented and verified

- **Status:** Implemented and verified.
- **Files / symbols:** `src/farmbench/engine/crop-completion-harvest.ts#maltingBarleyHarvestSettlement` accepts `soilNSupplyLbAc` and derives protein from soil N when no pass is recorded; both whole-field and zoned harvest callers pass the fallback soil N.
- **Evidence:** regression test "no recorded pass still settles malting when soil N is in band"; `probe-sales-fixes.ts` `SOIL_N_FALLBACK` → protein 10.05, grade `malting`.
- **Intentional behavior change:** a barley lot without a recorded N pass settles from soil N energy instead of unconditionally feed; a genuinely low-soil-N lot still settles feed.

### F8 — MEDIUM — Within-band protein has no cash gradient — Implemented and verified

- **Status:** Implemented and verified.
- **Files / symbols:** `src/farmbench/engine/crop-quality.ts#maltingBarleyQuality` value factor now grades around the 11% optimum (1.04–1.08 in band); `maltingBarleyPriceAdjustment` scales the published premium by `valueFactor / 1.08`.
- **Evidence:** regression test confirms 11% pays a higher premium than 9.1% and both pay more than feed; `probe-sales-fixes.ts` 150 c/bu vs 145 c/bu; `probe-quality-chain.ts` in-band `valueFactor` 1.0676.

### F9 — LOW — `sell_spot` published conflicting `priceCentsPerUnit` reads — Implemented and verified

- **Status:** Implemented and verified.
- **Files / symbols:** `src/farmbench/tools/registry/markets-tool-sell-spot.ts` now publishes `marketQuoteCentsPerUnit` and sets `priceCentsPerUnit` to the paid `effectivePrice`; `tests/unit/runner/tool-dispatcher-continued.test.ts` expectations updated to the corrected contract.
- **Evidence:** `probe-sales-fixes.ts` shows `priceCentsPerUnit === effectivePriceCentsPerUnit` (600/600; 358/358) alongside `marketQuoteCentsPerUnit` (450/452); regression test "one paid price".

### F10 — LOW — `proteinPct` not declared on `InventoryLotState` — Implemented and verified

- **Status:** Implemented and verified.
- **Files / symbols:** `src/farmbench/engine/state/storage-state.ts#InventoryLotState` adds `readonly proteinPct?: number | null`.
- **Evidence:** type contract now matches the harvest writer and `lotQualityPricingInputs` readers; compile check covers the field.

### F11 — LOW — Pre-harvest protein only in `get_field_status` — Implemented and verified

- **Status:** Implemented and verified.
- **Files / symbols:** `src/farmbench/engine/observe-views.ts#harvestExplainView` now resolves a representative zoned stand and publishes `qualitySplit.proteinPct` and `maltingProteinBandPct`; `src/farmbench/engine/observe.ts#FieldExplainObservation` type updated.
- **Evidence:** regression test "a zoned barley field exposes projected protein and N enabling tools" asserts `qualitySplit.proteinPct` and the band; `get_field_status` still returns the projected protein.

### F12 — MEDIUM — Opening fleet cannot apply nitrogen / no signposting — Implemented and verified

- **Status:** Implemented and verified.
- **Files / symbols:** `src/farmbench/tools/registry/observability.ts#getFieldStatus` `projectedGrainProteinHint.nitrogenEnablingTools` and `get_malting_n_guidance` `nitrogenEnablingTools`/`prerequisiteNote`.
- **Evidence:** regression test checks the four enabling tools (`buy_machine`, `unlay_machine`, `configure_machine`, `fertilise_field`); `probe-sales-fixes.ts` guidance returns the same list.

## Post-implementation verification commands

- `bun test tests/unit/entity-readiness/crops-barley-protein-sales.test.ts` → 9 pass, 0 fail.
- `bun test tests/unit/runner/malting-n-guidance.test.ts` → 1 pass, 0 fail.
- `probes/probe-sales-fixes.ts`, `probes/probe-quality-chain.ts`, `probes/probe-default-seed-and-guidance.ts`, `probes/probe-observation-barley.ts` → fixed behavior confirmed.
- `bunx biome check` on all touched files → no errors (pre-existing shadow/unused-import warnings remain in unrelated blocks).

## Suggested ordering

1. **F1** (zoned N program) and **F2** (seed germination / caller claim) — they block the whole nitrogen→protein loop on the default farm.
2. **F4** (spot premium) and **F3** (guidance schema) — they block the advertised sales path.
3. **F5**, **F6**, **F7**, **F8**, **F12** — observability, prerequisites and band shape.
4. **F9**, **F10**, **F11** — cleanup.
