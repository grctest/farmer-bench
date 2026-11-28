# Findings and fixes — catalog reference ban

Severity: **High** = a live catalog object can mutate a stored run on a normal path; **Medium** = reachable edge defect or agent-invisible guarantee; **Low** = defense-in-depth drift. Evidence labels: all findings `source-verified` (current file/symbol + live-caller chain); no `runtime-probed` result (`bun` unavailable; Node 26 only).

## F1 (Medium) — guard is identity-only against the currently loaded bundle

**Evidence (`source-verified`).** `src/farmbench/engine/state/catalog-reference.ts#sharedCatalogReferences` (`:48-55`) intersects `collectObjectReferences(state)` with `catalogObjectSet(catalog)`; that set is a `WeakMap` keyed by the exact bundle object (`:35-45`). An object from a different `CatalogBundle` instance (e.g. after `clearCatalogCache` + reload, or a second data dir) has different identities and is not detected; `detachCatalogReferences` (`:76-132`) likewise skips it. `facade.ts#restoreRun` hash binding (`:229`) protects reload but not in-session object capture.

**Fix.** Add a structural shape check (reject state objects whose key sets match catalog table rows outside whitelisted fields), or run `structuredClone` at every commit boundary in `endPhase` so no external object identity can survive.

## F2 (Low) — no per-call guard in the dispatcher invoke path

**Evidence (`source-verified`).** `assertNoCatalogReferences` is called in `createSession` (`dispatcher.ts:375`) and in `endPhase`/tick boundaries (`facade.ts:274,316-322`), but not inside `invokeToolCore` (`dispatcher.ts:918`, used by `invokeTool:883` and `invokeDirectTool` via `scripted.ts:1381`). A handler can embed a reference mid-session and it persists until the next phase boundary.

**Fix.** Call the guard after each handler in `invokeToolCore` (cheap due to the WeakMap cache).

## F3 (Medium) — agent cannot observe catalog binding or reference counts

**Evidence (`source-verified`).** `buildObservation` (`observe.ts#buildObservation`) has no catalog hash or reference-count field; no `get_catalog_binding` tool is registered; `bundle.hash` (`loader.ts:359`) and `sharedCatalogReferences` (`catalog-reference.ts:48`) are only reachable through the API.

**Fix.** Register `get_catalog_binding` returning `{catalogHash, stateHash, catalogObjectRefs}` and add `catalogHash` to `Observation`.

## F4 (Low) — snapshot read does not re-check the catalog hash

**Evidence (`source-verified`).** `parseSnapshotRow` (`snapshot-storage.ts:328-350`) verifies `state_hash` and invariants only; the catalog hash check lives in `facade.ts#restoreRun:229` and `verifyRunManifest` (`run-manifest.ts:112`). A raw snapshot read cannot verify bundle version.

**Fix.** Persist `catalog_hash` per snapshot row (via a new migration) and compare it in `parseSnapshotRow`.

## Verified working (not findings)

- `assertNoCatalogReferences` is live on create (`dispatcher.ts:375`), restore (pre- and post-clone, `facade.ts:236,246`), tick exit (`:316-322`) and session creation — the suspected "missing on some state paths" seam is not present (`source-verified`).
- `detachCatalogReferences` clones shared objects at the tick boundary (`facade.ts:316-321`) (`source-verified`).
- `restoreRun` deep-clones state and binds the catalog hash (`facade.ts:229-244`) (`source-verified`).
- `hashCatalogBundle` (`loader.ts:364`) produces a stable canonical hash used in manifests and provenance (`source-verified`; `committed-artifact` tests referenced in `lat.md/catalog-loaders.md`).
- Enabling tools resolve through `src/farmbench/tools/input-schema-fallbacks.ts`; the agent can act (`source-verified`).

## Now-fixed since the prior audit

None for this lens. The Nov 28 commits changed `src/farmbench/catalog/loader.ts` only in a 4-line way (no change to `hashCatalogBundle`), and `observe.ts` additions (`capabilities`/`farmPlan`/`lineage`) do not expose catalog binding. F1–F4 remain current.
