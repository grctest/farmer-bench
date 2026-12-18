# Findings and fixes - canonical replay farmer

Severity: **Critical** = the central loop cannot be completed or verification is structurally always-failing; **High** = a sealed or documented guarantee is false in a way that affects evidence/publication; **Medium** = material gap with a workaround or limited blast radius; **Low** = documentation, dead code or hardening.

Counts: **Critical 1, High 5, Medium 9, Low 6** (21 findings).

---

## Critical

### F-01 - `replay --resume` can never verify a frame

**Where:** `src/farmbench/cli/commands/replay.ts#runReplayResume` (lines 189-299, comparison at 261-264).
**Caller chain:** `src/farmbench/cli.ts#runCli` replay router -> `runReplay` -> `runReplayResume` -> `RunStoreReader.readSnapshotStates` (`run-store.ts` line 607) -> `parseSnapshotRow` (`snapshot-storage.ts` line 338).
**Evidence:** `resumedStateHash = stateHash(session.run.state)` is the domain-prefixed `canonicalHash` (`engine/facade.ts` line 443), while `uninterruptedStateHash = target?.stateHash` is the stored raw `sha256HexUtf8(canonicalStringify(state))` (`snapshot-storage.ts` line 73, returned at line 359). They can never be equal for the same state. In addition `resumeAt = snapshots.at(-1)` is always the newest snapshot and the loop only advances forward, so a target at or before it is never replayed.
**Impact:** `--strict` always reports "different" when a target frame exists, and can report "equal" without replaying anything when no target is given and the snapshot already carries the session's `marketRhythm` seam (`createSession` -> `enableMarketRhythm`, `engine/market-rhythm.ts` line 183). The documented strict-replay probe is meaningless; the only test of the path covers an error branch, not the verdict.
**Fix:** resume from the snapshot at or before `--until-day`; compare canonical-to-canonical (recompute `canonicalHash(target.state)`) or raw-to-raw; refuse an out-of-range `--until-day`; add a test that replays a persisted run to an earlier day and asserts equality.

---

## High

### F-02 - The canonical state hash never reaches an AI agent

**Where:** `src/farmbench/providers/conversation.ts#toolResultContent` (lines 122-145).
**Caller chain:** `src/farmbench/providers/session.ts#runProviderDay` (line 1194 `appendBatchResults`) -> `toolResultContent`; the envelope is built by `src/farmbench/runner/dispatcher.ts#envelope` (line 727) with `stateHash` from `#snapshotCached`.
**Impact:** `stateHash`, `status` and `stateHashBefore` are dropped before the model sees a tool result. No tool returns a state hash in `data` (`src/farmbench/tools/registry.ts` line 1211 is only a declarative output schema). The farmer cannot capture or compare the canonical hash. The human dashboard does show it (`lat.md/web-client.md#Outcome banner`).
**Fix:** include `stateHash` (and `stateHashBefore` when present) in `toolResultContent`; add `stateHash`/`navBasis` to the `get_observation` payload.

### F-03 - Two state identities with no crosswalk

**Where:** `src/farmbench/persistence/snapshot-storage.ts#writeSnapshotImpl` (line 73) and `src/farmbench/persistence/run-store.ts#writeOpeningImpl` (line 947) use raw SHA-256; `src/farmbench/engine/facade.ts#stateHash` (line 444), `src/farmbench/persistence/run-manifest.ts` (lines 92, 145) and `src/farmbench/season/attempt.ts` (line 661) use domain-prefixed `canonicalHash`.
**Caller chain:** phase commits -> `commitPhaseImpl` -> `writeSnapshotImpl`; manifest write/verify -> `canonicalHash`.
**Impact:** the same unchanged state has two published hashes; replay frames (`replay-cursor.ts` line 98) and sealed manifests disagree by construction. The one cross-family comparison is F-01.
**Fix:** add a hash version/family column and compute both on read, or migrate persistence to `canonicalHash` with the raw digest kept as legacy; publish a `stateIdentity(state)` crosswalk; document which surface carries which family.

### F-04 - The season seal verifies itself, not the run

