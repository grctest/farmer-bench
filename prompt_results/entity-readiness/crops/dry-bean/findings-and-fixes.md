# Findings and fixes - dry beans

All findings are **source-verified** against the current `/workspace/farmer-bench` tree. No runtime probe was performed. Counts: 0 Critical, 2 High, 4 Medium, 4 Low.

---

## DRY-01 - `dry_batch` and the Night dryer refuse lb dry-bean lots, so the 35 C drying ceiling is unreachable

- **Severity:** High (near-critical)
- **Location:** `src/farmbench/tools/registry/storage.ts:1172-1185`; `src/farmbench/engine/drying.ts:783-802` (`dryGrainLot`); `src/farmbench/engine/automation-effects.ts:631` (Night dryer controller).
- **Claim vs current source:** Dry beans harvest at 16-22% (grain-handling profile) with 15% safe storage. The tool guard returns `NON_GRAIN_LOT` for `unit !== 'bu'`, `dryGrainLot` throws, and the Night controller filters non-bu lots. Dry-bean lots are minted in `lb` (`yield_ceiling` lb/ac). Therefore no drying path accepts them, and `DRY_BEAN_MAX_DRYING_AIR_TEMP_C`/`cropHeatDamageShare` inside the dry-bean branch of `dryGrainLot` are unreachable.
- **Why it matters:** The intended harvest -> dry -> store loop for the crop's normal moisture range is impossible. The wet clock, 1.25x storage-sensitive rot and mycotoxin accrue with only aeration as mitigation, and the documented 35 C ceiling cannot be verified or violated.
- **Exact fix:** Normalize pound grain lots to a bushel-equivalent before drying (the same 50 lb/bu conversion `grainNightShrinkLoss` uses), then convert the dried quantity back to pounds. In `dryGrainLot`, replace the `unit !== 'bu'` throw with a normalization for lots carrying a grain/oilseed handling class; in the storage tool guard admit those lots with the converted capacity; in the Night controller remove the `lot.unit !== 'bu'` filter for profile-backed grain lots.
- **Positive regression:** a 20% dry-bean lot (e.g. 30,000 lb = 600 bu-equivalent at 50 lb/bu) dries to 15%; the lot stays in `lb`, the wet clock clears, and the drying fee is charged on 600 bu.
- **Negative regression:** a 15% lot is `ALREADY_DRY` with no charge, and drying air above 35 C applies the bounded heat-damage step while 30 C does not.

---

## DRY-02 - `seed-dry_bean` at 1 c/seed x 105,000 seeds/ac costs $1,050/ac, above the $700/ac gross ceiling

- **Severity:** High
- **Location:** `src/farmbench/catalog/data/products/seed.json` (`seed-dry_bean`); `src/farmbench/catalog/economics.ts` (`FLOOR_PRICED_SEED_COST_SHARE`).
- **Claim vs current source:** The SKU is 1 c/seed with an explicit "provisional integer-cents floor, bulk bag pricing needs calibration" note. At 105,000 seeds/ac that is 105,000 c/ac. The crop's gross at the yield ceiling (2,000 lb x 35 c) is 70,000 c/ac.
- **Why it matters:** A single input costs more than the entire crop's maximum revenue, so no management or weather can make the entity profitable while the SKU is the purchase authority. The 10%-of-gross floor ($70/ac) is 15x lower.
- **Exact fix:** Calibrate a bulk-bag seed price per acre (or per pound with the seed count) for `seed-dry_bean` and regenerate the economics indicators; keep the floor only for genuinely unpriced inputs.
- **Positive regression:** a 105,000 seeds/ac planting order charges a per-acre cost consistent with the catalog margin table.
- **Negative regression:** an unpriced seed still falls back to the 10% floor rather than zero.

---

## DRY-03 - Zoned stand growth bypasses every daily quality channel on the default opening

- **Severity:** Medium
- **Location:** `src/farmbench/engine/agronomy.ts:2078-2120`; `src/farmbench/engine/crop-zones.ts:695-860`.
- **Claim vs current source:** `advanceAllZones` is called with kill-gate inputs but no `quality`; `advanceZoneTick` defaults every channel to 1. The default opening is zoned.
- **Why it matters:** Dry-bean drought, nutrient, pest, rotation and Sclerotinia-surrogate stresses never reduce zoned yield; only frost/heat gates and GDD apply.
- **Exact fix:** Supply a per-zone `quality` computed from the same authorities as the whole-field sample (soil water/nutrients, pest pressure, management/rotation), or route zones through the whole-field quality pipeline.
- **Positive regression:** a drought-stressed zoned stand accrues less biomass than an irrigated one.
- **Negative regression:** a healthy zone advances exactly as today.

---

## DRY-04 - Zoned harvest settlement omits the Sclerotinia disease branch

- **Severity:** Medium
- **Location:** `src/farmbench/engine/crop-zone-commit.ts:250-690` (`settleZonedHarvest`).
- **Claim vs current source:** The whole-field path (`crop-completion-harvest.ts:1029`) applies `dry_bean_sclerotinia`, the dry-bean spray window, protectant efficacy and `sclerotiniaTimingGrade`; the zoned path branches only for `winter_wheat`/`barley`.
- **Why it matters:** On the default zoned opening, a missed fungicide window and a wet stand cost nothing at harvest.
- **Exact fix:** Mirror the whole-field Sclerotinia block in `settleZonedHarvest` using the same helpers and the zone stand's `infectionPressure`/`leafWetnessHours`.
- **Positive regression:** a sprayed-in-window zoned lot loses less value than an unsprayed one with the same pressure.
- **Negative regression:** zero pressure leaves the factor at 1.

