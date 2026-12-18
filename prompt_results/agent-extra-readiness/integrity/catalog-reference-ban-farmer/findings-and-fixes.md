# Findings and fixes

Severity-ranked. Every finding is source-verified and carries a live-caller chain; no runtime probe was run (operator brief: static evidence only). Counts: **High 1, Medium 3, Low 4**.

---

## F1 - HIGH: the catalog pin is re-derived at persistence time, so a catalog edit during a scored run can rebind the stored run

**Where**

- `src/farmbench/cli/commands/run.ts#persistScoredRun` (line 104): after `runScriptedFarmYears` has finished, it calls `createRun({ seed, ...strictFlags })` again (line 124) and uses that fresh opening's `catalogHash` and `state` for the persisted run (`createManagedRun`, lines 126-135; `writeSnapshot`, line 138).
- `src/farmbench/runner/scripted.ts#createScriptedFarmSession` (line 177) created the *real* run at line 183 and returned its terminal state through the non-enumerable `finalState` (`scripted.ts` lines 452-455).
- `src/farmbench/catalog/loader.ts#loadCatalogBundle` (lines 209-223) fingerprints every catalog JSON file by path, mtime, size and SHA-256 (`catalogFingerprint`, lines 169-183), so a catalog edit between the two `createRun` calls returns a different bundle with a different `hash`.
- `src/farmbench/persistence/run-manager.ts#createManagedRun` (lines 92-101) writes that hash into `run_meta`, and `src/farmbench/persistence/run-store.ts#createRun` (lines 343-361) writes the fresh opening as `run_opening` without checking that the state belongs to that hash.
- `src/farmbench/cli/commands/run.ts` line 153 then calls `scoreRunAtStop`, which recomputes the score from the stored opening and terminal snapshots (`run-store.ts` lines 411-451), and line 155 writes the manifest binding the terminal state to the new hash (`run-manifest.ts#writeRunManifest`, lines 83-104).

**Live-caller chain**

`runRunCommand` (run.ts line 169) -> `runScriptedFarmYears` (scripted.ts line 461, catalog A loaded at line 183) -> `persistScoredRun` (run.ts line 104) -> `createRun` (line 124, catalog B after an edit) -> `createManagedRun` (line 126) -> `writeSnapshot` opening B (line 138) -> `commitPhase` terminal A -> `scoreRunAtStop` (line 153) -> `writeRunManifest` (line 155) -> a later `createSession` is no longer protected by the pin, because `run_meta.catalog_hash` (B) equals the loaded catalog (B) (`dispatcher.ts#assertCatalogHashMatches`, lines 399-405); only the content heuristic stands between the stale state and a resume.

**Why it matters**

The core guarantee is "a catalog edit cannot silently change a persisted run". Here the edit does not change the *state*, but it changes which catalog the stored run claims to belong to: the immutable opening comes from catalog B while the terminal state and the score were produced under catalog A. The persisted score is then recomputed from mismatched endpoints, and a later resume reinterprets A-era ids under B. If the edited catalog fails validation, `persistScoredRun` throws after the season finished and the evidence is never stored.

**Fix**

- Carry the real `catalogHash` and opening state out of the driver (`ScriptedRunResult` should expose `catalogHash` and `openingState`, or `persistScoredRun` should receive the `FarmRun`/session instead of re-creating one).
- Never call `createRun` at persistence time. If a fresh bundle is unavoidable, compare `opening.catalogHash` with the driver's hash and refuse on mismatch.
- Have `RunStore.createRun` (or a wrapper) assert that `meta.catalogHash` matches the catalog the state was produced under; at minimum reject an opening whose state hash differs from the first committed snapshot.

---

## F2 - MEDIUM: detachment evidence is process-local, so a persisted run with detached catalog content fails the guard when resumed in a new process

**Where**

- `src/farmbench/engine/state/catalog-reference.ts`: the exemption lives in module memory - `DETACHED_MARKERS` is a `WeakMap` and `DETACHED_MARKERS_BY_CATALOG_HASH` a `Map` (lines 66-67), consulted by `detachedMarkers` (lines 80-85) and `isMarkedDetached` (lines 168-175) inside `isCatalogObject` (lines 177-188). `detachCatalogReferences` is what records the markers (lines 246-262).
- Writers that store detached catalog leaves: `src/farmbench/tools/livestock/registry-livestock-sales.ts` lines 2309-2323 (`epds: purchaseEpds` in the genetics record) and `src/farmbench/tools/livestock/registry-livestock-husbandry.ts` lines 630-637 (`epds: detachCatalogReferences(catalogSire.epds, ...)`).
- `GeneticsRecordState.epds` is persisted state (`src/farmbench/engine/state/advanced-systems-state.ts` lines 269-284, `FarmState` field at `types.ts` line 530).
- Reopen asserts before any detach can re-create markers: `src/farmbench/runner/dispatcher.ts#createSession` line 417; `src/farmbench/engine/facade.ts#restoreRun` lines 269 and 279; human restore `src/_elysia/app/src/sessions/manager.ts` lines 1691-1732 -> `attach` -> `createSession` (manager.ts line 587); replay `src/farmbench/cli/commands/replay.ts` lines 222-232 and 358-368.