**Where:** `src/farmbench/season/manifests.ts#readSeasonManifest` (lines 245-319).
**Caller chain:** `src/farmbench/season/cli.ts#runSeasonCli` / `#runPilotReportCli` -> `readSeasonManifest` -> `verifyRunArchiveManifest` (`archive.ts` line 228).
**Impact:** `attemptContentHash` is recomputed from the same recorded fields, and archive bytes are verified, but `attempt.stateHash` is never checked against `<runDir>/manifest.json` or the newest snapshot, `attempt.archiveDigest` is never compared with the verified archive root (the verifier returns only a boolean), and `archiveContentSeal` is never recomputed. A self-consistent manifest with a fabricated state hash or archive digest passes `readPublicationSeasonManifest`.
**Fix:** in `readSeasonManifest`, read the run's `manifest.json`, require `attempt.stateHash === manifest.stateHash`, compare `attempt.archiveDigest` to the verified archive root (return the root from the verifier), and verify `archiveContentSeal` from `archive.json`. All are cheap file reads.

### F-05 - The local attempt seal is not reproducible for the same seed

**Where:** `src/farmbench/season/attempt.ts#executeAttempt` (lines 776-785) seals `archivePath` and `archiveDigest: archive.rootHash`; `archive.rootHash` comes from `src/farmbench/persistence/archive.ts#buildRunArchive` (lines 139-160) over `run.sqlite`, which contains wall-clock `created_at` values from `src/farmbench/persistence/run-manager.ts` (line 97), `src/farmbench/persistence/snapshot-storage.ts` (line 93) and `src/farmbench/persistence/run-store.ts` (lines 460, 711, 952, 1120).
**Caller chain:** `executeAttempt` -> `writeRunManifest` -> `writeRunArchiveManifest` -> `buildRunArchive`; `archiveDigest` is in `SCORED_ATTEMPT_FIELDS` (`manifests.ts` line 67) -> `attemptContentHash` -> `archiveSeal`.
**Impact:** two runs of the same seed produce different `attemptContentHash`/`archiveSeal`, contradicting `lat.md/season-workflows.md#Manifests and sealing` ("a seed's seal is reproducible across machines") and making the byte-for-byte manifest probe impossible. The docs elsewhere call the local seal operator-local, so the guarantee text is contradictory.
**Fix:** remove wall-clock values from archived bytes (logical archive export or deterministic timestamps), or move `archivePath`/`archiveDigest` out of the scored core into a separate local envelope; persist the portable seal as an additive field and verify it on read.

### F-06 - The only canonical replay-equality harness is dead scaffolding

**Where:** `src/farmbench/engine/authorized-probe.ts#buildProbeDigest` (line 95), `#probeDigestsMatch` (line 122), `#recordProbeCall` (line 62), `#recordProbeTickHash` (line 80), `#assertProbeAuthorized` (line 22).
**Caller chain:** none - no references in `src/`, `scripts/` or `tests/` (grep).
**Impact:** the one primitive that records dispatcher calls + per-tick state hashes into a canonical digest and compares two replays is unreachable and untested. `lat.md/validity-evidence.md` says recording is gated by `assertProbeAuthorized`, but nothing wires it.
**Fix:** wire a `replay --probe` (or a validity harness) that builds and compares probe digests for a fixed-seed run and its replay; or delete the module and the doc claim.

---

## Medium

### F-07 - Season manifest and report are wall-clock by default; a repeat season cannot be written

**Where:** `src/farmbench/season/manifests.ts#createSeasonManifestBundle` (line 122-158), `#writeSeasonManifest` (lines 184-242); `src/farmbench/season/reports.ts#buildSeasonReport` (line 330).
**Caller chain:** `season` CLI -> `orchestrateSeason` -> `writeSeasonManifest`; `buildSeasonReport` -> `writeSeasonReport`.
**Impact:** `generatedAt` defaults to `new Date().toISOString()`; the exclusive write then rejects a second identical season ("already exists with different content"). `--manifest-at` is a workaround, not the default.
**Fix:** derive `generatedAt` from the run clock or require it explicitly; keep it outside the sealed bytes.

### F-08 - The text-only tool surface is silently capped at 200 names