---

## DRY-05 - Published 0.875 final-stand fraction is not applied to dry-bean yield

- **Severity:** Medium
- **Location:** `src/farmbench/engine/crop-completion.ts:1002-1010`.
- **Claim vs current source:** The fraction is applied only for canola.
- **Why it matters:** Yield is priced on 100% of planted seed, ~14% above the catalog assumption.
- **Exact fix:** Generalize the `finalStandFraction` branch to every crop with a non-null fraction (or add dry_bean).
- **Positive regression:** 105,000 seeds/ac yields a ceiling reflecting 91,875 plants/ac.
- **Negative regression:** other crops are unchanged.

---

## DRY-10 - The dry-bean legume N credit is unreachable

- **Severity:** Medium
- **Location:** `src/farmbench/engine/crop-zones.ts:191-196` (`LEGUME_N_CREDIT_LB_AC`), `:1547`; `src/farmbench/engine/crop-completion-harvest.ts:624`; `src/farmbench/engine/crop-zone-commit.ts:635`.
- **Claim vs current source:** `LEGUME_N_CREDIT_LB_AC.dry_bean = 15`, but both writers of the harvest credit are gated on `crop.id === 'soybean'`.
- **Why it matters:** A harvested dry-bean stand returns no N credit to the next crop, though the engine publishes one and dry bean is a legume. The catalog's `nitrogen_credit_lb_ac` is null, a second inconsistency.
- **Exact fix:** Bank the credit for every crop with a positive `legumeNCreditForCrop` (or explicitly document why only soybean), and align the catalog row.
- **Positive regression:** after a dry-bean harvest the next crop's soil N is credited by 15 lb/ac once.
- **Negative regression:** a consecutive dry bean does not stack a second credit.

---

## DRY-06 - Market quote unit for dry bean is `bu` while its price and lots are pounds

- **Severity:** Low
- **Location:** `src/farmbench/engine/markets.ts:324-330`, `:379` (`DEFAULT_PRICE_PROFILES`); `src/farmbench/engine/market-system.ts:1460-1472` (`counterpartySalePriceCents`).
- **Claim vs current source:** `MARKET_PRICE_UNITS` has no dry_bean and the profile publishes no unit, so `marketPriceUnit('dry_bean')` is `bu`; the catalog price and lots are `lb`. `sell_spot` converts the catalog price to the lot unit, but unit-checked readers fail closed to 0.
- **Why it matters:** Latent trap for limit/quote paths.
- **Exact fix:** Add `dry_bean: 'lb'` to `MARKET_PRICE_UNITS`.
- **Positive regression:** a dry-bean limit order is no longer unit-rejected.
- **Negative regression:** grain crops stay `bu`.

---

## DRY-07 - Catalog declares no pollination effect but the engine applies a 0.6 pollination sensitivity

- **Severity:** Low
- **Location:** `src/farmbench/engine/bees.ts:634-660` (`CROP_POLLINATION`); `catalog/data/crops/dry_bean.json` (`pollination_effect: null`).
- **Claim vs current source:** `pollinationSensitivity('dry_bean')` is 0.6 while the catalog flag is null; the catalog consistency check only compares the `pollination_dependent` flag with the effect, not the bees table.
- **Why it matters:** `get_field_status.pollination` appears at flowering and hives change dry-bean yield up to +-9%, undocumented by the catalog.
- **Exact fix:** Either publish a `pollination_effect` (e.g. `light`) with the flag, or set the bees-table sensitivity to 0 for dry_bean; add a cross-reference test.
- **Positive regression:** the catalog and the engine agree on the sensitivity.
- **Negative regression:** an unrelated crop's sensitivity is unchanged.

---

## DRY-08 - `get_field_status` has no generic next-enabling-tool for the crop

- **Severity:** Low
- **Location:** `src/farmbench/tools/registry/observability.ts:497-1222`.
- **Claim vs current source:** Only block-specific hints exist.
- **Why it matters:** Material agent friction for a text-only agent.
- **Exact fix:** Add a derived `nextTool` per field row, validated through `validateRegisteredToolReference`.
- **Positive regression:** a mature dry-bean row returns `harvest_field`.
- **Negative regression:** no hint names an unregistered tool.

---

## DRY-09 - No dry-bean varieties exist in the engine or catalog

- **Severity:** Low
- **Location:** `src/farmbench/engine/varieties.ts#VARIETIES`; `catalog/data/varieties/varieties.json`.
- **Claim vs current source:** Neither table has a dry_bean row; `varietiesForCrop('dry_bean')` is empty.
- **Why it matters:** No maturity/resistance/seed-cost trade-off can be chosen.
- **Exact fix:** Add two provisional dry-bean varieties with catalog SKUs.
- **Positive regression:** selecting a variety changes staged maturity and sensitivity.
- **Negative regression:** a variety-less run keeps today's behavior.

---

## Shared positive regression scenarios

- A full dry-bean year on a fixed seed completes: plant -> grow -> harvest in pounds -> dry -> store -> sell, with a balanced ledger and reconciling NAV.
- Replaying the same seed and calls yields identical state hashes.
- A second dry-bean crop in year 3 harvests a distinct year-stamped lot.

## Shared negative regression scenarios

- A caller price never changes dry-bean sale cash.
- A preceding sunflower raises Sclerotinia pressure for the next dry bean; a preceding corn does not.
- A 25% moisture lot pays zero and is not sold.
