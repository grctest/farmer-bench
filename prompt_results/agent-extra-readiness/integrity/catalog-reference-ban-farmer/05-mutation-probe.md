# Stage 5 — Mutation probe

Can a catalog edit between sessions silently mutate a stored run through a held reference?

**What works (`source-verified`).** `facade.ts#restoreRun` (`:229`) compares `options.catalogHash !== catalog.hash` and rejects a mismatched bundle, so an edited bundle cannot be bound to a restored run through the normal path. `assertNoCatalogReferences` runs both before and after the `structuredClone` (`:236,246`).

**What is broken/missing (`source-verified`).** `sharedCatalogReferences` intersects `collectObjectReferences(state)` with `catalogObjectSet(catalog)` (`catalog-reference.ts:48-55`), and that set is built from the exact bundle object (`:35-45`). An object captured from a different `CatalogBundle` instance (e.g. after `clearCatalogCache` + reload, or a second data dir) has different identities and is not detected; `detachCatalogReferences` (`:76-132`) likewise skips it. `restoreRun`'s hash binding protects reload but not in-session object capture (F1).

**Fix.** Add a structural shape check (reject state objects whose key sets match catalog table rows outside whitelisted fields), or run `structuredClone` at every commit boundary so no external object identity can survive. See F1 in `findings-and-fixes.md`.
