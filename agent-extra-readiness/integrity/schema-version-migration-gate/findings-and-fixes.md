# Findings and fixes — schema-version migration gate

Severity order: Critical → High → Medium → Low. Every finding cites a file/symbol pair with its live-caller chain or a fixed-seed `--seed 1` probe that produced the observed result. Probe outputs are summarized in [README.md](README.md); no value here was hand-authored.

**No Critical findings.** On the normal public path (`openRunStore` → store methods) a future schema is rejected and a legacy schema is migrated before the first read or commit. Every finding below is a gap between the documented guarantee ("before **any** snapshot read or commit", "invariants on **every** persisted read") and what the code actually enforces.

---

## F1 — High: the version gate runs only at store open, not before each read or commit

**File/symbol:** `src/farmbench/persistence/run-store.ts#openRunStore:281-313` — `assertCurrentSchema(db)` at line 296 and `migrate(db)` at line 300 are the *only* version checks; every `RunStore` method is a closure returned at line 315 with no re-check. `RunStore.db` is publicly exposed at line 113.

**Live-caller chain:** `openRunStore` → `migrate` (`:799-834`) / `assertCurrentSchema` (`:837-850`) — called exactly once. Read chain `readRun:352-385 → readLatestSnapshotImpl → readSnapshotImpl → parseSnapshotRow` contains no version call. Commit chain `commitPhase:488-511 → commitPhaseImpl:1128-1157 → writeSnapshotImpl → persistLedgerAndEvents` reads the version only for the watermark decision (`snapshot-storage.ts:141`), never to reject. Grep of `readSchemaVersion|assertCurrentSchema` found only the three call sites in `snapshot-storage.ts:141`, `run-store.ts:800`, `run-store.ts:838`.

**`--seed 1` probe** (`probe-read-bypass.ts`): open at 9, then `store.db.exec('PRAGMA user_version = 999')` → `versionAfterFutureWrite: 999`, `readWhileFuture: "read succeeded"`, `commitWhileFuture: "commit succeeded"`; then `PRAGMA user_version = 1` → `versionAfterLegacyWrite: 1`, `readWhileLegacy: "read succeeded"`, `commitWhileLegacy: "commit succeeded"`.

**Impact:** the documented guarantee "unsupported versions are rejected before any snapshot read or commit" is false for the lifetime of an open store. Any caller holding the public `db` handle can move the store to an unsupported version and keep reading and committing.

**Fix:** add `assertSupportedSchema(db)` (reuse the `readSchemaVersion` vs `MIGRATIONS` tail comparison in `assertCurrentSchema`) at the start of every read and mutating method — `readRun`, `readLatestSnapshot`, `readSnapshotStates`, `listSnapshots`, `readOpeningState`, `scoreRunAtStop`, `commitPhase`, `writeSnapshot`, `createRun`, `appendTranscriptEntries` — and throw a typed `UnsupportedSchemaError` carrying `{ observed, latest }`. Wrap `db` or re-check per operation so a post-open mutation cannot be silently honored.

---

## F2 — High: the invariant hub's `schemaVersion === 1` gate is not applied on persisted reads

**File/symbol:** `src/farmbench/engine/state/invariants.ts#assertStateInvariants:89-92` throws `state schemaVersion must be 1` when `state.schemaVersion !== 1`. `src/farmbench/persistence/persisted-json.ts#parsePersistedState:76-132` performs structural checks only and never inspects `schemaVersion`.

**Live-caller chain:** `assertStateInvariants` is called by `tick.ts:95`, `facade.ts:154,210,270`, `scheduler/index.ts:682`, `scenario.ts:473`, `effects.ts:113`, and `cli/commands/verify-run.ts:28`. The persisted-read chain `readRun → readSnapshotImpl → parseSnapshotRow → parsePersistedState` never reaches it. This contradicts `lat.md/simulation.md#Farm state and invariants:29` and `lat.md/invariants.md#Invariant hub:5` ("Invariants run on every validated tick and on every persisted read").

