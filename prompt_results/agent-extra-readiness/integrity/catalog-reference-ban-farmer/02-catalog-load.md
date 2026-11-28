# Stage 2 — Catalog load

Does a catalog bundle have a stable identity independent of state?

**What works (`source-verified`).** `src/farmbench/catalog/loader.ts#hashCatalogBundle` (`:364`) produces a canonical hash, used as `bundle.hash` at `:359`. `lat.md/catalog-loaders.md` documents the load-and-hash path; `lat.md/provenance-integrity.md#Manifest and result sealing` documents its use in manifests. `src/farmbench/engine/facade.ts#restoreRun` binds `catalogHash` (`:229,250`).

**What is broken/missing (`source-verified`).** The guard's object set is keyed by bundle object identity, not by hash (F1): `CATALOG_OBJECT_SETS` is a `WeakMap` keyed by the exact bundle object (`catalog-reference.ts:35-45`). A reloaded bundle with a different identity is not covered even if its hash is identical.

**Fix.** Add a structural shape check, or make detection hash-based/structural rather than identity-only. See F1 in `findings-and-fixes.md`.
