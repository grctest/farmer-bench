# Step 4 — Hide internals

Evidence: **[RT]** + **[SRC]**.

Grep of `src/farmbench/api-manifest.json` for `ProviderSemaphore|commitSessionPhase|canonicalStringifyCached|sharedAjv|snapshotSessionGrid`: **0 matches**. [RT]

`index.ts:4-14` exports only `public/*`; all `public/*.ts` barrels use named `export *` of facet barrels, not of engine internals. [SRC]

No internal-only module leaks from a public barrel. No fix.