**`--seed 1` probe** (`probe-read-bypass.ts`): snapshot `state_json` edited to `schemaVersion: 2` with `state_hash` recomputed so the integrity check passes → `readResult: "read succeeded"`, `loadedSchemaVersion: 2`, while an explicit `assertStateInvariants(state)` threw `state schemaVersion must be 1`.

**Impact:** a hash-valid, structurally valid state with an unsupported `schemaVersion` reaches replay, scoring and observation code and is rejected only in `verify-run` or on the next tick — so settlement can consume it before the gate fires.

**Fix:** call `assertStateInvariants` on the result of every `parsePersistedState` inside `parseSnapshotRow` (or in each `RunStore` read method), and add a regression test that a hash-valid `schemaVersion:2` snapshot is rejected by `store.readRun` and cannot be scored.

---

## F3 — Medium: public `SCHEMA_VERSION = 1` contradicts the real supported DB version (9)

**File/symbol:** `src/farmbench/version.ts#SCHEMA_VERSION:8` (`export const SCHEMA_VERSION = 1`), re-exported by `src/farmbench/public/ops-config.ts:9`. The actual support boundary is `MIGRATIONS[MIGRATIONS.length-1].version` at `run-store.ts:801,839`.

**Live-caller chain:** `version.ts#SCHEMA_VERSION` → `public/ops-config.ts:9` → public API. A grep for `SCHEMA_VERSION` in `src/` shows no gating caller — it is a published constant with no live consumer. Three unrelated "schema version" notions coexist: this constant (1), `FarmState.schemaVersion` (`state/types.ts:359`, gated at `invariants.ts:90`), and DB `PRAGMA user_version` (1–9).

**`--seed 1` probe** (`probe-store-gate.ts`): `migrationVersions: [1..9]`, `migrationLatest: 9`, `publicSchemasVersion: 1`, `singleSourceOfTruthMatchesPublicConstant: false`.

**Impact:** `lat.md/public-api.md#Versioning:23` claims `SCHEMA_VERSION` "versions persisted artifact shapes," but an agent reading it is told the schema is 1 while the store requires 9. It is the "published helper with no live caller" the lens asks us to flag.

**Fix:** derive the public constant from `MIGRATIONS` (or rename it `STATE_SCHEMA_VERSION` and document that it is the FarmState shape version), export `latestSupportedSchemaVersion()` from `src/farmbench/public/persistence.ts`, and update `lat.md/public-api.md#Versioning` to distinguish the three version notions.

---

## F4 — Medium: no agent-facing surface exposes current or latest supported schema version

**File/symbol:** `src/farmbench/tools/registry.ts#TOOL_REGISTRY` (line ~580) and `src/farmbench/tools/registry/observability.ts#observabilityToolEntries` expose telemetry/observation tools but no schema-version tool; `src/farmbench/engine/observe.ts#buildObservation:667` has no version field.

**Live-caller chain:** the registry is consumed by `src/farmbench/runner/dispatcher.ts#invokeTool` and by `src/farmbench/providers/prompt.ts#providerToolsForSession`; `buildObservation` feeds the per-round prompt. Neither carries store version information.

**`--seed 1` probe:** grep of `src/farmbench/tools/**` for `user_version|MIGRATIONS|schema.?version|latestVersion` returned no files; `probe-store-gate.ts` obtained the values only by importing internals directly.

**Impact:** stage 1 of the loop (orientation) cannot be completed through the public tool surface — the agent cannot learn whether its store is supported before it reads or commits.

**Fix:** add a read-only `get_store_schema` tool to `observabilityToolEntries` returning `{ currentUserVersion, latestSupportedVersion, migrations }` from `readSchemaVersion` and the `MIGRATIONS` tail, and add a `persistence` view to `buildObservation` with the same fields.

---

## F5 — Low: `migrate` trusts `PRAGMA user_version` without verifying the claimed schema's tables

**File/symbol:** `src/farmbench/persistence/run-store.ts#migrate:799-834` reads the version at line 800 and applies only later migrations (line 809). `backfillNormalizedRecords:946-964` then prepares `INSERT INTO ledger ...` unconditionally.

