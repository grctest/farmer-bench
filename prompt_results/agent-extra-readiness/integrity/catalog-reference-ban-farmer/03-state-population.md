# Stage 3 — State population

Do tools that copy catalog data into state store only ids?

**What works (`source-verified`).** `src/farmbench/engine/state/catalog-reference.ts#assertNoCatalogReferences` (`:58-68`) throws when `sharedCatalogReferences` finds any object identity shared between state and catalog. `detachCatalogReferences` (`:76-132`) clones shared leaves at commit boundaries. Live callers: `facade.ts:186,236,246,274,316,322` and `dispatcher.ts:375` (createSession). `lat.md/state-seams.md#Catalog references` matches the implementation for the currently loaded bundle.

**What is broken/missing (`source-verified`).** Detection is identity-only (`:35-55`) and `detachCatalogReferences` likewise skips objects from a different `CatalogBundle` instance (`:77,81`). See F1. The guard is not invoked inside `invokeToolCore` (`:918`), so a handler can embed a reference mid-session until the next phase boundary (F2).

**Fix.** Structural shape check and per-invoke guard. See F1/F2 in `findings-and-fixes.md`.
