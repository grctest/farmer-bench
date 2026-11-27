# Stage 4 — Guard invocation

**Design claim.** `lat.md/state-seams.md#Catalog references`: `assertNoCatalogReferences` is "a reachability invariant enforced at the commit boundary, not a convention"; the prompt asks whether it is called on every commit and reload.

**Source-verified implementation.** `src/farmbench/engine/state/catalog-reference.ts#assertNoCatalogReferences` (`:58-68`) throws `TypeError('farm state embeds N catalog object reference(s)')` when `sharedCatalogReferences` finds any. The catalog object set is cached per bundle identity (`WeakMap`, `:35-45`).

**Live callers (exhaustive grep in `src/`).**
- `engine/facade.ts:186` — `createRun`, after `assertStateInvariants`/`publishWeatherSeed`;
- `engine/facade.ts:236` and `:246` — `restoreRun`, **before** and **after** `structuredClone`/legacy soil migration (`:237-244`) so cloning cannot hide an embedded reference;
- `engine/facade.ts:274` and `:322` — `endPhase`, at entry and after `detachCatalogReferences(runTick(...))`;
- `runner/dispatcher.ts:373` — `createSession`, at session initialization.

**What works.** Every facade state transition (create, restore, tick) and session creation invokes the guard; the suspected "missing on some state paths" seam is not present for these paths. The guard throws rather than logging.

**What is broken/missing.** There is no guard call inside `invokeToolCore`'s per-call path (dispatcher's `invokeTool`/`invokeDirectTool` both funnel through `invokeToolCore`, but only `createSession` checks). A tool handler that embeds a shared catalog object mid-session will be caught only at the next `endPhase` or next `createSession`. With the WeakMap cache the check is cheap, so adding a per-call check is feasible. Also, identity-only detection misses objects from a different bundle instance (Stage 3).

**Fix.** Call `assertNoCatalogReferences(session.run.state, session.run.catalog)` immediately after each handler returns in `invokeToolCore`, and add the structural check from Stage 3.

**Evidence class:** source-verified. No runtime probe run.
