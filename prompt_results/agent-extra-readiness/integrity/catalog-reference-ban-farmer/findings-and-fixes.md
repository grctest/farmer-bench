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

## Implementation status (2026-12-31)

All five findings were implemented in the live tree and verified with targeted
checks. Nothing was left partial or as follow-up.

| Finding | Severity | Status | Files / symbols changed | Test or probe evidence |
|---|---|---|---|---|
| F-1 | Medium | Implemented and verified | `scripts/reference-year.ts` (artifact now carries `catalogHash: catalog.hash`); `scripts/reference-year-common.ts` (`ReferenceArtifactSchema` optional 64-char `catalogHash`, `catalogHashDriftProblem`); `scripts/check-reference-year.ts` (fails on a recorded hash that differs from the loaded bundle) | `tests/unit/engine/catalog-pin-and-snapshot-guards.test.ts` — F-1 cases (`catalogHashDriftProblem` absent/match/mismatch/malformed; schema accepts 64 chars, rejects 63) |
| F-2 | Low | Implemented and verified (documentation) | `lat.md/catalog.md` — names `dispatcher.ts#createSession` (`assertCatalogHashMatches`) as the live replay/resume guard, and states `facade.ts#restoreRun` is a public/test helper with no live in-src caller | `lat check` after the edit added no error for `lat.md/catalog.md` (pre-existing 263-error baseline unchanged by this file) |
| F-3 | Low | Implemented and verified | `src/farmbench/persistence/snapshot-storage.ts#writeSnapshotImpl` (optional `catalog` param calls `assertNoCatalogReferences` before `canonicalStringify`); `run-store.ts` (`createRun`/`writeSnapshot`/`commitPhase` thread optional `catalog`); `run-manager.ts` (`CreateRunInput.catalog`); live callers wired in `session-commit.ts`, `season/attempt.ts`, `cli/commands/run.ts`, `_elysia/sessions/manager.ts`, `validity/performance.ts` | `tests/unit/engine/catalog-pin-and-snapshot-guards.test.ts` — F-3 case: `store.writeSnapshot` with a catalog-embedded state throws `catalog object reference`; clean write succeeds |
| F-4 | Low | Implemented and verified | `src/farmbench/engine/state/invariants.ts` (`StateInvariantContext.grainHandling`, `assertStateInvariants`/`stateInvariantVerdicts` context, `assertStorageAssignments` reads pinned profiles with static fallback); threaded at `facade.ts`, `tick.ts#RunTickOptions.grainHandling`, `dispatcher.ts`, `scenario.ts`, `verify-run.ts`, `_elysia/routes/runs.ts`, `machinery-repair.ts` | `tests/unit/engine/catalog-pin-and-snapshot-guards.test.ts` — F-4 cases: static fallback still rejects the dry lot; a pinned `grainHandling` replaces the static lookup (relaxed ceiling passes, stricter ceiling rejects) |
| F-5 | Info | Implemented and verified | `src/farmbench/tools/tool-codes.ts` (`CATALOG_PIN_MISMATCH` in `BOUNDARY_RESULT_CODES`, `isCatalogPinMismatchError`, `classifyToolError` mapping); `src/farmbench/cli/commands/replay.ts` (`writeReplayFailure` emits `CATALOG_PIN_MISMATCH: …`); `src/_elysia/app/src/errors.ts` (`toApiError` attaches `details.toolResultCode`) | `tests/unit/engine/catalog-pin-and-snapshot-guards.test.ts` — F-5 case: restore/resume TypeErrors classify as `CATALOG_PIN_MISMATCH` (`harness:false`), unrelated TypeError stays `HARNESS_ERROR`; `/tmp/catprobe/probe-fixed.ts` probe printed `classifiedCode: CATALOG_PIN_MISMATCH`, `codeKnown: true` |

### Intentional behavior changes / stale artifacts

- `writeSnapshot`/`commitPhase`/`createRun` now reject a catalog-embedded state
  at the persistence boundary when the caller supplies the catalog. Live
  session and CLI callers do supply it; callers that pass no catalog keep the
  previous behavior.
- `assertStateInvariants(state, { grainHandling })` now validates wet-holding
  clocks against the pinned bundle at run boundaries; catalog-less validation
  falls back to the shipped JSON.
- `docs/reference/scripted-year-baseline.json` still has no `catalogHash`: the
  committed artifact predates the field and re-running `bun run reference:year`
  needs a year-long run (not run per instructions). The schema and checker
  accept an absent legacy hash and will bind a recorded hash on the next
  regeneration. Comparability impact: the published year proof remains
  implicitly bound only until it is regenerated; the drift checker will then
  fail loudly if the loaded catalog changes.
- Re-running the reference-year check or script in this workspace is currently
  blocked by a pre-existing cyclical-import TDZ error
  (`lifecycle-drivers-environmental.ts` → `animal-enterprises.ts`:
  `Cannot access 'WOOL_LB_PER_SHEEP_SHEARING' before initialization`) caused by
  unrelated in-tree changes; it is not introduced by these fixes.

### Unrelated pre-existing checks observed

- `tests/unit/tools/boundary.test.ts` has a pre-existing failure in
  "every literal handler code is registered in the taxonomy" listing 16
  unrelated unregistered handler codes (e.g. `TRAFFIC_OVERRIDE_NOT_EQUIPPED`,
  `COVENANT_DEFAULT`, `LOT_BLOCKED`). `CATALOG_PIN_MISMATCH` is registered and
  does not appear in that list.
