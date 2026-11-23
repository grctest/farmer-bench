# Findings and fixes — catalog reference ban

Severity order: Critical → High → Medium → Low. Every finding cites a file/symbol pair with its live-caller chain or a fixed-seed `--seed 1` dispatcher probe that produced the observed result. Probe outputs are summarized in [README.md](README.md). Research + docs only: none of these fixes were applied.

---

## F1 — Critical: the event system writes a live catalog array into state

**File/symbol:** `src/farmbench/engine/events.ts#createEventSystem:84` — line 137 sets `affectedSystems: definition.affected_systems` on the `EventState`, where `definition` is an element of the loaded `EventsCatalog`. The catalog array object itself is embedded in state.

**Live-caller chain:** `src/farmbench/engine/facade.ts#createRun:90` / `#endPhase:232` and `src/farmbench/runner/dispatcher.ts#createSession:360` bind catalog data; `dispatcher.ts:394` and `facade.ts:249` pass `events: run.catalog.events` into `createStandardSystems`; `src/farmbench/engine/systems.ts#createStandardSystems:145,151` calls `createEventSystem(options.events)`; the TickSystem `run` writes the alias at `events.ts:137` into `state.events[]` on every triggered event.

**`--seed 1` probe:** at tick 101, `state.events[0].affectedSystems === catalog.events.events[23].affected_systems` (contents `['apiary','livestock','agronomy']`); at tick 1460 there are three such aliases (`events[23]`, `events[7]`, `events[2]`). Editing only the catalog side (`affected_systems.push('__CATALOG_EDIT_INJECTED__')`) changed stored state contents with no tool call; `assertNoCatalogReferences` on that state throws `TypeError: farm state embeds 1 catalog object reference(s)`.

**Impact:** the central guarantee — "a catalog edit cannot silently change a stored run" (`lat.md/state-seams.md#Catalog references:33`) — is false. The serialized snapshot records the catalog-injected value.

**Fix:** change `events.ts:137` to `affectedSystems: [...definition.affected_systems]` (a shallow copy of the `readonly string[]`). Add a post-tick assertion `expect(sharedCatalogReferences(run.state, run.catalog)).toEqual([])` to `tests/property/engine/state-canonical.test.ts` so the season path is covered, not just opening state.

---

## F2 — Critical: the catalog-reference guard has no production caller

**File/symbol:** `src/farmbench/engine/state/catalog-reference.ts#assertNoCatalogReferences:45-55` (and `#sharedCatalogReferences:35-42`, `#collectObjectReferences:5-32`). A whole-repo search finds the definition and `tests/property/engine/state-canonical.test.ts:134,142` only — zero calls in `src/` or `scripts/`.

**Live-caller chain (missing):** `createRun` (`facade.ts:154`) and `endPhase` (`facade.ts:269-272`) call `assertStateInvariants` but not the catalog guard; `assertStateInvariants` (`engine/state/invariants.ts`) does not import it; `restoreRun` (`facade.ts:195-219`) checks only the catalog hash; `session-commit.ts#commitSessionPhase` and `snapshot-storage.ts#writeSnapshotImpl` call neither.

**`--seed 1` probe:** all 1460 phases advanced with `end_phase:OK`/`end_day:OK` while `sharedCatalogRefs` grew 0 → 1 → 3; the guard would have rejected from ~tick 101 onward.

**Impact:** the ban is advisory/test-only. `lat.md/state-seams.md#Catalog references:35` describes a live reachability guard; there is none on commit or reload.

**Fix:** call `assertNoCatalogReferences(state, catalog)` in `facade.ts#createRun:154`, in `#endPhase:269-272` whenever validation runs, and in `#restoreRun` after the `structuredClone` at line 202; also call it in `session-commit.ts#commitSessionPhase` before `writeSnapshotImpl` so an aliased state cannot be persisted. Add a regression test that a tick producing an alias is rejected at commit.

