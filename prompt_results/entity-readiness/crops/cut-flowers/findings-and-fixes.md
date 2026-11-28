# Findings and fixes — Cut flowers — repeat-cut bouquet flowers (`cut_flowers`)

Severity scale: **Critical** (core-loop blocker, state corruption, harness crash, money mint); **High** (advertised capability dead, materially misleading, economically exploitable, major compliance gap); **Medium** (partial mechanic, hidden state, material agent friction); **Low** (localized schema/document/helper drift).

Every finding below was re-derived from the **current working-tree source** by direct reads. Prior audit text in this folder was treated as a dated committed artifact only, never as proof of current status. No runtime probe was run (no operator authorization for a dispatcher/model probe); no source, test, catalog, config, prompt or `lat.md/` file was modified.

## Open findings

### CF-01 — No cooler asset kind or bunch-capacity gate for the cold chain (Medium)

**Status:** open

**Evidence (source-verified):** `INFRASTRUCTURE_ASSET_KINDS` lists ditch..generator with no cooler/cold-store kind (infrastructure-assets.ts:134-147). Bunch lots decay nightly from persisted holdingTempC/holdingRhPct (crop-quality.ts:1019-1079) and can be stored, but `storageCapacityAvailable` is unit-agnostic (storage-logistics.ts:371-376) and the bin-full gate in the grain completion only counts `capacityUnit === "bu"` structures (crop-completion.ts:1538-1556). No flower-cooler capacity refusal was found. Source-verified absence.

**Exact fix:** Add a `flower_cooler` kind to `src/farmbench/engine/infrastructure-assets.ts#INFRASTRUCTURE_ASSET_KINDS` and a `FLOWER_SALE_UNIT`-keyed capacity call to `src/farmbench/engine/storage-logistics.ts#storageCapacityAvailable`, invoked from `src/farmbench/engine/crop-completion.ts#applyFlowerHarvestCompletion` before the lot is accepted.

**Positive regression scenario:** A 13,000-bunch cut into a 12,000-bunch cooler is refused with an enabling tool and the stand is not consumed.

**Negative regression scenario:** A warm-held lot still downgrades monotonically florist_a→cull and settles strictly less.

### CF-02 — Prompt identity and published magnitudes are stale (Medium)

**Status:** open

**Evidence (source-verified):** cut_flowers.json#name is "Annual cut flowers (mixed bedding)" (:3), not the prompt's "Cut flowers — repeat-cut bouquet flowers". Source GDD is 5/30 °C, 650 per-cut °C-days (:16-21), cuts 6/1-6/20, 7/1-7/20, 8/1-8/20, 9/1-9/20 (:6-15), 12,000 bunch/ac (:41), 650¢/bunch (:44-48), 45,000 seeds/ac and 0.82 stand (:33-34). The prompt's structural claims (four cuts, per-cut Celsius, flowering maturity, bunch unit) hold. Source-verified/historical prompt drift.

**Exact fix:** Update `prompts/plan-prompt/crops-16-cut-flowers.md` identity table to the current catalog values; do not reintroduce the absence claim.

**Positive regression scenario:** get_crop_guide publishes the exact catalog name, four windows and 12,000 bunch/ac.

**Negative regression scenario:** A caller label cannot override the catalog name or bunch price at sale.

### CF-03 — Prompt expects a dedicated flower-cut work-order operation; source uses generic harvest + capability gate (Low)

**Status:** open

**Evidence (source-verified):** No `cut_flowers` operation exists in `WORK_ORDER_OPERATIONS`; the real gate is the scoped `flower_cutter` check in `scheduler/machine-capability.ts:652-690` plus `flowerHarvestHeaderAllowed` (application-constraints.ts:1300) and catalog `flower_cutter.crop_scope`. `applyFlowerHarvestCompletion` (crop-completion.ts:1250-1422) is the live handler. Source-verified doc drift, not a missing mechanic.

**Exact fix:** Correct the prompt's section-4 symbol table to name `scheduler/machine-capability.ts#harvestImplementCoversCrop` and `crop-completion.ts#applyFlowerHarvestCompletion` as the cut gate/handler.

**Positive regression scenario:** A combine header bound to a flower block is refused at activation with "grain combine header cannot harvest ornamental flowers".

**Negative regression scenario:** A scoped flower cutter with a bound crew passes the gate and mints one bunch lot per cut.

### CF-04 — Post-cut cooling is not a hard gate before the lot is booked (Medium)

**Status:** open

**Evidence (source-verified):** `applyFlowerHarvestCompletion` validates grade/handling class and mints the lot (crop-completion.ts:1326-1385) but no immediate-cooling prerequisite was found; decay starts on the next `advanceStoredCropQuality` call from persisted holding conditions (crop-quality.ts:1036-1049). A warm first night is priced after the fact rather than refused. Source-verified from the paths read.

**Exact fix:** In `src/farmbench/engine/crop-completion.ts#applyFlowerHarvestCompletion`, stamp the lot's `holdingTempC`/`holdingRhPct` from a persisted cooler and require a cooling work order before accepting the bunch lot, returning `COOLING_REQUIRED` with an enabling tool otherwise.

**Positive regression scenario:** A cut booked into a 2 °C cooler keeps florist_a grade through night 1.

**Negative regression scenario:** A cut with no cooler booking is refused non-destructively and the stand remains available for the next cut window.

## Resolved / now-fixed since the prior audit

- **CF-R1 — cut_flowers exists in current source — prompt absence premise is historical** (source-verified): CROP_IDS includes cut_flowers (schemas.ts:59), FLOWER_CROP_IDS (:68), complete catalog row (cut_flowers.json:1-62), `assertFlowerCropContract` (catalog/crops.ts:140-177), `applyFlowerHarvestCompletion` (crop-completion.ts:1250-1422).
- **CF-R2 — Per-cut Celsius GDD, flowering gate and four-cut counter are live** (source-verified): cut_flowers.json:6-21; phenology.ts#flowerCutCycleForYear:292 / #flowerStandHarvestReady:313; crop-completion.ts:1272-1282 re-checks readiness and throws outside the window; :1386-1419 increments cutsThisYear and regrows the stand.
- **CF-R3 — Bunch unit, florist grades and bushel-refusal are live** (source-verified): flower-contract.ts#FLOWER_SALE_UNIT:25; grade-discounts.ts:61-64 (florist_a/b/c/cull); market-sale-paths.ts:38-71 refuses bushel-only outlets for bunch lots; harvest.ts:1366-1385 mints a `bunch` lot.

## Finding count

Open: **4**. Resolved/now-fixed: **3**.
