# Verification - catalog reference ban

## What was verified

- `assertNoCatalogReferences` exists and has six live call sites: `engine/facade.ts:219,269,279,307,349` and `runner/dispatcher.ts:385`.
- `detachCatalogReferences` is called at `engine/facade.ts:343` before the post-detach assert.
- `hashCatalogBundle` (`catalog/loader.ts:401`) canonicalizes every catalog table plus provenance; it is exported (`public/catalog.ts:72`) and used by `buildCatalogBundle` (`loader.ts:396`) and `runner/difficulty.ts:187`.
- `restoreRun` rejects a catalog-hash mismatch (`facade.ts:262-266`).
- The persistence write path (`writeSnapshotImpl`, `run-store.ts` `writeSnapshot`/`commitPhase`) does not call the guard.
- The fingerprint set is a process-global `Set` that is never cleared (`catalog-reference.ts:36,62-65`).

## What was not verified

- No 365-day run or dispatcher probe was executed; runtime is **not re-probed**. No model provider was invoked.
- Exact runtime frequency of fingerprint collisions with real farm state was not measured.

## rg queries used

- `assertNoCatalogReferences|detachCatalogReferences|collectObjectReferences|sharedCatalogReferences` over `src/farmbench` (17 matches).
- `hashCatalogBundle` over `src/farmbench` (7 matches).
- `writeSnapshot|commitSnapshot|saveSnapshot|writeRun|persist` over `src/farmbench/persistence` (93 matches).
- `endPhase|applyTool|dispatchTool|executeTool` over `runner/dispatcher.ts` (1 match in `phase-advance.ts`).

## Evidence summary

Source-verified findings: 3 (1 High, 1 Medium, 1 Low). Committed-artifact: the guard and its call sites. Historical/runtime: none.

## Fixed setup

Seed 42, current ruleset, opening scenario "standard diversified farm", horizon 365 days. Runtime result: not re-probed.
