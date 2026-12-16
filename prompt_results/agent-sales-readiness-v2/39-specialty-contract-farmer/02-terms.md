# Stage 2 — Terms

Question: are `SPECIALTY_PROGRAMME_TERMS` the real catalog terms the tool uses, not a copied constant?

## What works

- **source-verified** `SPECIALTY_PROGRAMME_TERMS` is defined once in
  `src/farmbench/engine/specialty-contracts.ts:667` and read by every specialty helper
  (`specialtyProgrammeTerms`, `specialtyIdentityGates`, `specialtyProgrammePremiumCentsPerBu`,
  `specialtyProgrammeUnit`, `specialtyProgrammeDeliverySlots`, `specialtyShortfallCents`) and by the tool
  registry (`markets-specialty.ts`).
- **source-verified** The fields are typed (`SpecialtyProgrammeTerms`, `specialty-contracts.ts:520-560`)
  and include the documents the settlement path enforces.
- **source-verified** There is no duplicate table in the catalog: `src/farmbench/catalog/data/` contains
  no programme rows for `ip_corn`/`malting_barley`; the catalog carries products, markets, grain handling
  and documents, not specialty programmes.

## What is broken

- **source-verified** The terms are engine code, not catalog data, despite the comment "mirrors the
  offers rows". A catalog edit cannot change a premium, document list or tolerance; only a code change
  can. That is the opposite of the "catalog is the data contract" principle stated in
  `lat.md/catalog-domains.md`.
- **source-verified** No loader validates the terms table for duplicate programme ids or premium bounds.

Fix: move the programme rows into a versioned catalog domain with a schema and cross-reference checks, or explicitly document that specialty terms are engine policy.
