# Findings and fixes

Re-derived 2026-12-29 from the current tree for
`prompts/extra-prompts/integrity/09-catalog-reference-ban-farmer.md`.

Evidence classes: `runtime-probed` (fixed seed 1 dispatcher probes, outputs in
[verification.md](verification.md)), `source-verified` (file/symbol + live
caller chain), `committed-reference` (seed-1 year artifacts), `lat.md`.

## What works (no finding)

- **The ban is enforced, not advisory.**
  `src/farmbench/engine/state/catalog-reference.ts#assertNoCatalogReferences` is
  called on every commit and reload boundary: `dispatcher.ts:424`
  (`createSession`), `dispatcher.ts:1665` (per-call commit),
  `facade.ts:222` (`createRun`), `facade.ts:272` and `:282` (`restoreRun`),
  `facade.ts:306` and `:349` (`endPhase`), `facade.ts:387` (`applyFieldZones`).
  Probe: identity and shallow-copy leaks both raise
  `TypeError: farm state embeds 22 catalog object reference(s)`.
- **Stored state is id-only.** Seed-1 probes report `0` shared references at
  opening, after `buy_livestock` (the catalog-EPD copy path), after 11 dispatcher
  phases (day 4), in `get_observation`, and after a JSON round-trip. State JSON
  contains no catalog definition keys; `stateHash` survives the round-trip.
- **Catalog identity is stable and content-bound.** `hashCatalogBundle` is
  stable across a cache clear + reload and changes when a value is edited
  (`052868c4…` → `dd428f57…`); it covers all 32 `CatalogBundle` tables and the
  bundle is deep-frozen at load.
- **A between-session catalog edit is refused, not silently applied.**
  `restoreRun` throws `TypeError: run snapshot catalog hash does not match loaded
  catalog`, and `createSession` (the `replay --resume` shape) throws
  `TypeError: run catalog hash … does not match loaded catalog … replay/resume
  requires the catalog the run was created with`.
- **Suite check:** 22 pass / 0 fail across the five catalog-reference test files.

## Findings (severity-ranked)

### F-1 — Medium — the published seed-1 year artifact carries no catalog hash

- **Where:** `docs/reference/scripted-year-baseline.json`; writer
  `scripts/reference-year.ts` (`reference:year`), schema/checker
  `scripts/reference-year-common.ts`, `scripts/check-reference-year.ts`.
- **Evidence:** the artifact's top-level keys are `kind, schemaVersion, driver,
  ruleset, days, allFields, years, seeds, attempts, scenarioSeed,
  mechanicScenarios, mechanicBands, lensCounterfactuals`; the string
  `catalogHash` does not occur anywhere in the file. `scripts/reference-year.ts`
  never reads `bundle.hash`, and the `attempt` rows carry only
  `seed/outcome/openingNavCents/terminalNavCents/profitCents/profitable/
  harvestedCropLots/finalHash`.
- **Impact:** the year-scale proof that state is decoupled from catalog edits
  cannot be audited against the catalog bundle it was produced with; the only
  binding is implicit (re-running `check-reference-year.ts` recomputes the
  attempts from the current catalog and would fail on drift). Compare the run
  record, which does carry `catalogHash`
  (`src/farmbench/persistence/run-manifest.ts:31`).
- **Fix:**
  - `scripts/reference-year.ts`: add `catalogHash: (await loadCatalogBundle()).hash`
    to the published artifact object (it already imports `loadCatalogBundle`).
  - `scripts/reference-year-common.ts`: add
    `catalogHash: Type.String({ minLength: 64, maxLength: 64 })` to the artifact
    schema.
  - `scripts/check-reference-year.ts`: after reading the artifact, assert
    `artifact.catalogHash === (await loadCatalogBundle()).hash` and report a
    clear `reference drift: catalog hash …` message.

### F-2 — Low — `restoreRun` has no live production caller; the live reload guard is `createSession`

- **Where:** `src/farmbench/engine/facade.ts#restoreRun` (line 263), exported via
  `src/farmbench/public/engine.ts:831` and `src/farmbench/public/engine-core.ts:78`.
