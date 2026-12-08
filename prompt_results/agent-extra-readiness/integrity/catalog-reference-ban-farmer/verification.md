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

## Enhancement pass

Re-verified against current source (no runtime):

- Re-derived directly: all six `assertNoCatalogReferences` call sites (`facade.ts:219,269,279,307,349`, `dispatcher.ts:385`); `detachCatalogReferences` at `facade.ts:343` and the post-detach assert at `:349`; absence of the guard from `writeSnapshotImpl` (`snapshot-storage.ts:62-107`), `RunStore.writeSnapshot` and `commitPhaseImpl` (`run-store.ts:491-520,1179-1211`); the fingerprint mechanism (`catalog-reference.ts:36,38-54,57-68,101-157`); the design-doc wording (`lat.md/state-seams.md:39,43`).
- Corpus check: `hashCatalogBundle` and the `restoreRun` catalog-hash rejection were already verified in the original report; they were not re-derived line-by-line here because no finding depends on them.
- Could not re-verify: runtime fingerprint collisions or a catalog edit between two live sessions - no 365-day run, dispatcher probe or provider was authorized. Runtime not re-probed.
- Queries used: `grep assertNoCatalogReferences` over `src/farmbench`; `grep function commitPhaseImpl`; targeted reads of `engine/state/catalog-reference.ts`, `engine/facade.ts:190-369`, `runner/dispatcher.ts:370-399`, `persistence/run-store.ts:460-539,1179-1211`, `persistence/snapshot-storage.ts:60-107,315-377`, `lat.md/state-seams.md:33-43`.

Evidence summary: confirmed 1 (FB09-M1 Medium), corrected 2 (FB09-H1 High -> Medium, FB09-L1 line reference), invalidated 0, new 0. All source-verified; no runtime evidence was produced.