**Live-caller chain**

`manage_livestock` purchase/breed handler -> `detachCatalogReferences` -> `state.genetics.records[].epds` -> `commitPhase`/`writeSnapshotImpl` (`snapshot-storage.ts` lines 62-104) -> process restart -> `readLatestSnapshotImpl` (`snapshot-storage.ts` lines 363-387) -> `createSession` (`dispatcher.ts` line 409) -> `assertNoCatalogReferences` (line 417) -> `sharedCatalogReferences` -> `matchesCatalogValue` (`catalog-reference.ts` lines 157-165; the EPD object is scalar-only, so `rowContentHash` matches the catalog EPD row) -> `TypeError`.

**Why it matters**

The exemption is process-history dependent: the same snapshot resumes if some earlier run in the same process happened to detach the same content, and fails in a fresh process. A 365-day run that bought a breeding animal or bred with a catalog sire can become unresumable after a crash or restart, even though its state is self-contained. This is a fail-closed false positive, not a leak, but it breaks crash recovery and replay.

**Fix**

- Persist detachment evidence with the run (for example a bounded `detachedCatalogContentHashes` list in `run_meta`/manifest, verified against the catalog hash), or
- On reopen, run `detachCatalogReferences(state, catalog)` before asserting; a JSON-decoded state cannot carry live identity, so the catalog pin is the real defense there. Keep the strict identity-first guard for in-memory commits.
- Alternatively store EPDs in a state-owned shape (for example `sireRefId` plus resolved numbers keyed by trait) that is not byte-identical to a catalog row.

---

## F3 - MEDIUM: the documented reload boundary `restoreRun` has no production caller; live reopen paths skip its clone isolation and legacy soil migration

**Where**

- `src/farmbench/engine/facade.ts#restoreRun` (line 260) is the only caller of `migrateLegacySoilState` (`soil.ts` line 220) and the only reopen path that `structuredClone`s the snapshot (facade.ts lines 267-279).
- It is re-exported by `src/farmbench/public/engine.ts` line 769 and `src/farmbench/public/engine-core.ts` line 78, but no code in `src/` invokes it (grep over `src` returns only the definition and the re-exports).
- The live reopen paths are `src/_elysia/app/src/sessions/manager.ts#restore` (lines 1681-1741) -> `attach` (line 568) -> `createSession` (line 587), and `src/farmbench/cli/commands/replay.ts` (lines 222 and 358) -> `createSession`.
- The docs treat it as the boundary: `lat.md/design-decisions.md` line 35 ("A restored run is deep-isolated with `structuredClone` in `facade.ts#restoreRun`") and `lat.md/catalog.md` line 15 ("`restoreRun` refuses a snapshot whose stored hash differs").

**Live-caller chain**

`HumanSession.restore` (`manager.ts` line 1681) reads `latestState` (line 1692), constructs `FarmRun` (lines 1725-1731) and calls `attach` (line 1732); `attach` calls `createSession` (line 587). `restoreRun` is never on that path. `parseSnapshotRow` (`snapshot-storage.ts` lines 338-360) hands out a JSON-decoded state without soil migration.

**Why it matters**

The catalog hash and no-reference checks do run in `createSession`, so the pin is not lost. What is lost is the legacy soil migration and the documented clone isolation: a pre-nitrogen-pool snapshot that `restoreRun` was written to migrate is loaded directly, and callers that still hold the decoded snapshot can alias the session state. The docs describe a boundary that no production code crosses.

**Fix**

- Either call `restoreRun` from `sessions/manager.ts#attach` and `replay.ts` (passing the catalog hash), or delete it and move `migrateLegacySoilState` into `parseSnapshotRow`/`createSession`.
- If the live path stays, update `lat.md/design-decisions.md` and `lat.md/catalog.md` so they name `createSession`, not `restoreRun`.

---

## F4 - MEDIUM: a run archive records the catalog hash but never the catalog, so after a catalog edit the stored run cannot be verified, replayed or resumed

**Where**

- `src/farmbench/persistence/run-manifest.ts#writeRunManifest` (lines 83-104) stores only `catalogHash` beside the state hash; `verifyRunManifest` (lines 107-148) requires the *currently loaded* catalog hash.
- `src/farmbench/cli/commands/verify-run.ts` (lines 15-42) loads the current catalog and passes `catalog.hash` to the verifier.
- `src/farmbench/persistence/archive.ts#buildRunArchive` (lines 139-150) walks the run directory only; the catalog JSON is not part of the run directory.
- Resume refuses a different catalog: `sessions/manager.ts` lines 1708-1713, `dispatcher.ts#assertCatalogHashMatches` lines 399-405, season identity `orchestration.ts` lines 57-65 and 249-262.

**Live-caller chain**

`writeRunManifest` (terminal state + hash) -> `writeRunArchiveManifest` (`archive.ts`) -> archive contains `run.sqlite`, `manifest.json`, result files, not the catalog -> operator edits `src/farmbench/catalog/data/**` -> `verify-run` (`verify-run.ts` line 16) loads the new bundle -> `verifyRunManifest` compares the new hash to the stored one -> false. The same mismatch blocks `replay --resume` and session resume.

