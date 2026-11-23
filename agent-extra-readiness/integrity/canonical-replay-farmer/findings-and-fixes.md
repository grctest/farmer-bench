# Findings and fixes — canonical replay farmer

Severity order: Critical → High → Medium → Low. Every finding cites a file/symbol pair with its live-caller chain or a fixed-seed `--seed 1` probe that produced the observed result. Probe outputs are summarized in [README.md](README.md); all probes ran against the live tree (which other processes were concurrently editing) and no `src/`, `tests/`, `lat.md/` file was changed by this audit.

---

## F1 — Critical: `farmbench run --seed 1` persists nothing, so the replay/manifest loop is unreachable

**File/symbol:** `src/farmbench/cli/commands/run.ts#runRunCommand:188-238` — after driving the year it only `writeOutput(JSON.stringify(result))`; there is no `openRunStore`, `createRun`, `writeRunManifest`, or `writeRunArchiveManifest` call in the file.

**Live-caller chain:** `src/farmbench/cli.ts#runCli` → `runRunCommand` → `src/farmbench/runner/dispatcher-scripted.ts#runDispatcherNoopYears:78` calls `createSession(run, undefined, undefined, …)` with `persistence` omitted → `src/farmbench/runner/session-commit.ts#commitSessionPhase:69` returns early (`if (session.persistence === undefined) return`) → no snapshots, day logs, or transcript rows are written. `README.md:33` and `lat.md/cli-and-operations.md#Replay and reporting` confirm replay reads persisted evidence, but no run command produces it.

**`--seed 1` probe:** `bun run farmbench run --seed 1` twice produced byte-identical stdout (`cmp: IDENTICAL`) with `{"seed":"1","steps":1460,"finalHash":"21cf24d5…","navCents":20052656}`. Afterward `find "$FARMBENCH_DATA_DIR" -type f` returned nothing — the data directory did not exist. `bun run farmbench --help` shows `replay <dir>`, `timeline <dir>`, `verify-run <dir>` all require a persisted run dir.

**Impact:** the agent can observe a canonical hash but can never produce or verify the sealed manifest / replay frames the persona is asked to compare. The bit-identical claim is untestable through the documented public surface.

**Fix:** (1) add a `--persist` flag to `runRunCommand` (default on for a new `replay-run` command) that calls `createManagedRun`/`openRunStore`, `store.createRun(...)`, passes `SessionPersistence` to `createSession` (`dispatcher.ts#createSession:363`), finalizes via `finishManagedRun`/`scoreRunAtStop`, then `writeRunManifest` + `writeRunArchiveManifest`; (2) print the run id/dir in the result JSON; (3) document the command in `README.md:43-46` and `lat.md/cli-and-operations.md#Command surface`; (4) add an end-to-end test that a seed-1 run produces a verifiable dir.

---

## F2 — Critical: facade `stateHash` goes stale against `canonicalHash` after in-place mutation

**File/symbol:** `src/farmbench/engine/facade.ts#stateHash:328-330` delegates to `src/farmbench/core/canonical.ts#canonicalHashCached:48-56`, whose `WeakMap CANONICAL_STRING_CACHE` (`canonical.ts:16`) is keyed by object identity at `encode:99-100,159`. `src/farmbench/runner/dispatcher.ts#createSession:366-377` mutates `run.state.extendedSystems` in place, breaking `lat.md/design-decisions.md#Immutable state`.

**Live-caller chain:** `facade.ts#snapshot:312-324` → `stateHash` → `canonicalHashCached`; `createSession` is called by `src/farmbench/runner/dispatcher-scripted.ts#runDispatcherNoopYears:78` and the season attempt path. `src/farmbench/persistence/run-manifest.ts#writeRunManifest:61` and `verifyRunManifest:102` call the uncached `canonicalHash` on the same states — so the two hashing surfaces can disagree.

**`--seed 1` probe (probe D):** `stateHash(run.state)` and `canonicalHash(run.state)` both `7952f8be…`; after `createSession(run)` mutated the state, `stateHash` still returned `7952f8be…` but `canonicalHash` returned `fb1aed98…` — `cachedStale:true`, `equalAfter:false`.