- **Evidence:** `rg restoreRun src` returns the definition and public re-exports
  only; every other occurrence is in `tests/*`. The real reopen path for
  persisted runs is `src/farmbench/cli/commands/replay.ts:259`, `:368`, `:510`,
  which build a session with `createSession` and reach the pin through
  `assertCatalogHashMatches` (`src/farmbench/runner/dispatcher.ts:406`).
- **Impact:** the docs' "restore path" guard (`lat.md/catalog.md:17` names
  `restoreRun`) is not on the shipped reopen seam; an engineer auditing from the
  doc would exercise a function no production code calls. No behavioural hole —
  the live path is guarded — but the doc/code mapping is misleading.
- **Fix:** either (a) route resume through `restoreRun` (which already calls
  `assertNoCatalogReferences` before cloning and after), or (b) amend
  `lat.md/catalog.md` / `lat.md/state-model.md` to name `createSession` +
  `assertCatalogHashMatches` as the live reload guard and mark `restoreRun` as a
  public/test helper. Option (b) is smaller and keeps the current path.

### F-3 — Low — `writeSnapshotImpl` is not itself guarded

- **Where:** `src/farmbench/persistence/snapshot-storage.ts#writeSnapshotImpl`
  (`snapshot-storage.ts:62`).
- **Evidence:** the function serializes with `canonicalStringify(state)` and
  writes the digest; it never calls `assertNoCatalogReferences`. Callers are
  `src/farmbench/season/attempt.ts:742` and `:807`, both of which pass
  `session.run.state` (guarded at dispatch).
- **Impact:** any future writer that bypasses the session (CLI archive writer,
  migration tool) could persist state embedding a catalog row and the digest
  would still verify; the ban is only enforced upstream.
- **Fix:** in `writeSnapshotImpl`, call the guard when a catalog bundle is
  supplied (add an optional `catalog?: unknown` parameter, or accept the
  `FarmRun`), e.g.
  `if (catalog !== undefined) assertNoCatalogReferences(state, catalog);`
  at the top of the function before `canonicalStringify`.

### F-4 — Low — the invariant hub reads a raw catalog JSON module for grain handling

- **Where:** `src/farmbench/engine/state/invariants.ts:6`
  (`import grainHandlingCatalog from '../../catalog/data/grain-handling.json'`)
  used at `invariants.ts:957` for the wet-holding-clock check.
- **Evidence:** the check resolves the profile by `candidate.crop_id ===
  lot.productId` against the static JSON module rather than
  `run.catalog.grainHandling`, which is the hash-pinned bundle.
- **Impact:** no state reference is stored (not a reference leak), but a catalog
  edit that changed `safe_storage_moisture_pct` would not change the validation
  under a run whose pinned bundle differs; validation is not tied to the pinned
  bundle.
- **Fix:** pass the run's `catalog.grainHandling` (or the bundle) into
  `assertStateInvariants` through the existing options/context, and look up the
  profile there; keep the static import only for a pure, catalog-less call.

### F-5 — Info — no structured tool code for a catalog-pin mismatch

- **Where:** `src/farmbench/tools/tool-codes.ts` has no `CATALOG_PIN`/`CATALOG_*`
  code; `createSession`/`restoreRun` throw a bare `TypeError`
  (`dispatcher.ts:409`, `facade.ts:266`).
- **Evidence:** probe 7 prints the raw TypeError message.
- **Impact:** operator-facing CLI output is clear enough; an agent-facing API
  caller receives an untyped error instead of a coded envelope.
- **Fix:** add a `CATALOG_PIN_MISMATCH` code to `tool-codes.ts` and map the
  TypeError to it at the CLI/API boundary (do not change the throw sites).

## Notes

- No catalog-reference leak was found in the current tree: the reference sweep
  over `src/farmbench/engine/state/*.ts` found no state field typed to a catalog
  interface; only ids (`parcelId`, `varietyId`, `cropId`-style scalars) are
  stored.
- `sharedCatalogReferences`, `collectObjectReferences` and `detachCatalogReferences`
  all have live callers (`assertNoCatalogReferences`; `catalogGraph`;
  `facade.ts:343`, `registry-livestock-sales.ts:2443`,
  `registry-livestock-husbandry.ts:648`).