**Where:** `src/farmbench/providers/prompt.ts#visibleToolNames` (lines 321-371), `MAX_PROMPT_TOOL_NAMES = 200` (line 217), rendered at line 644.
**Caller chain:** `buildDayPrompt` -> `visibleToolNames`; registry modules contain ~528 `order:` entries across 97 files.
**Impact:** a text-only agent cannot discover most tools, and nothing says the list was truncated. Native tool callers are unaffected.
**Fix:** disclose `(+N more)` and provide a `list_tools`/paged discovery tool, or raise the cap and bound by characters.

### F-09 - The reference-year probe hashes a sanitized state copy

**Where:** `src/farmbench/runner/scripted.ts#sanitizeCanonicalInput` (lines 85-122), used at lines 424-426 and 971-973 before `stateHash`.
**Caller chain:** `scripts/check-reference-year.ts` -> `runScriptedFarmYears`; `docs/reference/scripted-year-baseline.json`.
**Impact:** undefined properties/array items are dropped or nulled before hashing, so a state that `canonicalHash` would reject can still match the committed `finalHash`.
**Fix:** hash the live state and let a canonical failure fail the probe; assert sanitize is identity.

### F-10 - `runtimeReprobe` hash evidence cannot change its decision

**Where:** `src/farmbench/validity/runtime-reprobe.ts#reprobeSeveritySample` (lines 68-84).
**Caller chain:** `src/farmbench/validity/persona-lanes.ts#runPersonaLensSweep` (line 343).
**Impact:** `beforeStateHash`/`afterStateHash` are recorded but `pass` is only `envelope.ok && code === expectedCode`; a read that mutates state or a phase advance that does nothing scores the same.
**Fix:** add per-seam hash expectations and fail on disagreement.

### F-11 - `reconcileManagedRunResult` republishes a persisted score without replay or seal

**Where:** `src/farmbench/persistence/run-manager.ts#reconcileManagedRunResult` (lines 268-292); `readRunScore` -> `parsePersistedScore` (`persisted-json.ts` lines 191-226) checks arithmetic only.
**Caller chain:** exported through `src/farmbench/public/persistence.ts`; no internal caller (grep of `src/` and `scripts/` finds only the definition and the barrel).
**Impact:** a tampered but arithmetically consistent score row becomes a fresh result card with no archive/manifest/invariant check.
**Fix:** verify the run manifest and archive first, and mark reconciled cards non-rankable or replay the opening/terminal states.

### F-12 - `verifyRunManifest` lets non-`TypeError` invariant failures escape

**Where:** `src/farmbench/persistence/run-manifest.ts#verifyRunManifest` (lines 113-124).
**Caller chain:** `src/farmbench/cli/commands/verify-run.ts#runVerifyRun` (line 37); `src/_elysia/app/src/routes/runs.ts` (lines 159, 866).
**Impact:** the documented `boolean` contract holds for `TypeError` but a `RangeError` (out-of-domain value, the documented error shape) propagates. The CLI exits 1; the dashboard route and library callers see an exception.
**Fix:** convert every invariant failure into a typed verdict (`{ok:false, reason}` or `PersistedDataError('INVALID_PERSISTED_DATA')`).

### F-13 - A second identical attempt cannot coexist with the first

**Where:** `src/farmbench/season/manager.ts#planSeasonAttempts` (line 142) sets a deterministic run id; `src/farmbench/persistence/run-directory.ts#createRunDirectory` (lines 91-99) reuses the directory; `src/farmbench/persistence/run-store.ts#createRun` (lines 343-361) inserts `run_meta` with that primary key.
**Impact:** re-running the same season/model/seed/run number fails on a SQLite uniqueness error instead of producing a second artifact to compare.
**Fix:** add an attempt-instance suffix, or refuse with a clear `RUN_ALREADY_EXISTS` and a documented fresh-directory path.

### F-14 - The dispatcher's after-hash is identity-cached

