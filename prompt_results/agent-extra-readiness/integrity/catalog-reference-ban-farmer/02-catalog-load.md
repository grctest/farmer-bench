# Stage 2 — Catalog load

**Design claim.** `lat.md/catalog-domains.md#Registers and realism data`: `hashCatalogBundle` canonicalizes all tables into one content hash so an edit to any domain is visible in run provenance.

**Source-verified implementation.** `src/farmbench/catalog/loader.ts#buildCatalogBundle` sets `hash: hashCatalogBundle(bundle)` at `:332`. `hashCatalogBundle` (`:337-...`) returns `canonicalHash({calendar, crops, products, equipment, parcels, animals, markets, certifications, community, labour, apiary, …})` — a domain-versioned SHA-256 over canonical bytes (`core/canonical.ts#canonicalHash:37-45`), independent of key insertion order. `loadCatalogBundle` runs all loaders in `Promise.all` then cross-checks references (`lat.md/catalog-loaders.md`: "a catalog that passes its own loader can still fail assembly").

**Live callers.** `public/catalog.ts:72` re-export; `runner/difficulty.ts:187` hashes a cloned events bundle for difficulty fingerprints; `buildCatalogBundle` itself produces `bundle.hash`, consumed by `restoreRun` (`facade.ts:229`), manifest writing (`run-manifest.ts:61`), and result provenance (`runner/results.ts`).

**What works.** A catalog edit changes `bundle.hash` deterministically, and the hash is bound into run state/provenance at restore/commit. `clearCatalogCache` (`loader.ts`) exists only to reset the bundle cache for tests that rewrite JSON on disk.

**What is broken/missing.** The hash binds the *loaded* bundle; it does not itself prove state holds no live objects. That is the guard's job (Stage 4). No agent-facing tool surfaces the hash.

**Fix.** Expose `bundle.hash` via `get_catalog_binding` and keep the `restoreRun` hash check as the authoritative reload binding.

**Evidence class:** source-verified. No runtime probe run.
