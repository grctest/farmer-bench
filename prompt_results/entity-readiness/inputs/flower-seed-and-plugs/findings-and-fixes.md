# Findings and fixes — Flower seed and plug SKUs (renewed analysis, 2026-11-30 current-source trace)

Scope: only Flower seed and plug SKUs. Re-derived from current `src/` by direct symbol/caller reads; claims are `source-verified` unless marked `committed-artifact`. No live model provider, `bun test`, or full suite was run, and dispatcher success is **not runtime-probed**. 1 prior finding(s) resolved since the prior audit; 5 finding(s) remain open.

## Open findings

### F-01 — High — High — No plug SKU / plug-tray unit [High]

- **Evidence (SV):** `seed.json` has two seed SKUs only; no plug/tray product row exists in `catalog/data/products/*`. The prompt’s plug identity and unit cannot be ordered or planted.
- **Exact fix:** Add distinct `plug-cut_flowers` / `plug-sunflower_flowers` products with a validated tray/cell unit and price, or remove the plug claim from the design docs.
- **Symbol targets:** `catalog/data/products/seed.json; catalog/products.ts#loadProductCatalog; catalog/schemas.ts`
- **Positive regression:** A plug SKU orders, delivers and plants with a plug-specific unit and population.
- **Negative regression:** A plug lot cannot be ordered as seeds/acre or substituted for a seed SKU.

### F-02 — High — High — No flower variety rows [High]

- **Evidence (SV):** No `cut_flowers`/`sunflower_flowers` rows exist in `catalog/data/varieties.json` or engine `VARIETIES`, so `varietiesForCrop`/`rankVarieties` return empty for both crops.
- **Exact fix:** Add at least one catalog and one engine variety per flower crop with GDD/maturity offsets.
- **Symbol targets:** `catalog/data/varieties.json; engine/varieties.ts#varietiesForCrop/#rankVarieties`
- **Positive regression:** `rankVarieties` returns ranked, distinct choices for each flower crop.
- **Negative regression:** No silent fallback to a generic seed variety for a flower crop.

### F-03 — Medium — Medium — Flower population has no persisted stand consumer [Medium]

- **Evidence (SV):** Bands (30k–80k, 12k–35k seeds/ac) and crop rates resolve, but `seedPopulationForCrop` is called only for canola (crop-completion.ts:883). `createCropStand` stores `populationFactor` from seedUnits/targetUnits, not from the flower population row.
- **Exact fix:** Thread the resolved flower population into `CropStandInput` (phenology.ts:254) at crop-completion.ts:883 and crop-zones.ts, and use it in emergence/yield.
- **Symbol targets:** `catalog/seed-populations.ts#seedPopulationForCrop; engine/crop-completion.ts:883; engine/phenology.ts#createCropStand`
- **Positive regression:** 45,000 vs 18,000 seeds/ac produce distinct persisted flower stands.
- **Negative regression:** Out-of-band rates are rejected or discounted rather than silently planted.

### F-04 — Medium — Medium — No flower-specific saved-seed / identity rule [Medium]

- **Evidence (SV):** The generic `SEED_LICENSE_REQUIRED` gate is live, but `seedLotPlantingEligibility` (varieties.ts:334) has no flower-branch restriction on saving or relicensing a cut-flower hybrid.
- **Exact fix:** Add a flower-crop branch keyed on `FLOWER_CROP_IDS` (schemas.ts:68) in `seedLotPlantingEligibility`.
- **Symbol targets:** `engine/varieties.ts#seedLotPlantingEligibility; catalog/schemas.ts#FLOWER_CROP_IDS`
- **Positive regression:** A saved cut-flower hybrid lot is refused with a specific code.
- **Negative regression:** A certified flower lot remains plantable.

### F-05 — Low — Low — Prompt premise is stale [Low]

- **Evidence (SV):** The prompt asserts no flower seed SKUs, no crops and no population rows. Current source has two seed SKUs, both crop ids and both population bands; plug SKUs and varieties remain absent. The audit re-derived status from source instead of the premise.
- **Exact fix:** Refresh the prompt/design note to distinguish seed SKUs (present) from plug SKUs and varieties (absent).
- **Symbol targets:** `prompts/plan-prompt/inputs-09-flower-seed-and-plugs.md (reference only; not modified)`
- **Positive regression:** Catalog lint enumerates both flower seed SKUs and both flower crops.
- **Negative regression:** No audit records a false "missing SKU/crop/population" finding.

## Resolved since the prior audit

| Prior ID / item | Prior claim | Current resolution (exact symbol) | Evidence |
|---|---|---|---|
| Planting identity / seed consumption | previously reported | `seedProductIdForCrop`, `requireSeedInventoryForPlantOrder`, `consumeSeedInventoryForPlantOrder` and at-most-once seed-expense posting; `solarGddModifier`/`stageForStandGdd` (`phenology.ts`) | source-verified |

## Finding inventory

| ID | Severity | Status |
|---|---|---|
| F-01 | High | OPEN — High — No plug SKU / plug-tray unit [High] |
| F-02 | High | OPEN — High — No flower variety rows [High] |
| F-03 | Medium | OPEN — Medium — Flower population has no persisted stand consumer [Medium] |
| F-04 | Medium | OPEN — Medium — No flower-specific saved-seed / identity rule [Medium] |
| F-05 | Low | OPEN — Low — Prompt premise is stale [Low] |

Verdict: **Partially functional**. Technical support is source-verified; economic viability is not runtime-established because no fixed-seed dispatcher run was authorized.

