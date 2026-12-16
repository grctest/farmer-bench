# Stage 2 — Catalog load

Question: trace `hashCatalogBundle` to confirm a bundle has a stable identity independent of state.

## What works

- `src/farmbench/catalog/loader.ts#hashCatalogBundle` hashes all domain tables through `canonicalHash`, so the bundle hash depends only on catalog content and key-independent ordering (source-verified).
- `loadCatalogBundle` caches by a path/mtime/size/content fingerprint and reconciles the cached bundle against its stored hash, so an edited JSON cannot serve a stale bundle while the hash stays honest (`catalog.md#Catalog cache`).
- The bundle is frozen before return.

## What is broken or missing

- Nothing; the hash is the identity used to bind runs (Stage 5).

## Evidence

- Source-verified: `loader.ts#hashCatalogBundle`, `#loadCatalogBundle`.
