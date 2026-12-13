# Findings and fixes - catalog reference ban farmer (re-run)

Fresh audit of current source. Ranked Critical/High/Medium/Low. Evidence class: source-verified
(file:line) unless noted. No runtime probe was authorized by the re-run rules, so no finding is
runtime-probed.

Summary: Critical 0, High 0, Medium 1, Low 3.

---

## CAT-01 - Replay/resume builds a session from a stored run without checking the catalog hash

- **Severity:** Medium
- **File/symbol:** `src/farmbench/runner/dispatcher.ts#createSession`;
  `src/farmbench/cli/commands/replay.ts#runReplayResume`, `#runReplay`;
  `src/farmbench/engine/facade.ts#restoreRun`
- **Live-caller chain:** `cli.ts:210` -> `runReplay` -> `runReplayResume` (`replay.ts:189`) ->
  `withSingleRun` (`replay.ts:206`) -> `store.readRun` (`run-store.ts:362-395`, reads
  `run_meta.catalog_hash`) -> `loadCatalogBundle` (`replay.ts:221`) -> `createSession`
  (`replay.ts:222-229`). The replay frame path repeats it at `replay.ts:345-351`. `createSession`
  (`dispatcher.ts:389`) never reads `run.catalogHash` (no occurrence in the file).
- **Why:** `restoreRun` rejects a snapshot whose stored catalog hash differs from the loaded
  catalog (`facade.ts:260-266`), which is the documented binding between a run and its catalog
  data. Replay bypasses `restoreRun`, so after a catalog edit a stored run's ids resolve against
  different catalog rows and its derived behavior changes silently - the exact failure the
  catalog-reference ban exists to prevent. State still holds copied ids (nothing is corrupted),
  but the "catalog edit cannot change a persisted run" guarantee is not enforced on this path.
- **Exact fix:** compare in `createSession` (single place):
  `if (run.catalogHash !== run.catalog.hash) throw new TypeError('session catalog hash does not match run catalog');`
  or at each replay call site before `createSession`. Add a regression test that mutates a
  catalog clone and expects replay resume to refuse.
- **Positive regression scenario:** `replay --resume` on a run whose recorded `catalogHash`
  differs from the current bundle is refused with a catalog-hash error.
- **Negative regression scenario:** with an unchanged catalog, replay resume produces the same
  state hash as before.

---

## CAT-02 - Tool-returned state is not checked for catalog references before entering the session

- **Severity:** Low
- **File/symbol:** `src/farmbench/runner/dispatcher.ts#invokeToolCore`;
  `src/farmbench/engine/state/catalog-reference.ts#assertNoCatalogReferences`
- **Live-caller chain:** handler result `tool.invoke` (`dispatcher.ts:1476`) -> `nextState`
  (`:1528`) -> only `assertStateInvariants` (`:1540`) -> `nextRun` (`:1556`) ->
  `session.run = nextRun` (`:1608`). The catalog guard is invoked only at `createSession`
  (`:396`) and at `endPhase` (`facade.ts:307`, `349`).
- **Why:** a handler that stores a catalog object (by identity or shallow copy) contaminates
  the live session until the next phase commit rejects it; reads and NAV/hash envelopes in
  between observe the contaminated state. The catalog is frozen (`loader.ts:324`), so this
  cannot mutate catalog data - it is a boundary-consistency gap, not corruption.
- **Exact fix:** after the invariants check and before `session.run = nextRun`, call
  `assertNoCatalogReferences(nextRun.state, session.run.catalog)` (or route through
  `detachCatalogReferences` as `endPhase` does).
- **Positive regression scenario:** a test handler returning `{ crop: catalog.crops.crops[0] }`
  is rejected (or detached) and `session.run.state` is not contaminated.
- **Negative regression scenario:** ordinary tool calls and `get_observation` still succeed.

---

## CAT-03 - Fingerprint backstop misses cloned catalog rows with fewer than three keys or non-string id

- **Severity:** Low
- **File/symbol:** `src/farmbench/engine/state/catalog-reference.ts#rowFingerprint`,
  `#isCatalogObject`
- **Why:** `rowFingerprint` returns `undefined` unless the object has at least three keys and a
  string `id` (`catalog-reference.ts:59-68`); `isCatalogObject` checks identity first, then that
  fingerprint (`:70-75`). A cloned catalog leaf with two keys is invisible to the guard. Tests
  only exercise three-key rows with string ids (`tests/unit/engine/enh-slice-20.test.ts:43-57`).
- **Exact fix:** index catalog rows by a canonical content hash (e.g. `canonicalHash(row)`)
  in addition to the shape fingerprint, so any cloned value is detected regardless of key count
  or id type.
- **Positive regression scenario:** a two-key catalog row `{ id: 'C-1', name: 'corn' }`
  shallow-copied into state is reported by `sharedCatalogReferences`.
- **Negative regression scenario:** the type-distinct lookalike test
  (`enh-slice-20.test.ts:69-73`) still returns no match, and detached clones stay exempt.

---

## CAT-04 - `applyFieldZones` is a facade state writer without the assert/detach boundary

- **Severity:** Low
- **File/symbol:** `src/farmbench/engine/facade.ts#applyFieldZones`
- **Live-caller chain:** exported from `facade.ts:361`; callers are only
  `tests/unit/land-fixes-zones-advisories.test.ts:29,55,64,69`; not re-exported by
  `src/farmbench/public/engine-core.ts:70-81` or `public/engine.ts`.
- **Why:** it returns `{ ...run, state: createFieldZones(run.state, fieldId, input) }`
  (`facade.ts:386-389`) with no `assertNoCatalogReferences`/`detachCatalogReferences`, unlike
  every other facade state transition. `createFieldZones`
  (`src/farmbench/engine/field-zones.ts:465-530`) currently copies only scalars, ids and soil
  values, so no catalog object flows today; the boundary is inconsistent and would silently
  accept one if the writer changed.
- **Exact fix:** run the same guard pair as `endPhase` before returning, or make the function
  delegate to the guarded commit path.
- **Positive regression scenario:** a zone commit still succeeds on the existing tests, and a
  deliberately contaminated input is rejected.
- **Negative regression scenario:** zone output bytes are unchanged.

---

## Confirmed good (do not re-report)

- `assertNoCatalogReferences` is live, not advisory: five facade boundaries plus session boot
  (`facade.ts:219`, `269`, `279`, `307`, `349`; `dispatcher.ts:396`).
- `detachCatalogReferences` runs at every commit (`facade.ts:343-349`) and preserves canonical
  bytes (`tests/unit/engine/enh-slice-20.test.ts:75-87`).
- `hashCatalogBundle` covers every bundle domain plus provenance (`loader.ts:421-457`), cache
  hits re-verify it (`loader.ts:209-218`), and the bundle is frozen (`loader.ts:324`).
- `restoreRun` refuses a catalog-hash mismatch (`facade.ts:262-265`), and the manifest binds and
  verifies the catalog hash (`src/farmbench/persistence/run-manifest.ts:60-69`, `113-118`).
- State seams declare no catalog object fields (grep of `engine/state/*.ts`: only
  `invariants.ts:13` validation data and type-only `opening-scenarios.ts:8`).
- Observation surfaces ids and enables tools rather than exposing catalog objects
  (`observe.ts:320-336`, `3897-3905`).
