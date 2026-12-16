# Stage 2 - Bundle build

## Is a catalog bundle built with a canonical hash?

**Yes (source-verified).**

- `src/farmbench/catalog/loader.ts#loadCatalogBundle` loads every domain and
  returns a `LoadedCatalogBundle` carrying `provenance` and `hash`.
- `buildCatalogBundle` (loader.ts:356-417) validates cross references and
  returns `{...tables, provenance: hashCatalogProvenance(), hash: hashCatalogBundle(bundle)}`.
- `hashCatalogBundle` (loader.ts:420-456) canonicalizes every table **and**
  `provenance: hashCatalogProvenance()` (455).
- `hashCatalogProvenance` (loader.ts:335-341) hashes
  `{sourceRegister: SOURCE_REGISTER, provisionalRegister: PROVISIONAL_REGISTER,
  requiredSourceConstantIds: REQUIRED_SOURCE_CONSTANT_IDS}`.

So a change to either register changes the bundle hash, and thus run
provenance. The bundle is deep-frozen before return (loader.ts:328).

## Fixed-seed relation

The catalog is seed-independent; it is loaded once and shared. The `--seed 1`
season uses the same bundle hash as any other seed.