**Impact:** the "single deterministic serialization feeds the state hash" guarantee fails in a live path. A facade-derived snapshot hash and a manifest/archive hash can disagree for the same state with no tampering, which is precisely the silent drift the integrity chain is meant to catch.

**Fix:** (1) change `facade.ts#stateHash` to call `canonicalHash(state)` (uncached), or make `canonicalHashCached` invalidation-safe; (2) make `createSession` build a new `FarmState` object rather than mutate `run.state.extendedSystems`; (3) add a regression test asserting `stateHash(s) === canonicalHash(s)` after `createSession(s)` and after every documented mutation path.

---

## F3 — High: public `verifyRunManifest` checks the hash but not domain validity

**File/symbol:** `src/farmbench/persistence/run-manifest.ts#verifyRunManifest:76-105` imports `canonicalHash` but never `assertStateInvariants`; `writeRunManifest:52-73` likewise seals an invalid state without checking. The helper is public (`src/farmbench/public/persistence.ts:37`, `api-manifest.json:967`), contradicting `lat.md/cli-and-operations.md#Verification depth:39-41`.

**Live-caller chain:** only production caller `src/farmbench/cli/commands/verify-run.ts#runVerifyRun:37` happens to call `assertStateInvariants` itself at line 28; any other consumer of the exported helper gets hash-only verification. `src/farmbench/validity/evidence.ts#collectArchiveEvidence` is the documented place archive proofs are assembled (`lat.md/validity-evidence.md#Archive and drift comparison`), where self-attested flags are already trusted.

**`--seed 1` probe (probe A):** state corrupted to `finance.cashCents = -1`, sealed with `writeRunManifest`, then `assertStateInvariants(invalid)` threw `ledger cash must equal the finance cash balance` while `verifyRunManifest(...)` returned **`true`**.

**Impact:** a hash-valid but domain-invalid state passes the named verifier. The doc guarantee is true only by accident of one CLI wrapper's extra call.

**Fix:** (1) import `assertStateInvariants` into `run-manifest.ts` and call it in `writeRunManifest` (throw before sealing) and `verifyRunManifest` (catch → `false`); (2) keep the CLI call as defence-in-depth; (3) add a regression test reproducing the probe for both helpers; (4) update `lat.md/persistence.md#Manifests and archives` and `lat.md/cli-and-operations.md#Verification depth` to name both layers.

---

## F4 — High: sealed manifest is not byte-reproducible across identical seed runs

**File/symbol:** `src/farmbench/persistence/run-manifest.ts#writeRunManifest:63` stamps `createdAt: new Date().toISOString()`; `src/farmbench/persistence/archive.ts#buildRunArchive:138-149` hashes every non-transient file in the run directory — including `manifest.json` — into `rootHash`.

**Live-caller chain:** `src/farmbench/cli/commands/archive-run.ts#runArchiveRun:31-32` → `writeRunManifest` → `writeRunArchiveManifest`; `runVerifyRun:43` → `verifyRunArchiveManifest`. So the wall-clock value propagates from the manifest into the archive seal that verification trusts.

**`--seed 1` probe (probe C):** sealed the same opening state twice; `stateHash` was identical (`7952f8be…`) but manifest bytes differed (`createdAt "2026-11-22T13:41:24.159Z"` vs `"…24.185Z"`), `sameStateManifestBytesEqual: false`. Because the archive hashes that file, `rootHash` also differs.

**Impact:** "Every publication claim can be re-derived from bytes" (`lat.md/provenance-integrity.md`) and "wall-clock time is excluded from state and hashing" (`lat.md/design-decisions.md#Determinism first`) do not hold for sealed manifests/archives; a byte-for-byte re-run comparison fails by construction.

**Fix:** (1) derive `createdAt` from a deterministic run coordinate (seed + tick) or move it outside the hashed seal as non-binding provenance; (2) if wall-clock provenance is required, exclude `createdAt` from `archive.rootHash` and document that manifests are provenance-bound, not byte-reproducible; (3) add a regression test that two seed-1 seals are byte-identical.

