# Findings and fixes — catalog reference ban

Severity: **High** = live catalog object can mutate a stored run on a normal path; **Medium** = reachable edge defect or agent-invisible guarantee; **Low** = latency/doc drift. All **source-verified**; no runtime probe (bun unavailable).

## F1 (Medium) — guard is identity-only against the currently loaded bundle

**Evidence.** `sharedCatalogReferences` (`catalog-reference.ts:48-55`) intersects `collectObjectReferences(state)` with `catalogObjectSet(catalog)`; that set is a `WeakMap` keyed by the exact bundle object (`catalog-reference.ts:35-45`). An object from a different `CatalogBundle` instance (e.g. after `clearCatalogCache` + reload, or a second data dir) has different identities and is not detected; `detachCatalogReferences` (`:76-132`) likewise skips it. `restoreRun` hash binding (`facade.ts:229-233`) protects reload but not in-session object capture.

**Fix.** Add a structural shape check (reject state objects whose key sets match catalog table rows outside whitelisted fields), or run `structuredClone` at every commit boundary in `endPhase` so no external object identity can survive.

## F2 (Low) — no per-call guard in the dispatcher invoke path

**Evidence.** `assertNoCatalogReferences` is called in `createSession` (`dispatcher.ts:373`) and in `endPhase` (`facade.ts:274,322`), but not inside `invokeToolCore` (which both `invokeTool` and `invokeDirectTool` use). A handler can embed a reference mid-session and it persists until the next phase boundary.

**Fix.** Call the guard after each handler in `invokeToolCore` (cheap due to the WeakMap cache).

## F3 (Medium) — agent cannot observe catalog binding or reference counts

**Evidence.** `buildObservation` (`observe.ts:2280`) has no catalog hash or reference-count field; no `get_catalog_binding` tool is registered; `bundle.hash` (`loader.ts:332`) and `sharedCatalogReferences` are only reachable through the API.

**Fix.** Register `get_catalog_binding` returning `{catalogHash, stateHash, catalogObjectRefs}` and add `catalogHash` to `Observation`.

## F4 (Low) — snapshot read does not re-check the catalog hash

**Evidence.** `parseSnapshotRow` (`snapshot-storage.ts:328-350`) verifies only `state_hash` and invariants; the catalog hash check lives in `restoreRun` (`facade.ts:229`) and `verifyRunManifest` (`run-manifest.ts:102`).

**Fix.** Persist `catalog_hash` per snapshot row (migration) and compare it in `parseSnapshotRow`.

## Verified working (not findings)

- `assertNoCatalogReferences` is live on create, restore (pre- and post-clone), tick entry/exit, and session creation — the suspected "missing on some state paths" seam is not present.
- `detachCatalogReferences` clones shared objects at the tick boundary (`facade.ts:316-321`).
- `restoreRun` deep-clones state and binds the catalog hash (`facade.ts:229-244`).
- `hashCatalogBundle` produces a stable canonical hash used in manifests and provenance.
- Enabling tools resolve through `input-schema-fallbacks.ts`; the agent can act.
