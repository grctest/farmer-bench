# Findings and fixes — `flower_seed_and_plugs`

## F-01 — No plug SKU / plug-tray unit (High)
`seed.json` has seed SKUs only; no plug or tray row exists anywhere in the catalog.
- **Fix.** Add distinct `plug-cut_flowers` / `plug-sunflower_flowers` products with validated unit (tray/cell) and price, or remove the plug claim from the design docs.
- **Positive regression.** A plug SKU orders, delivers and plants with a plug-specific unit and population.
- **Negative regression.** A plug lot cannot be ordered as seeds/ac.

## F-02 — No flower variety rows (High)
`varieties.json` (9 ids) and engine `VARIETIES` (13 rows) contain no `cut_flowers` or `sunflower_flowers` rows, so `varietiesForCrop` / `rankVarieties` return empty for both.
- **Fix.** Add at least one catalog and one engine variety per flower crop with GDD/maturity offsets.
- **Positive regression.** `rankVarietiesCanonical({cropId:'cut_flowers'})` returns ranked choices.
- **Negative regression.** No silent fallback to a generic seed variety.

## F-03 — Population has no stand consumer (High)
Bands and seeds/ac rates resolve, but `seedPopulationForCrop` is called only for canola (crop-completion.ts:943); `createCropStand` (phenology.ts:352) has no population input.
- **Fix.** Thread planted/final-stand population into `CropStandInput` at crop-completion.ts:1012 and crop-zones.ts:497 and use it in emergence/yield.
- **Positive regression.** 45,000 vs 18,000 seeds/ac produce distinct persisted stands.
- **Negative regression.** Out-of-band rates are rejected or discounted.

## F-04 — No flower-specific saved-seed/identity rule (Medium)
Generic `LICENSE_REQUIRED` gate is live, but no cut-flower hybrid saved-seed or relicensing restriction exists.
- **Fix.** Add a flower-crop branch in `seedLotPlantingEligibility` (varieties.ts:333) keyed on `FLOWER_CROP_IDS`.
- **Positive regression.** Saved cut-flower hybrid lot is refused with a specific code.
- **Negative regression.** Certified lot remains plantable.

## F-05 — Prompt premise stale (Low)
The prompt states no flower SKUs/crops/populations exist; current source has all three. Audit conclusions were re-derived from source, not from that premise.
- **Fix.** Refresh the prompt/design note to distinguish seed SKUs (present) from plug SKUs and varieties (absent).
- **Positive regression.** Catalog lint enumerates both flower seed SKUs.
- **Negative regression.** No audit records a false "missing SKU" finding.

## Non-findings
Ordering/quote/lead/deposit, stock caps, delivery/lot creation, cross-crop identity gate, bunch-basis economics, single posting and invariant coverage are source-live.