---

## F5 — High: provider-free `mock` season fails report build, blocking sealed manifests

**File/symbol:** `src/farmbench/season/reports.ts#buildSeasonReport` / `#manifestsToResultRecords` (documented at `lat.md/season-workflows.md#Reports:35`) produce result records that fail `RunResultRecordSchema` validation in `src/farmbench/runner/results.ts` (`/score/opening`, `/score/terminal`, and their `holding`/`forced` bases carry additional properties).

**Live-caller chain:** `src/farmbench/cli.ts#runCli` → `src/farmbench/season/cli.ts#runSeasonCli` → `writeSeasonReport`/`buildSeasonReport` → schema-validated output; the only provider-free adapter with a passing preflight is `mock` (`bun run farmbench models`: `mock`, `preflight.ok:true`).

**`--seed 1` probe:** `bun run farmbench season --season probe10 --provider mock --model mock --seed 1 --days 4 --runs 1` → exit 1, `{"kind":"season_report_failed", "reason":"Invalid run result record: /score/opening must NOT have additional properties; /score/terminal ...; /score/openingBases/holding ..."}`. Only `seasons/~probe10/manifest.json` and `progress.jsonl` were written; no run-replay directory.

**Impact:** the agent cannot produce a complete sealed manifest or replay artifact through any provider-free public path — `farmbench run` writes nothing (F1) and the season path fails before sealing.

**Fix:** (1) align `manifestsToResultRecords` score shaping with `RunResultRecordSchema` (strip extra keys) or widen the schema to the fields actually produced; (2) add a provider-free season regression test with a short horizon asserting a valid report and sealed manifest; (3) document the mock provider as the canonical replay harness in `lat.md/providers.md`/`lat.md/season-workflows.md`.

---

## F6 — Medium: observation exposes no canonical state hash and no replay/integrity tool

**File/symbol:** `src/farmbench/engine/observe.ts#Observation:444` has no hash field; `src/farmbench/tools/registry/observe.ts#observeToolEntries` order-0 `get_observation` handler (`:256-272`) spreads `buildObservation` + `rumours` only; `src/farmbench/tools/registry/observability.ts#observabilityToolEntries` has no hash/frame/manifest tool.

**Live-caller chain:** dispatcher persona `get_observation` → `buildObservation` → agent; `input-schema-fallbacks.*` are live (`src/farmbench/tools/registry.ts:238-243,338-342`), so tool arguments are not the blocker — the missing field/tool is.

**`--seed 1` probe (probe A):** observation keys list had no hash key (`hasHashKey:false`, `hasStateHash:false`); registry scan for `hash|replay|manifest|verify|frame|seal` returned only `get_observation`, `verify_field`, `verify_task`, `verify_ecosystem_credits`, `get_season_manifest` (the last is a season manifest reader, not a run hash/frame tool).

**Impact:** the agent cannot observe the canonical hash before/after actions, so it cannot assert hash transitions or confirm a frame-for-frame match from inside the season.

**Fix:** (1) add `stateHash` to `Observation` populated by `facade.ts#stateHash`; (2) add read-only `get_run_integrity` to `observabilityToolEntries` returning `{stateHash, catalogHash, frameCount, manifestSealed, lastVerified}`; (3) add `farmbench state-hash --seed 1`; (4) link the new field/tool from `lat.md/tools.md#Observations`.

---

## F7 — Medium: `buildFullReplayTimeline` is a log timeline, not state replay frames

**File/symbol:** `src/farmbench/runner/replay-cursor.ts#buildFullReplayTimeline:225-242` only merges/sorts `dayLogs`, `events`, `transcript` inputs; its `RunTimelineEntry[]` carries no `state`/`stateHash` and it never re-executes the engine or validates a hash.

**Live-caller chain:** sole production caller `src/farmbench/cli/commands/timeline.ts#runTimeline:78`, which rebuilds the inputs from persisted day logs/transcript (`timeline.ts:25-82`). Real state frames exist in `replay-cursor.ts#openReplayCursor:64-91`, but nothing calls `buildFullReplayTimeline` to verify them.

