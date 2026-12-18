# Stage 5 - Mutation probe

**Question:** alter a catalog register between sessions and check whether a stored run's behavior changes.

No runtime probe was executed (operator brief: static evidence only). The walkthrough below is the static equivalent of a `--seed 1` probe, traced through live callers.

## What works

Static walkthrough for one stored AI attempt:

1. `createRun` loads catalog A and stores `catalogHash` A on the run (`facade.ts` lines 146-228).
2. `createManagedRun` writes A into `run_meta.catalog_hash` (`run-manager.ts` lines 92-101) and the opening snapshot.
3. While the run is open, an operator edits a register on disk. `loadCatalogBundle` may now return catalog B (`catalogFingerprint` + cache check, `loader.ts` lines 209-223), but the open run still points at frozen A: tools get `session.run.catalog` (`dispatcher.ts` line 1538), `endPhase` uses `run.catalog` (`facade.ts` lines 303, 339-345), and the system-set cache is keyed by A's hash (`facade.ts` line 315).
4. On reopen, every live path compares the stored hash with the loaded one and refuses B:
   - `dispatcher.ts#assertCatalogHashMatches` lines 399-405 (`createSession`);
   - `sessions/manager.ts#restore` lines 1708-1713 (human session);
   - `cli/commands/replay.ts` lines 222-232 and 358-368 (`createSession`);
   - `cli/commands/verify-run.ts` lines 15-42 (`verifyRunManifest`);
   - season resume identity (`season/orchestration.ts` lines 57-65, 249-262).
5. In-process behavior is unchanged because the catalog bundle is deep-frozen (`loader.ts` line 329) and never reassigned.

So through the normal reopen paths a catalog edit cannot silently reinterpret a stored run: it is refused. That is the strong form of "unaffected".

## What is broken or missing for an AI agent

- **Persistence-time rebinding (F1).** `runRunCommand` -> `runScriptedFarmYears` (catalog A) -> `persistScoredRun` calls `createRun` again (run.ts line 124) and persists the *new* opening and hash with the *old* terminal state (`run.ts` lines 126-160). If the edit happened during the run, the stored run claims catalog B while its terminal state and score came from A. `scoreRunAtStop` (line 153) then recomputes the score from B's opening and A's terminal state. This is the one path where an edit changes a stored run's derived behavior.
- **The pinned catalog is not retained (F4).** After an edit, the stored run can only be verified or replayed if the operator can reconstruct the old catalog by hash.
- **A dead synthetic-hash helper (F8).** `applyDifficultyToCatalog` would create a run whose hash no disk loader can reproduce, so it could never be reopened.

## How to fix

- Persist the driver's real opening state and `catalogHash` instead of re-creating a run (F1).
- Bundle the catalog with the run and verify the archived hash (F4).
- Delete or persist the synthetic difficulty bundle (F8).

## Evidence

- Source-verified: `facade.ts` lines 146-228, 303, 315, 339-345; `run-manager.ts` lines 92-101; `loader.ts` lines 209-223, 329; `dispatcher.ts` lines 399-405, 1538; `sessions/manager.ts` lines 1708-1713; `replay.ts` lines 222-232, 358-368; `verify-run.ts` lines 15-42; `run.ts` lines 104-160; `scripted.ts` lines 177-198, 452-455, 461-490; `run-store.ts` lines 343-361, 411-451.
- Docs-verified: `lat.md/catalog.md#Catalog bundle`; `lat.md/persistence.md#Manifests and archives`.
