# Stage 2 — Terms

Question: are `SPECIALTY_PROGRAMME_TERMS` the real catalog terms the tool uses, not a copied
constant?

## What works

- **source-verified** There is exactly one terms table:
  `src/farmbench/engine/specialty-contracts.ts#SPECIALTY_PROGRAMME_TERMS` (`:667-1029`).
  Every live consumer imports that same constant rather than a copy:
  - `tools/registry/markets-specialty.ts` (`sign`, `file`, `sample`, `settle`, `get_specialty_terms`);
  - `engine/market-system.ts#limitOrderFillHandling` (`:1586-1599`);
  - `engine/input-market.ts#refugeRequirementForSeedProduct` (`:1182-1194`);
  - `tools/registry/observability.ts` (`:1812-1818`).
- **source-verified** Programme-specific derived values come from the table, not from caller
  input: `specialtyProgrammePremiumCentsPerBu`, `specialtyProgrammeUnit`,
  `specialtyProgrammeDeliverySlots`, `specialtyProgrammeRecurring`,
  `specialtyShortfallCents`, `specialtyProgrammeAcceptsCrop` (`specialty-contracts.ts:1044-1146`).
- **source-verified** Signing stores the engine premium on the contract
  (`markets-specialty.ts:503`), and the settlement premium is re-read from the table
  (`:1354-1358`), so the contract and the settlement cannot disagree through a caller mark.

## What is broken or missing for an agent

- **source-verified** The terms are engine code, not catalog data. There is no specialty
  programme domain under `src/farmbench/catalog/data/` (checked: animals, apiary, calendar,
  certifications, chains, climate, community, competitors, crops, documents, ecosystem-markets,
  equipment, events, finance, genetics, grain-handling, human-baselines, labour, land-auctions,
  management-zones, markets, negotiation, options, parcels, products, realism, run-modes,
  sensors, supply-shocks, varieties, water) and no schema validates the table. A premium or
  document change is a code change, contrary to the catalog-as-data contract in
  `lat.md/catalog-domains.md`.
- **source-verified** Two derivative tables are hand-copied:
  `tools/registry/observe.ts#SPECIALTY_CONTRACT_DOC_ROWS` (`:173-191`) repeats the documents of
  3 of 14 programmes, and `engine/input-market.ts#REQUIRED_REFUGE_PCT` (`:1158`) repeats
  `specialty-contracts.ts#REFUGE_REQUIRED_PCT` (`:408`) with a sync comment but no assertion.
- **source-verified** `refuge_record` is the only document id that would activate the refuge
  gate (`specialty-contracts.ts:1241-1249`), but no terms row lists it
  (`SPECIALTY_PROGRAMME_TERMS` documents), so the 20% refuge requirement is never required by
  any published programme; `engine/input-market.ts#refugeRequirementForSeedProduct`
  (`:1167-1206`) therefore only fires if a document named `*refuge*` were filed, which
  `file_specialty_document` cannot do.
- **source-verified** `get_crop_guide` maps programmes to crops by substring
  (`observability.ts:1812-1818`, `terms.programmeId.includes(catalogCrop.id)`), so the
  `florist_recurring` programme never appears for `cut_flowers`, and any programme whose id
  does not contain the crop id is silently omitted.

## Fix

1. Move `SPECIALTY_PROGRAMME_TERMS` into a versioned catalog domain
   (`catalog/data/specialty/programmes.json`) with a TypeBox schema and bundle cross-reference
   checks, or record the exception explicitly in `lat.md/catalog-domains.md`.
2. Delete `SPECIALTY_CONTRACT_DOC_ROWS` and project document rows from the terms table; add an
   assertion that `REQUIRED_REFUGE_PCT === REFUGE_REQUIRED_PCT` (or import the engine constant
   from a dependency-free leaf).
3. Decide whether refuge is a real programme obligation: either add `refuge_record` to the
   trait-seed programmes' document lists, or drop the gate and the 20% readout.
4. Replace the substring match with `allowedCropIds`/an explicit programme→crop map
   (`observability.ts:1812-1818`).

Evidence: **source-verified**.