**`--seed 1` probe (probe A):** 6 entries from shuffled inputs sorted deterministically (`deterministicAcrossOrder:true`) but `entriesHaveState:false`; this is a chronological evidence timeline, not "frames that reproduce the run exactly" as `lat.md/runner-internals.md#Replay timelines and perturbation` states.

**Impact:** the documented replay-timeline helper cannot demonstrate frame-for-frame reproduction or hash equivalence; verification of frames is cosmetic at this seam.

**Fix:** (1) document the helper as a chronological evidence timeline, or add per-frame `stateHash` from `openReplayCursor` and verify each with `canonicalHash(frame.state)`; (2) add `farmbench timeline <dir> --verify-hashes` that fails on mismatch; (3) update `lat.md/runner-internals.md#Replay timelines and perturbation` and `lat.md/cli-commands.md#Replay, timeline, and diff` to the implemented behavior.

---

## F8 — Low: `stepCursor` is a published helper with no live caller

**File/symbol:** `src/farmbench/runner/replay-cursor.ts#stepCursor:103-112` is exported and documented in `lat.md/runner-internals.md#Replay timelines and perturbation:77` ("assemble and seek a frame timeline").

**Live-caller chain:** none. A grep of `src/`, `scripts/`, `tests/` found only the definition; `src/farmbench/cli/commands/replay.ts` uses `seekCursor`, `cursorFrame`, `diffFrames`, `formatFrameDiff`, and `openReplayCursor`, but never `stepCursor`. It is explicitly accepted as dead in `scripts/unused-exports-baseline.json:215` (`"src/farmbench/runner/replay-cursor.ts:stepCursor"`), so the repo already knows it is unwired (`lat.md/scripts-and-tooling.md#Static type and module gates`).

**Impact:** the navigation half of the replay cursor is dead code; an agent cannot step frames one at a time even though the helper exists.

**Fix:** wire `stepCursor` into `src/farmbench/cli/commands/replay.ts` (e.g. `--step <n>`), or delete it and remove the docs reference.

---

## F9 — Low: `assertNoCatalogReferences` has no production caller

**File/symbol:** `src/farmbench/engine/state/catalog-reference.ts#assertNoCatalogReferences:45` (with `#sharedCatalogReferences:35` and `#collectObjectReferences:5`), documented in `lat.md/state-seams.md#Catalog references:35` as "the reachability guard that rejects state pointing into catalog data".

**Live-caller chain:** none in `src/` or `scripts/`; only `tests/property/engine/state-canonical.test.ts:134-165` calls it. State is therefore never checked for embedded catalog objects at the `createRun`/`endPhase`/persist boundary.

**Impact:** a state that references catalog objects would serialize those bytes into its canonical hash without rejection — another way a "hash-valid" state can be domain-invalid, and a silent-drift vector across runs that load different catalogs.

**Fix:** call `assertNoCatalogReferences(state, catalog)` from `src/farmbench/engine/state/invariants.ts#assertStateInvariants` hub or at `facade.ts#createRun`/`#endPhase`; otherwise remove the doc claim.

---

## Severity summary

| ID | Severity | One-line |
|---|---|---|
| F1 | Critical | `farmbench run --seed 1` persists no run; replay frames/sealed manifests unreachable |
| F2 | Critical | facade `stateHash` goes stale vs `canonicalHash` after `createSession` mutation (identity cache) |
| F3 | High | public `verifyRunManifest` accepts hash-valid, domain-invalid state (no invariants) |
| F4 | High | wall-clock `createdAt` makes sealed manifest/archive bytes non-reproducible |
| F5 | High | provider-free `mock` season fails report build; no sealed manifest via that path |
| F6 | Medium | observation exposes no state hash; no hash/frame/integrity tool |
| F7 | Medium | `buildFullReplayTimeline` is a log timeline, not verified state frames |
| F8 | Low | `stepCursor` has no live caller |
| F9 | Low | `assertNoCatalogReferences` has no production caller |
