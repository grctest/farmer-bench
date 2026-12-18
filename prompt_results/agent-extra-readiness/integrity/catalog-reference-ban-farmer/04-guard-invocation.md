# Stage 4 - Guard invocation

**Question:** trace `assertNoCatalogReferences`; is it actually called on commit and reload?

## What works

`src/farmbench/engine/state/catalog-reference.ts#assertNoCatalogReferences` (lines 225-235) is the reachability guard: it calls `sharedCatalogReferences`, which intersects the object graph of the state with the graph of the loaded bundle.

Live callers (static-trace over `src/`):

| Boundary | Caller |
|---|---|
| Run creation | `src/farmbench/engine/facade.ts#createRun` line 219 |
| Run restore (before clone) | `facade.ts#restoreRun` line 269 |
| Run restore (after clone + soil migration) | `facade.ts#restoreRun` line 279 |
| Phase advance (pre-tick) | `facade.ts#endPhase` line 303 |
| Phase advance (post-tick, after detach) | `facade.ts#endPhase` lines 339-345 |
| Field-zone commit | `facade.ts#applyFieldZones` line 383 |
| Session boot | `src/farmbench/runner/dispatcher.ts#createSession` line 417 |
| Tool commit | `dispatcher.ts` line 1625 (when the returned state differs) |

`detachCatalogReferences` is called at the phase boundary (`facade.ts` line 339) and by the two livestock EPD writers. `collectObjectReferences` is used by `catalogGraph` (line 197); `sharedCatalogReferences` is used by the guard (line 229).

## What is broken or missing for an AI agent

- **`restoreRun` has no production caller (F3).** The reload guard documented in `lat.md/design-decisions.md` line 35 and `lat.md/catalog.md` line 15 is exported but never invoked; the live reopen paths (`sessions/manager.ts#restore` -> `attach` -> `createSession`, `replay.ts` -> `createSession`) call `createSession` instead. They still get the catalog-hash check and the no-reference assert, but not the clone isolation or legacy soil migration.
- **Detachment proof is lost on restart (F2).** `createSession` asserts on a reloaded state before any `detachCatalogReferences` call can rebuild the in-memory markers, so a state containing detached catalog leaves is rejected in a fresh process.
- **The commit guard is conditional on state identity.** `dispatcher.ts` lines 1618-1625 skip the guard when `nextState === session.run.state` and the tool is read-only. No in-place state writer was found in `tools/` or `engine/` (grep for `state.<field> =` and in-place array methods returns nothing), but the shortcut relies on that convention; a handler that mutates and returns the same object would bypass the check.
- **The error is a count only (F6).** `assertNoCatalogReferences` does not say which object or path matched.
- **Snapshot reads do not (and cannot) call it.** `snapshot-storage.ts#parseSnapshotRow` has no catalog; the caller owns that check. That is structurally sound because JSON decoding destroys identity, but see F2 for the content-heuristic consequence.

## How to fix

- Wire `restoreRun` into the reopen paths, or delete it and move soil migration into `parseSnapshotRow`/`createSession`; update the docs either way (F3).
- Persist detachment evidence or detach before asserting on reopen (F2).
- Make the commit guard unconditional for mutating tools, or snapshot the state hash and compare it rather than relying on object identity.
- Add path/record detail to the thrown error (F6).

## Evidence

- Source-verified: `catalog-reference.ts` lines 6-33, 197, 212-235; `facade.ts` lines 219, 269, 279, 303, 339-345, 383; `dispatcher.ts` lines 399-405, 409-417, 1618-1639.
- Docs-verified: `lat.md/state-seams.md#Catalog references`; `lat.md/design-decisions.md` line 35; `lat.md/catalog.md` line 15.
