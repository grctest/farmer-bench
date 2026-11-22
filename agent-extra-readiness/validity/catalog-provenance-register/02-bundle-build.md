# Stage 2 — Bundle build

## Documented intent

`lat.md/catalog.md#Catalog bundle` says `loadCatalogBundle` loads every domain into a `LoadedCatalogBundle`, `buildCatalogBundle` assembles validated tables, and `hashCatalogBundle` computes a content hash that pins the exact data a run starts from. `lat.md/catalog.md#Catalog cache` says a path/mtime/size fingerprint caches the bundle without changing the hash.

## Probe (actually executed)

`runCli(['catalog','check'])` → `catalogHash: 22b2ffe4c777756b86348f4045a6e412b800cbe86c6566600582fe1c30c9c7cb`; counts: 20 calendar checkpoints, 15 crops, 11 product categories, 61 products, 4 price indices, 6 supplier policies, 6 unpriced requirements, 32 machines, 10 starting fleet, 6 parcels, 9 animals, 5 market channels, 14 grain-handling profiles. Direct `loadCatalogBundle({fresh:true})` in the probe returned the same hash.

## What works

- `src/farmbench/catalog/loader.ts:167 loadCatalogBundle` loads all 31 domains and calls `:286 buildCatalogBundle`; `:150 catalogFingerprint` sorts paths by code units and hashes path+mtime+size so edits invalidate the cache.
- `:286 buildCatalogBundle` runs `validateCrossReferences` (`:374`) and attaches `hash: hashCatalogBundle(bundle)` at `:332`.
- The build is deterministic: two independent loads produced the same 64-hex hash.

## What is broken or missing for an agent

- `buildCatalogBundle` never calls `assertSourceRegister` or `assertProvisionalCoverage`, although the docs frame the bundle as the provenance boundary. The bundle type (`loader.ts:68-125`) has no register/tag digest field.
- The bundle hash is a fingerprint of raw values, not of their tag status: a run started from a bundle with an untagged price gets a perfectly valid-looking hash (see stage 5/6).
- `runCatalogCommand` (`cli/commands/catalog.ts:3`) reports counts and hash only; an agent cannot distinguish a fully tagged bundle from an untagged one.

## Fix

Add a `registerDigest` field to `CatalogBundle` and compute it inside `buildCatalogBundle` using the frozen register rows; call the four register assertions there and fail the load on any missing coverage. Then have `runCatalogCommand` print the digest and a `registerOk` boolean.
