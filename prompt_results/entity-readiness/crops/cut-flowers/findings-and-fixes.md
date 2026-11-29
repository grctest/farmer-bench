# Findings and fixes — Cut flowers (`cut_flowers`)

Severity rubric: **Critical**, **High**, **Medium**, **Low** as defined by the prompt. Every current finding is **source-verified** against the current tree; prior folder text is a `committed-artifact` (2026-11-28) used only to preserve IDs. No runtime probe was run.

## CF-01 — Cooler asset now exists, but no hard cooling gate at harvest

**Severity:** Medium. **Evidence class:** source-verified.

**Evidence:** The prompt's premise 'no cooler state' is resolved: `flower_cooler` is a tracked `INFRASTRUCTURE_ASSET_KINDS` entry (infrastructure-assets.ts:137-152) with `buildFlowerCoolerStructure` (:423), `flowerCoolingGate` (:305), `flowerCoolerCapacityGate` (:379) and a live `hold_flowers` action of `manage_storage` (tools/registry/storage.ts:1518,1537; handler :1043-1143) that ignores caller setpoints. However, `applyFlowerHarvestCompletion` (crop-completion.ts:1190-1417) mints the bunch lot without requiring cooling; an unheld lot decays from `NO_COOLER_TEMPERATURE_C = 24` / `NO_COOLER_RH_PCT = 55` (flower-quality.ts:130-131). The hard gate exists after cutting, not right after cutting.

**Exact fix:** In `crop-completion.ts#applyFlowerHarvestCompletion`, stamp holding conditions from a persisted cooler or return `COOLING_REQUIRED` with an enabling tool before minting the lot; retain the post-harvest capacity gate.

**Regression scenarios:**

- Positive: A cut booked into a 2 °C cooler keeps florist_a through the first night.
- Negative: A cut with no cooler booking is refused non-destructively and the stand remains available for the next window.

## CF-02 — Prompt identity and magnitude claims are stale; absence premise resolved

**Severity:** Medium. **Evidence class:** source-verified.

**Evidence:** The prompt says `cut_flowers` does not exist and uses display name 'Cut flowers — repeat-cut bouquet flowers'. Current source has `CROP_IDS` entry (schemas.ts:59), `FLOWER_CROP_IDS` (:68) and catalog name 'Annual cut flowers (mixed bedding)' with 5/30 °C, 650 per-cut °C-days, four Jun–Sep windows, 12,000 bunch/ac, 650¢/bunch, 45,000 seeds/ac and 0.82 stand (cut_flowers.json). The absence premise is historical; only the identity/magnitude text is stale.

**Exact fix:** Update the prompt's identity table and remove the absence premise; do not reintroduce it. The catalog is authoritative.

**Regression scenarios:**

- Positive: `get_crop_guide` publishes the exact catalog name, four windows, bunch unit and price.
- Negative: A caller label cannot override the catalog name, grade or bunch price at sale.

## CF-03 — Prompt expects a dedicated flower-cut operation; source uses generic harvest

**Severity:** Low. **Evidence class:** source-verified.

**Evidence:** No `cut_flowers` operation exists in `WORK_ORDER_OPERATIONS`; the real cut gate is `flower_cutter.crop_scope` (equipment.json:741-770) read by `machine-capability.ts#headerCoversCrop` and `applyFlowerHarvestCompletion` (crop-completion.ts:1190). The prompt cites a dedicated flower-cut operation and those symbols as missing. Source-verified doc drift, not a missing mechanic.

**Exact fix:** Correct the prompt's section-4 symbol table to name `machine-capability.ts#harvestImplementCoversCrop`/`headerCoversCrop` and `crop-completion.ts#applyFlowerHarvestCompletion`.

**Regression scenarios:**

- Positive: A grain header on a flower block is refused at activation.
- Negative: A scoped flower cutter with a bound crew mints one integer bunch lot per cut.

## CF-04 — Persisted cut counter is not published in get_field_status

**Severity:** Medium. **Evidence class:** source-verified.

**Evidence:** `createFlowerCuttingState` persists `cutsThisYear` (flower-contract.ts:162-185) and `applyFlowerHarvestCompletion` increments it (:1325-1356), but `get_field_status` publishes only generic stand fields plus `predictedFloweringDay` (observability.ts:635); the flower-specific observation block is absent, and `cutIndex` at :877 belongs to the perennial/alfalfa branch. The prompt requires the current cut number (1–4) and GDD-to-next-cut. Source-verified observation gap.

**Exact fix:** Publish `cutsThisYear`, `expectedCutsPerYear`, GDD-to-next-cut and the next enabling tool for flower stands in `tools/registry/observability.ts#get_field_status` (and the matching `observe-views` slice).

**Regression scenarios:**

- Positive: Field status shows cut 2/4 with GDD-to-next-cut and a `harvest_field` enabling tool.
- Negative: Removing the persisted flowerCutting state makes the gate throw rather than silently allowing a fifth cut.

## Now-fixed items (removed from the current finding count)

- **Prompt premise resolved (source-verified):** `cut_flowers` now exists in `CROP_IDS` (schemas.ts:59), `FLOWER_CROP_IDS` (:68), a complete catalog row (cut_flowers.json), `assertFlowerCropContract` (catalog/crops.ts) and `applyFlowerHarvestCompletion` (crop-completion.ts:1190). The prior Critical/High absence findings are removed, not carried forward.
- Per-cut Celsius GDD, `flowering` maturity gate and four-cut counter are live (cut_flowers.json:6-21; phenology.ts#flowerCutCycleForYear/#flowerStandHarvestReady; crop-completion.ts:1212-1222,1325-1356) — source-verified.
- Bunch unit, florist_a/b/c/cull grades and bushel-refusal gates are live (flower-contract.ts:25,33; grade-discounts.ts; market-sale-paths.ts#bushelOnlyLotBlock; harvest.ts#harvestToInventory) — source-verified.
- **Old CF-01 resolved (source-verified):** a `flower_cooler` asset kind, capacity gate and `hold_flowers` handler now exist (infrastructure-assets.ts:137,305,379,423; storage.ts:1518,1537,1043-1143). Only the immediately-after-cut gate remains open (current CF-01).