**Live-caller chain:** `openRunStore:300 → migrate → backfillNormalizedRecords:961 → persistLedgerAndEvents → statementsFor(db).get('INSERT INTO ledger ...')` (`snapshot-storage.ts:154`).

**Probe:** a store labeled `user_version = 1` but missing the v1 tables made `openRunStore` crash with `SQLiteError: no such table: ledger` at `statement-cache.ts:29`, rather than a typed rejection. (The in-tree tests build *consistent* legacy schemas, so this case is untested.)

**Impact:** a corrupt or mislabeled legacy store produces an opaque low-level crash instead of a diagnosable unsupported-schema error.

**Fix:** at the start of `migrate`, verify the tables/columns required by the claimed version via `sqlite_master` and throw `PersistedDataError('INVALID_PERSISTED_DATA', ...)` on mismatch; add a test for a mislabeled v1 store.

---

## F6 — Low: raw snapshot row helpers are exported and unguarded

**File/symbol:** `src/farmbench/persistence/snapshot-storage.ts#readSnapshotImpl:269-285`, `#readLatestSnapshotImpl:261-266`, `#parseSnapshotRow:242-258` are exported and accept a raw `Database` with no `readSchemaVersion` / migration call. `src/farmbench/public/persistence.ts:40-44` does not export them, so they are internal-only, but any in-tree caller can bypass the facade.

**Live-caller chain:** `run-store.ts` imports them at lines 26–33; no other production caller. The public barrel exports only `openRunStore`.

**`--seed 1` probe:** `probe-read-bypass.ts` showed the facade itself is unguarded after open (F1); the row helpers have the same property with no compensating open-time gate at all.

**Impact:** the "a read path that skips migration can load pre-v5 rows" seam exists at the row layer; safety depends entirely on every caller going through `openRunStore`.

**Fix:** remove the exports (make them module-private) or wrap them with `assertSupportedSchema(db)` so no unmigrated handle can load a row; keep `openRunStore` as the only public construction path.

---

## F7 — Low: test harness does not cover post-open version changes or hash-valid version tampering

**File/symbol:** `tests/unit/persistence/run-store.test.ts:282-317` checks future rejection and read-only legacy refusal only at `openRunStore`; `tests/unit/persistence/integrity.test.ts:59-125` checks hash mismatch and malformed JSON.

**Live-caller chain:** `bun test tests/unit/persistence/run-store.test.ts tests/unit/persistence/integrity.test.ts` → 21 pass / 0 fail / 85 assertions, but none mutate `user_version` after open nor set `schemaVersion` while keeping the hash valid.

**`--seed 1` probe:** `probe-read-bypass.ts` exercised both uncovered cases and found they succeed, confirming the suite cannot detect F1/F2.

**Impact:** the suite green result is not evidence that migration-before-read is enforced per operation, contrary to stage 8 of the lens.

**Fix:** add the two regression tests in F1/F2 plus a seed-1 full-season assertion that `readSchemaVersion(store.db) === MIGRATIONS latest` at every Nth commit.

---

## Severity summary

| ID | Severity | One-line |
|---|---|---|
| F1 | High | Version gate fires only at `openRunStore`; reads/commits succeed at `user_version` 999 and 1 after open |
| F2 | High | `assertStateInvariants`' `schemaVersion===1` gate absent from persisted reads; `schemaVersion:2` state loads with valid hash |
| F3 | Medium | Public `SCHEMA_VERSION = 1` contradicts real supported DB version 9 and has no gating caller |
| F4 | Medium | No tool/observation exposes current or latest supported schema version to the agent |
| F5 | Low | Mislabeled legacy store crashes with raw `no such table: ledger` instead of a typed rejection |
| F6 | Low | Exported row helpers `readSnapshotImpl`/`parseSnapshotRow` take a raw `Database` with no version guard |
| F7 | Low | Persistence tests never mutate `user_version` after open nor tamper `schemaVersion` with a valid hash |