---

## F3 — High: catalog-hash binding is recorded but never enforced on reload

**File/symbol:** `src/farmbench/engine/facade.ts#restoreRun:195-201` contains the only hash-match check (`options.catalogHash !== catalog.hash` → throw). Whole-repo references to `restoreRun` are only its definition, two public-barrel re-exports (`public/engine.ts:769`, `public/engine-core.ts:72`), and tests (`tests/unit/engine/facade.test.ts`, `tests/unit/engine/state-immutability.test.ts`).

**Live-caller chain (missing):** persisted reads go through `src/farmbench/persistence/run-store.ts#readLatestSnapshot:371-384` → `src/farmbench/persistence/snapshot-storage.ts#readSnapshotImpl:269` → `src/farmbench/persistence/persisted-json.ts#parsePersistedState:76`, none of which load a catalog or compare `meta.catalogHash` (returned as metadata at `run-store.ts:379`). `run-manifest.ts#verifyRunManifest:103` does compare hashes, but only when explicitly invoked by CLI `verify-run`.

**`--seed 1` probe:** `restoreRun` with a rehashed edited catalog succeeds when called directly (`restoreSucceeded: true`, `stateHashSame: true`, `idsSame: true`); the store path returns the catalog hash without enforcement. `catalog check` and `createRun` both record `22b2ffe4…`; the edited register produced `2bfecfc4…`.

**Impact:** a catalog edit between sessions cannot be detected on the normal reload path, so provenance's "catalog hash pins the data" guarantee is not a live gate.

**Fix:** thread the loaded catalog and stored `catalog_hash` into snapshot materialization (make `readSnapshotImpl`/`readLatestSnapshot` delegate to `restoreRun` or a shared `assertCatalogHash`), and add an optional catalog parameter to `parsePersistedState` that fails closed on mismatch.

---

## F4 — High: the identity-keyed state-hash cache masks catalog-driven in-place mutation

**File/symbol:** `src/farmbench/engine/facade.ts#stateHash:328-330` calls `canonicalHashCached(state)`; the cache is a `WeakMap` keyed by state identity (`facade.ts:34`, `SNAPSHOT_CACHE` at 33-36).

**Live-caller chain:** `snapshot(run)` (`facade.ts:312-324`) → `stateHash` for the persisted snapshot hash; `src/farmbench/runner/session-commit.ts#commitSessionPhase` stores the hash; `src/farmbench/persistence/run-manifest.ts` verifies it. Because the event alias (F1) mutates an existing array inside an unchanged state object, the cache returns the pre-edit digest.

**`--seed 1` probe:** after the catalog edit, cached `stateHash` = `b28cddf2…` (unchanged) while fresh `canonicalHash(state)` = `3c418b2a…` and `stateHash(JSON.parse(JSON.stringify(state)))` = `3c418b2a…`; `freshHashDetectsEdit: true`, `cachedHashStale: true`. The JSON snapshot contained the injected value.

**Impact:** hash-valid state is not necessarily byte-valid state; tamper verification (`lat.md/provenance-integrity.md#Snapshot integrity:13-17`) can pass on mutated state.

**Fix:** compute a fresh `canonicalHash(state)` at commit/snapshot boundaries in `session-commit.ts`/`snapshot-storage.ts#writeSnapshotImpl`, and either drop `canonicalHashCached` from `stateHash` or invalidate it whenever catalog data can mutate. Add a test asserting `stateHash(s) === canonicalHash(s)` after an in-place catalog edit.

---

## F5 — Medium: no catalog identity or version on the agent-facing surface

**File/symbol:** `src/farmbench/engine/observe.ts#buildObservation:667` (31 observation keys, none naming the catalog or a hash) versus `src/farmbench/cli/commands/catalog.ts#runCatalogCommand:39` which prints `catalogHash`.