**Where:** `src/farmbench/runner/dispatcher.ts#snapshotCached` (lines 675-701); contrast `src/farmbench/engine/facade.ts#snapshot` (line 431) and `lat.md/design-decisions.md#Immutable state`.
**Impact:** on a cache hit the envelope returns a stored hash without re-serializing, so an in-place mutation is invisible unless `FARMBENCH_VERIFY_CACHE=1` (which also enables deep-freeze in `finalizeRun`, `facade.ts` lines 88-93).
**Fix:** hash uncached for envelope identity, or make the verification flag the default.

### F-15 - The portable seal is produced by nothing and verified only by hand

**Where:** `src/farmbench/runner/run-provenance.ts#portableProvenanceView` (lines 50-57, no caller); `src/farmbench/validity/production-verifiers.ts#verifyPortableSeal` (lines 174-188) invoked from `publish-gate.ts` only when `evidence.portableSeals.declaredSeal` is supplied.
**Impact:** the cross-machine artifact the docs rely on is neither emitted nor persisted by any manifest or result record.
**Fix:** write `portableSeal` into the attempt manifest as an additive field outside the local scored core, and recompute it in `readSeasonManifest`/`readPublicationSeasonManifest`.

---

## Low

### F-16 - `canonicalHashCached` has no production caller, and one doc says `stateHash` uses it

**Where:** `src/farmbench/core/canonical.ts#canonicalHashCached` (line 78); only callers are `tests/unit/zz-todo-v3-contracts.test.ts` and `tests/unit/runner/manifest-reproducibility.test.ts`. `lat.md/persistence.md` line 35 says `stateHash` delegates to it; `src/farmbench/engine/facade.ts#stateHash` calls uncached `canonicalHash`, matching `lat.md/design-decisions.md#Immutable state`.
**Fix:** correct the doc; delete the helper or mark it `@intentional-unwired`.

### F-17 - A comment misstates the snapshot digest

**Where:** `src/farmbench/persistence/snapshot-storage.ts` lines 69-73 ("canonicalHash = sha256 over the canonical string").
**Caller chain:** `src/farmbench/runner/session-commit.ts#commitSessionPhase` -> `RunStore.commitPhase` -> `commitPhaseImpl` -> `writeSnapshotImpl`.
**Fix:** state that the stored digest is the raw SHA-256 of the canonical string, distinct from the domain-prefixed `canonicalHash`.

### F-18 - Non-enumerable own properties are hash-invisible

**Where:** `src/farmbench/core/canonical.ts#encode` (line 198 uses `Object.keys`).
**Caller chain:** every digest path, e.g. `src/farmbench/engine/facade.ts#stateHash` (line 444) -> `canonicalHash` -> `canonicalStringify` -> `encode`; same for `snapshots` and manifest writes.
**Impact:** accessors and symbols are rejected, but a non-enumerable data property is silently omitted; two states differing only there hash identically.
**Fix:** iterate `Object.getOwnPropertyNames` and reject non-enumerable data properties.

### F-19 - `envelopeStateHash` duplicates `stateHash`

**Where:** `src/farmbench/runner/dispatcher.ts#envelopeStateHash` (lines 665-672).
**Fix:** import and call `src/farmbench/engine/facade.ts#stateHash`.

### F-20 - The committed reference artifact is labelled with the wrong ruleset

**Where:** `scripts/reference-year.ts` line 59 writes `ruleset: 'standard'`; `runScriptedFarmYears` -> `createRun` always resolves `realism_v1` (`lat.md/architecture.md#Rulesets and comparability`). If `standard` meant the difficulty tier, it is under the wrong key.
**Caller chain:** `scripts/reference-year.ts` -> `computeReferenceAttempts` (`scripts/reference-year-common.ts`) -> `runScriptedFarmYears`; the artifact is verified by `scripts/check-reference-year.ts`.
**Fix:** write the resolved `state.runConfig.rulesetId` (and difficulty separately) and regenerate the artifact.

### F-21 - The typed state-envelope codec is test-only

**Where:** `src/farmbench/engine/state/canonical.ts` and `src/farmbench/engine/state/model-canonical.ts` have no production caller; `src/farmbench/validity/authority-map.ts` (lines 120-127) describes `toCanonical` as serving "canonical persistence and digests".
**Fix:** correct the authority rationale, or wire the codec at the persistence boundary if that was intended.
