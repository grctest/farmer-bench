# Stage 2 — Declared surface

Enumerate `providerVisibleTools()` and `exportToolSchemas()` as the declared/exposed lists.

**Source-verified [S].** `src/farmbench/tools/registry.ts#providerVisibleTools` is the provider-facing registry (called at `:647` for registered tool names and `:814` for the schema cache); `#exportToolSchemas` produces the JSON schemas (used at `capabilities.ts:43` and `capabilities.ts:148`). `src/farmbench/validity/evidence.ts#collectAutomatedValidityEvidence:127-128` builds `declaredTools = providerVisibleTools().map(t => t.name)` and `exposedTools = exportToolSchemas().map(s => s.name)`, then passes both to `capabilityEnforcementReport:135-140`. This is a genuine measured surface, not a hardcoded `true`.

**What works [R].** `collectAutomatedValidityEvidence().v9.declaredToolsOnly` was `true` in this audit, meaning the two live lists matched at measurement time. A deliberately mismatched input (`declaredTools:['a'], exposedTools:['a','evil']`) produced `declaredToolsOnly:false` and `pass:false`, so the comparison is real.

**What is broken [S].** `providerVisibleTools()` is used as the *declared allowlist* as well as the source of truth for what exists; there is no independent committed declaration file. A tool added to the registry is therefore automatically "declared" — `measureToolBoundary` can only detect a schema that diverges from the registry, not a tool that was never intended to be exposed. `lat.md/public-api.md:7` pins runtime export names via `api-manifest.json`, but no analogous manifest pins tool names.

**Fix.** Commit a tool allowlist manifest and compare `exportToolSchemas()` against it, rather than treating the registry as its own declaration.
