# Stage 5 — Hash binding

Does the catalog bundle hash actually bind the tagged constants used by the run?

**Source-verified [S].** `src/farmbench/catalog/loader.ts#hashCatalogBundle:337-370` canonicalizes a fixed list of catalog data tables: calendar, crops, products, equipment, parcels, animals, markets, certifications, community, labour, apiary, finance, grainHandling, events, documents, realism, sensors, varieties, water, landAuctions, runModes, negotiation, options, competitors, humanBaselines, climate, managementZones, genetics, ecosystemMarkets, supplyShocks, chains. `buildCatalogBundle:332` stores that digest as `bundle.hash`, which flows into run provenance (`ResultProvenanceSchema.catalogHash`, `src/farmbench/runner/results.ts:181`). `lat.md/provenance-integrity.md#Cross-linking:43-47` calls out the catalog hash as a bound field.

**What is broken [S].** The source and provisional registers are **not** in the hash input list. Editing a tag (`source`, `citation`, `confidence`, `url`, `owner`) or deleting a `REQUIRED_SOURCE_CONSTANT_IDS` row leaves `bundle.hash` unchanged, so the published run's `catalogHash` cannot prove which tags were in force. `src/farmbench/runner/difficulty.ts:187` calls `hashCatalogBundle` on a cloned bundle with modified events, but never on modified provenance.

**Fix.** Add a `provenance` field to `CatalogBundle` containing the canonicalized registers and include it in `hashCatalogBundle`; regenerate reference artifacts once after the schema change.
