# Stage 4 — Return flow (manure → soil, honey → sale lot)

The loop closes only when a byproduct of the partner enterprise becomes an input or asset of the first, through a real state mutation.

## Intended behavior

`lat.md/environmental-systems.md#Manure application` says `calculateManureNutrients` derives N/P/K and `manureProfileIdForSpecies` selects a species profile; `#Manure storage and valorization` says `applyFinishedCompost` routes finished compost through `applySoilAmendment`. `lat.md/crops.md#Nutrients and fertilizer` and `lat.md/crop-operations.md#Nutrient uptake and settlement` say soil nutrients are mutated by `applyNutrients` and drawn down by crop uptake. `lat.md/enterprise-economics.md#Apiary quality` and `lat.md/tool-plumbing.md#Bees and apiary` price honey grading/extraction and route `harvest` to `harvestApiaryHoney`.

## Route A — cattle manure → soil nutrients

### What works now

- **`apply_manure` is a real soil mutation for supported species.** Probe: on `feedlot` `H-003` with 10 kg, `apply_manure` → `OK`, `MANURE-00001`, soil N rose `62.66745071833845 → 62.66822099214474`; herd inventory decremented and compliance record appended (`src/farmbench/tools/registry/manure.ts`; `src/farmbench/engine/manure-application.ts:421-500`).
- **`manage_manure` actions are real mutations**: `register`, `status`, `haul`/`sell`, `pile`, `turn`, `apply` (`src/farmbench/tools/registry/manure-storage.ts:37-172`; engine `src/farmbench/engine/manure-storage.ts`). Compost curing (`buildCompostPile` → `turnCompost` → `advanceManureStorageNight`, `cured = turnCount >= 3 && age >= 60`) runs in the shared night pass (`lat.md/environmental-systems.md#Manure storage and valorization`).
- **`process_livestock` mints the cull/meat lots** (`spent-hens`, `meat-chicken`, `lamb`, `pork`, `graded-carcass`, `cull-cow`, `beef-calf`) that `sell_product` accepts (IE-9 cull-lot half FIXED; `src/farmbench/tools/registry/animal-care.ts:738-774`, `lat.md/livestock-systems.md#Movement, processing, and reportables`).

### What is broken or missing now

1. **`beef_cow_calf` has no manure nutrient profile (IE-3 STILL-OPEN).** `MANURE_PROFILE_BY_SPECIES` contains only `swine`, `feedlot`, `dairy_cow`, `layer`, `broiler` (`src/farmbench/engine/manure-application.ts:99-107`); `manureProfileIdForSpecies` returns `null` (`:415-419`). Seed-1 probe: `apply_manure` on a 20-head `beef_cow_calf` herd → `UNSUPPORTED {"reason":"no provisional manure nutrient profile is available"}`, soil N unchanged; the same call on `feedlot` → `OK`. The beef-cattle→soil seam is dead unless the agent switches species.
2. **Compost does not return feedstock N/P/K (IE-9 STILL-OPEN).** `applyFinishedCompost` calls `applySoilAmendment(state, fieldId, 'compost', clock)` (src/farmbench/engine/manure-storage.ts:490), which stores a flat bounded amendment record (`src/farmbench/engine/soil-amendments.ts`). The windrow's actual nutrients are discarded; only the direct `apply_manure` path mutates the soil N pool.
3. **Compost cost readout is wrong (IE-9).** `applyFinishedCompost` returns `Math.round(windrow.feedstockKg * COMPOST_FINISHED_SHARE)` (`manure-storage.ts:501`) while `applySoilAmendment` charges `field.acres ×` profile rate; the dispatcher drops the returned figure.
4. **Manure export bypasses lots (IE-9).** `haulManure(sell=true)` credits cash directly with a hardcoded rate and no inventory lot (`manure-storage.ts`, `src/farmbench/tools/registry/manure-storage.ts:92-104`), unlike honey.
5. **Volatilization default contradicts the calibrated value (IE-9).** `NITROGEN_VOLATILIZATION_FRACTION.immediate_incorporation` is used when `hoursToIncorporation` is absent, while `MANURE_INCORPORATION_LOSS.underFiveHours.fraction` is the documented default (`src/farmbench/engine/manure-application.ts`).
6. **Seeded manure is understated (IE-9).** Probe: a freshly bought 20-head feedlot herd had 100–395 kg available; the first 500 kg `apply_manure` returned `INSUFFICIENT_INVENTORY`. Seeded `manureKg` uses a flat per-head figure instead of calibrated species rates (`src/farmbench/engine/livestock.ts`, `src/farmbench/engine/calibrated-livestock.ts`).

## Route B — honey → graded sale lot

### What works now

- **Harvest creates a real inventory lot and balanced ledger.** `harvestApiaryHoney` grades each colony, enforces extraction/storage capacity, creates an `HNY-*` lot (`productId: 'honey_extracted'`) in `state.inventory`, and posts inventory/labor/cash ledgers (`src/farmbench/tools/livestock/registry-apiary-harvest.ts`; reached via `manage_bees action:'harvest'`).
- **Honey grade now reaches cash (IE-6 FIXED).** `sellLivestockProduct` computes `honeyQualityMultiplier(state)` from each colony's `honeyGrade`/`priceMultiplier` (`src/farmbench/tools/livestock/registry-livestock-sales.ts:87-100`) and multiplies revenue by it at `:182-201,464-470`, reporting `honeyGradeMultiplier` in `data` (`:564-566`). A `processing` grade no longer books full price. This closes v1 IE-6's settlement half.

### What is broken or missing now

1. **Harvest lot value ignores grade (IE-6 residual).** `registry-apiary-harvest.ts:123-124` computes `quantityLb × product.base_price.amount_cents` without the grade multiplier; the grade is persisted on the colony/lot but only applied at sale. This is a NAV/readout mismatch, not a lost sale premium.
2. **Rented/contract colonies are excluded from honey harvest and nectar flow** (`src/farmbench/tools/livestock/registry-apiary-harvest.ts`, `src/farmbench/engine/bees.ts`), reinforcing the pollination-vs-honey exclusivity (IE-7).

## Verification

Seed-1 probes: `apply_manure` on `beef_cow_calf` → `UNSUPPORTED`, soil N unchanged; on `feedlot` → `OK`, soil N +0.00077; hay lot minted and consumed; `manage_bees place` → `placementFactor 1.15`; honey grade wage verified by source (`apiary-quality.ts:74-86` → `registry-livestock-sales.ts:182-201,464-470`). No live model provider used.

## Exact fixes

- Add `beef_cow_calf: 'beef_solid_feedlot'` to `MANURE_PROFILE_BY_SPECIES` (`src/farmbench/engine/manure-application.ts:99-107`) or add a dedicated calibrated beef-cow profile; cover it in `tests/unit/runner/manure-application.test.ts`.
- In `applyFinishedCompost`, compute nutrients from `windrow.feedstockKg` with `calculateManureNutrients` and call `applyNutrients(field.soil, …)`, or add `compostNutrientCreditKgHa` to `AMENDMENT_PROFILES` and read it in agronomy. Return the actual ledger charge as `costCents`.
- Use `MANURE_INCORPORATION_LOSS.underFiveHours.fraction` for the default immediate-incorporation case; seed `manureKg` from `manureForDays(calibratedSpecies(speciesId), head, 1)`.
- Append a graded inventory lot on `haulManure(sell=true)` and route through sale accounting; price the harvest lot at `quantityLb × base_price × priceMultiplier` for a consistent NAV readout.