**Live-caller chain:** `createSession` → dispatcher `get_observation` → `cachedObservation`/`buildObservation` (`observe.ts:89-108,667`); `buildObservation` takes only `FarmState`, so it cannot see `run.catalog.hash`. `listTools()` has no `get_catalog_version` (probe `catalogBrowseToolNames: []`).

**`--seed 1` probe:** `orientation.observationKeys` has no catalog/hash key; `get_crop_guide` is present but is a single-crop helper with a code-defined bulletin, not a register/version browser.

**Impact:** an agent cannot tell which catalog version its stored ids refer to, so it cannot settle the ban through tools.

**Fix:** pass `catalogHash` into observation options and add a `catalog` view to `buildObservation`; add read-only `get_catalog_version` / `get_catalog_integrity` tools (`{ catalogHash, stateHash, sharedCatalogReferences, guardOk }`) to `src/farmbench/tools/registry/observability.ts#observabilityToolEntries`, regenerate `input-schema-fallbacks.json` and `api-manifest.json`.

---

## F6 — Medium: the only reference-discipline test covers opening state, not ticks

**File/symbol:** `tests/property/engine/state-canonical.test.ts:130-161` — `catalog reference discipline` asserts `sharedCatalogReferences(state, loaded) === []` and a rejected planted record only on the opening state built by `buildStartingState`.

**Live-caller chain:** the test imports `buildStartingState`, `sharedCatalogReferences`, `assertNoCatalogReferences`; it never constructs a session or advances a phase, so the `createEventSystem` write at `events.ts:137` is never exercised.

**`--seed 1` probe:** the same assertion passes at t0 (0 shared refs) and would fail at t365 (1) and t1460 (3). The property suite is green while the runtime guarantee is violated.

**Impact:** CI gives false assurance on the exact contract under audit.

**Fix:** extend the property test to advance N phases through `createSession`/`invokeTool('end_phase')` and repeat the no-shared-references and guard assertions at each checkpoint; add a catalog-edit step asserting `canonicalHash(state)` and serialized state are unchanged.

---

## F7 — Low: observation shows stored ids but never labels them against catalog definitions

**File/symbol:** `src/farmbench/engine/observe.ts#FieldObservation:173-190` exposes `crop: { id, stage }` (built at `observe.ts:672-684`); `get_crop_guide` returns catalog-derived `gddTarget` but carries no bundle/definition identity linking the two.

**Live-caller chain:** `buildObservation` ← `get_observation` tool; `get_crop_guide` ← `infoAdviceToolEntries` / observe registry. Both are live, but no field states that `id` is a copied catalog id or which register/version produced it.

**`--seed 1` probe:** after `plant_field`, state stand `{ cropId: 'corn', stage: 'emergence' }` and observation `field.crop === { id: 'corn', stage: 'emergence' }`; `observationMentionsCatalogDefinitionName: false`. This is correct behavior but unlabeled, so the id-vs-definition distinction is implicit.

**Impact:** low — functional, but the agent cannot cite the id/definition boundary in its own reasoning or reports.

**Fix:** add an `idSource: 'catalog'` tag and the catalog hash to id-bearing observation views, and have `get_crop_guide` echo the resolved definition id plus bundle hash.

---

## Severity summary

| ID | Severity | One-line |
|---|---|---|
| F1 | Critical | `events.ts#createEventSystem:137` embeds `catalog.events[].affected_systems` in state; catalog edits silently mutate stored runs |
| F2 | Critical | `assertNoCatalogReferences` has zero production callers; the ban is test-only |
| F3 | High | `restoreRun` catalog-hash gate has no production caller; store reads never enforce it |
| F4 | High | identity-keyed `stateHash` cache stays stale after catalog-driven in-place mutation |
| F5 | Medium | no catalog hash/version in observation or any catalog-browse tool |
| F6 | Medium | reference-discipline property test covers only opening state, not ticks |
| F7 | Low | stored ids are surfaced but never labeled against catalog definitions |
