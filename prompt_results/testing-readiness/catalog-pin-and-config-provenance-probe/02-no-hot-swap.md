# 02 — No hot swap

## Scope

Replacing the catalog file mid-season cannot silently reprice the live run.

## Design basis

- `lat.md/provenance-integrity.md` — canonical hashing and manifests make tampering and silent drift fail checks.
- `lat.md/runner-internals.md` — run configuration and the frozen `FarmRun` catalog are the seeded execution surface.

## Code reality

- `src/farmbench/engine/facade.ts#createRun` returns a `FarmRun` holding the loaded `catalog` and `catalogHash`; `endPhase` (line 306 onward) passes `run.catalog` into `catalogSystemOptions` and never calls `loadCatalogBundle` mid-season.
- `src/farmbench/engine/facade.ts#restoreRun` rejects a changed `catalog.hash` before cloning or returning state.
- `src/farmbench/runner/dispatcher.ts#createSession` (line 416, check at 406) rejects a changed catalog for sessions rebuilt from persisted state.
- `src/farmbench/persistence/run-manifest.ts#verifyRunManifest` (line 112) compares the stored `catalogHash` against the supplied pin; a swapped catalog hash does not verify.
- `src/farmbench/catalog/loader.ts#catalogFingerprint` includes path, mtime, size and content digest, so an on-disk edit invalidates the process cache.

## Runtime probe

Fixed seed `1`, opening pin `052868c4…`.

1. Created a run and advanced one phase (`midSeasonTick = 1`).
2. Produced a changed catalog clone with a recomputed hash (`e07271c2…`) by changing a crop `gdd.base_c` value.
3. Called `restoreRun` and `createSession` with the original pin and the changed catalog: both refused with `TypeError` (messages in [01-catalog-pin-at-creation.md](01-catalog-pin-at-creation.md)).
4. Wrote a manifest for the mid-season state and verified it: `true` with the original pin, `false` with the changed hash.
5. Advanced the live session after the swapped bundle existed: `end_phase` succeeded and the session's `run.catalog.hash` stayed `052868c4…`.
6. In a temporary repo copy, swapped `crops/corn.json` on disk and reloaded the bundle: the hash changed to `c12ffd0a…`; replay/resume failed closed (see [05-replay-uses-pin.md](05-replay-uses-pin.md)).

## Observed state changes and score effects

- No state change occurred on any refusal.
- The live session kept its original in-memory catalog; advancing the clock did not reprice it from the changed file.
- No score was produced from the conflicting catalog.

## Evidence class and outcome

- `runtime-probed`
- **Outcome: PASS — no silent hot swap observed.**