**Why it matters**

The pin identifies the catalog by hash but does not retain the identified data. After any catalog edit (even a harmless one to an unrelated table), an archived run is no longer independently verifiable or replayable unless the operator can reconstruct the exact old checkout. For the benchmark's long-horizon evidence this is a real reproducibility gap: the archive is advertised as portable evidence, but the catalog is a missing dependency.

**Fix**

- Bundle the catalog (or a canonical snapshot of the `LoadedCatalogBundle` tables plus provenance) into the run directory/archive, and verify `hashCatalogBundle(archived) === manifest.catalogHash`.
- Teach `verify-run`, `replay --resume` and session restore to open the archived catalog when present, falling back to the shipped one only when the hash matches.
- At minimum record a resolvable catalog identity (release version or git commit) in the manifest alongside the hash.

---

## F5 - LOW: the agent-visible observation carries no catalog identity, so the agent cannot tell which catalog its run is bound to

**Where**

- `src/farmbench/engine/observe.ts#buildObservation` (lines 4013-4019) takes only `FarmState` and `ObservationOptions`; `buildObservationContext` (`observe-views.ts` lines 4494-4497) also has no catalog parameter.
- `get_observation` (`src/farmbench/tools/registry/observe.ts` lines 312-360) returns the observation, evidence status and rumours; no `catalogHash`.
- `catalogHash` is only surfaced in the operator UI (`SessionView`, `sessions/manager.ts` line 677) and in run metadata/manifests.

**Why it matters**

Under this lens the agent is supposed to reason about catalog edits, but it has no readout of the run's catalog pin or catalog provenance. It cannot distinguish "same catalog" from "edited catalog that was refused at boot", and it cannot report which catalog a stored run used.

**Fix**

Add a small `catalogIdentity: { hash: string (short), provenance: string (short) }` block to the opening observation (or a read-only `get_run_status` tool), sourced from `FarmRun.catalogHash`/`catalog.provenance`. Do not expose catalog rows.

---

## F6 - LOW: a catalog-reference rejection reports only a count, not the offending path or record

**Where**

- `src/farmbench/engine/state/catalog-reference.ts#assertNoCatalogReferences` (lines 225-235) throws `farm state embeds ${shared.length} catalog object reference(s)`.
- `src/farmbench/runner/dispatcher.ts` lines 1626-1639 wraps it as `VALIDATION_ERROR` / `INVARIANT_VIOLATION`.

**Why it matters**

An agent that hits the guard gets no field, record id or tool-side hint about what to change, and there is no repair tool. `sharedCatalogReferences` already has the matching objects; it just discards their location.

**Fix**

Make the collector path-aware (record `path -> object`) and include the first few paths and row ids in the `TypeError`. Keep the count for backward compatibility.

---

## F7 - LOW: `collectObjectReferences` ignores symbol-keyed and non-enumerable properties, and `detachCatalogReferences` has no cycle guard

**Where**

- `src/farmbench/engine/state/catalog-reference.ts#collectObjectReferences` (lines 6-33) walks `Object.values`, which sees only enumerable string keys.
- `detachCatalogReferences` (lines 247-314) recurses without a `seen` set; a cyclic state would overflow the stack before the guard can report it.
- Non-enumerable state properties are a real pattern in this codebase: `src/farmbench/runner/run-provenance.ts#applyRunProvenanceToState` (line 147) defines one on `FarmState`.

**Why it matters**

A catalog object stored under a symbol or non-enumerable key would evade the guard and the detach pass. Canonical serialization would drop it, so it cannot become durable evidence, but it can affect in-memory behavior. Cycles are rejected by `canonicalStringify` but only after `endPhase` has already run `detach`.

**Fix**

Walk `Reflect.ownKeys(value)` with `Object.getOwnPropertyDescriptor` and skip only accessors that canonical JSON would also reject; add a `WeakSet` recursion guard to `detachCatalogReferences` so a cycle fails with a clear `TypeError`.

---

## F8 - LOW: `applyDifficultyToCatalog` is a published helper with no live caller, and its synthetic hash cannot be reproduced by `loadCatalogBundle`

**Where**

- `src/farmbench/runner/difficulty.ts#applyDifficultyToCatalog` (lines 167-190) deep-clones the catalog, reweights event probabilities and recomputes `hashCatalogBundle({ ...clone, events })`.
- It is re-exported from `src/farmbench/runner/scenario-library.ts` lines 18-23 and `src/farmbench/public/ops-runner.ts` line 46; no code in `src/` calls it.
- If it were used, the run's `catalogHash` would be the synthetic hash, while `loadCatalogBundle` returns the on-disk hash, so `createSession`'s pin check (`dispatcher.ts` lines 399-405) would reject the run on reopen.

**Why it matters**

This is a published-but-dead seam, and it is a trap: a caller that uses it creates a run that can never be resumed through the normal loader.

**Fix**

Either delete it, or return the modified bundle together with its provenance and persist that bundle with the run (which also fixes F4). Do not mint a hash that no loader can reproduce.
