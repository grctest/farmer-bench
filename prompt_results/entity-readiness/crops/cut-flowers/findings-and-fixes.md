# Findings and fixes — Cut flowers (cut_flowers)

Severity scale: Critical (core-loop blocker, state corruption, harness crash, money mint); High (advertised capability dead, materially misleading, economically exploitable, major compliance gap); Medium (partial mechanic, hidden state, material agent friction); Low (localized schema/doc/helper drift).

## CF-01 — Prompt premise 'cut_flowers does not exist' is stale (High)

**Evidence:** `src/farmbench/catalog/schemas.ts:43-61` lists 17 crop ids including `cut_flowers` at :59; `FLOWER_CROP_IDS` at :68 includes it; `catalog/data/crops/cut_flowers.json` is a complete row; `catalog/crops.ts#assertFlowerCropContract:140-177` validates it at load; `engine/crop-completion.ts#applyFlowerHarvestCompletion:1250-1430` settles its cuts. The prompt's Critical-absence claim is historical, not source-verified.

**Exact fix:** Update `prompts/plan-prompt/crops-16-cut-flowers.md` (and any linked lat claim) to describe the implemented flower crop rather than directing auditors to record a Critical absence; keep the four checks (id, Celsius per-cut GDD, flowering gate, bunch unit) as verification targets.

**Positive regression scenario:** An auditor reads the 17-id catalog and resolves `cut_flowers` through `findCropDefinition` and `loadCropCatalog`.

**Negative regression scenario:** Removing the `cut_flowers` JSON row must make `loadCropCatalog` fail the 17-item schema minimum and the flower contract.

## CF-02 — Display name and published magnitudes differ from the prompt (Medium)

**Evidence:** `catalog/data/crops/cut_flowers.json:3` name is 'Annual cut flowers (mixed bedding)', not 'Cut flowers — repeat-cut bouquet flowers'. Source GDD is 5/30 C, 650 per-cut C-days; 4 cuts 6/1-6/20, 7/1-7/20, 8/1-8/20, 9/1-9/20; 12,000 bunch/ac; 650c/bunch; 45,000 seeds/ac; 0.82 stand. Prompt's identity claim is stale even though its structural claims (four cuts, per-cut Celsius, flowering, bunch) hold.

**Exact fix:** Update the prompt's identity table to the current catalog values, or change `src/farmbench/catalog/data/crops/cut_flowers.json#name` and price/yield rows if the prompt is the intended authority.

**Positive regression scenario:** `get_crop_guide` publishes the exact catalog name and four cut windows.

**Negative regression scenario:** A caller label cannot override the catalog name or bunch price at sale.

## CF-03 — No cooler asset with bunch capacity; decay is lot-local (Medium)

**Evidence:** `engine/infrastructure-assets.ts#INFRASTRUCTURE_ASSET_KINDS:134-147` has no cooler/cold-store kind, and no flower cooler appears in `catalog/data/equipment.json`. Nightly decay is real on the lot (`crop-quality.ts#advanceStoredCropQuality:1019-1079`) using persisted `holdingTempC`/`holdingRhPct`, but there is no capacity gate in bunches; markets use `capacity_unit: bunch` (`catalog/data/markets/markets.json:96,113`).

**Exact fix:** Add a `flower_cooler` kind to `src/farmbench/engine/infrastructure-assets.ts#INFRASTRUCTURE_ASSET_KINDS` and a `storageCapacityAvailable` check keyed to `FLOWER_SALE_UNIT` in `src/farmbench/engine/storage-logistics.ts`, called from the post-cut cooling step in `src/farmbench/engine/crop-completion.ts#applyFlowerHarvestCompletion`.

**Positive regression scenario:** A 13,000-bunch lot into a 12,000-bunch cooler is refused with an enabling tool and leaves the windrow intact.

**Negative regression scenario:** A warm-held lot still downgrades monotonically from florist_a toward cull and prices lower.
