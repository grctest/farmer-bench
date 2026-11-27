# Stage 2 — Bundle build

From a fixed `--seed 1` season, is a catalog bundle built with a canonical hash?

**What works [S/R].** `src/farmbench/catalog/loader.ts#buildCatalogBundle:286-334` assembles validated tables and sets `hash: hashCatalogBundle(bundle)` at `:332`; `createRun` consumes that loaded bundle (`src/farmbench/engine/facade.ts`), so a fixed seed loads a hashed catalog. `hashCatalogBundle:337-370` canonicalizes 30+ tables and is order-independent (`tests/unit/catalog/loader.test.ts:45-54` asserts reordered input hashes identically). Runtime probe: `bun run farmbench smoke --seed 1` completed through the normal loader path. `lat.md/catalog-domains.md:7` documents the bundle hash as the whole-bundle identity.

**What is broken [S].** The hash input list at `loader.ts:338-369` contains data tables (calendar, crops, products, ..., chains) but **not** `SOURCE_REGISTER`, `PROVISIONAL_REGISTER` or `REQUIRED_SOURCE_CONSTANT_IDS`. Those live in separate modules and are never passed to `buildCatalogBundle`. Therefore a bundle built from identical data but different tags produces the same hash. This is the central gap for "unsourced or untagged constants cannot reach a published run": the run's provenance `catalogHash` cannot reflect tag state.

**Fix.** Include a canonical tag digest in `hashCatalogBundle` (e.g. `provenance: canonicalHash({source: SOURCE_REGISTER, provisional: PROVISIONAL_REGISTER})`) or make the catalog bundle carry and hash a `provenanceBundle` field.
