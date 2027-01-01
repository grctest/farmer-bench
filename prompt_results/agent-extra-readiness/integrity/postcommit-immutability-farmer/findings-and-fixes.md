# Findings and fixes

Severity-ranked for the **post-commit immutability** lens. Each finding cites a file/symbol pair with its live-caller chain or a fixed-seed (`--seed 1`) dispatcher probe result.

---

## F1 — Medium — Watermark blind spot: in-place edits below the watermark are accepted

**Evidence class:** `runtime-probed` + `source-verified`.

`src/farmbench/persistence/snapshot-storage.ts#persistLedgerAndEvents` (lines 159–241):

```ts
const postingStart =
  state.ledger.postings.length < watermarks.postingCount
    ? 0
    : watermarks.postingCount;
...
for (const posting of state.ledger.postings.slice(postingStart)) { ... }
```

Once the arrays are at or above the watermark, only the suffix `[postingStart, length)` is inspected. An in-place edit to an earlier posting/event is not seen by the content-addressed guard.

**Seed-1 probe** (`probes/probe-postcommit.seed1.ts`): editing `POST-000001`'s memo after commit and calling `commitPhase` produced:

- `watermarkedEditResult: "accepted"`
- `normalizedRowIntact: true` (the `ledger` row still holds the old memo/hash)
- `snapshotCarriesRewrittenMemo: true` (the new snapshot embeds the altered memo)

The same probe showed the guard *does* fire when the array is rescanned: `appendCollisionProbe: "rejected: Error: ledger posting POST-000001 changed after commit"`.

**Reachability:** latent. No current tool mutates an existing `state.ledger.postings`/`state.events` element (search of `src/farmbench/tools/**`), and `postLedgerEntry` (`src/farmbench/engine/ledger.ts`) always appends. It would go live in any future amend/void-from-edit path or a restore that rewinds without shrinking the arrays.

**Fix:** in `persistLedgerAndEvents`, when `hasRowHashes` and `postingStart > 0`, verify the existing prefix against the stored rows before appending:

```ts
for (const [index, posting] of state.ledger.postings.slice(0, postingStart).entries()) {
  const payload = canonicalStringify(posting);
  const payloadHash = sha256HexUtf8(payload);
  const existing = readPosting.get(runId, posting.id) as
    | { payload_json: string; row_hash: string | null }
    | null;
  if (
    existing === null ||
    existing.payload_json !== payload ||
    (existing.row_hash !== null && existing.row_hash !== payloadHash)
  ) {
    throw new PersistedDataError(
      'ROW_HASH_MISMATCH',
      `ledger posting ${posting.id} differs from its committed row`,
    );
  }
}
```

Mirror the loop for `state.events.slice(0, eventStart)`. Add a regression test to `tests/unit/persistence/integrity.test.ts` for an in-place-below-watermark edit.

---

## F2 — Medium — Post-commit integrity state is not observable through the agent tool surface

**Evidence class:** `runtime-probed` + `source-verified`.

- `get_observation` returns `stateHash` (domain-prefixed `src/farmbench/engine/facade.ts#stateHash`) and the current-day `activity.postings`/`activity.events` only (`src/farmbench/engine/observe.ts#buildObservation`).
- No registered tool calls `RunStore.readLedgerEvidence` / `readEventEvidence` / `readSnapshotStates` / `listSnapshots`; the only callers are `src/_elysia/app/src/routes/runs.ts:288,718,750` and `src/farmbench/cli/commands/timeline.ts:38` / `replay.ts:225,357,505`.
- The seed-1 probe confirmed `publicRewriteToolNames: []` — an agent can neither attempt a post-commit rewrite nor query the persisted row hashes/verification status. The persona's core check ("attempt to alter a committed row and see whether the stored record or its hash changes") is therefore **not performable through the public tool surface**.

**Fix:** add a read-only observe tool in `src/farmbench/tools/registry/observe.ts` (wire it to `session.persistence.store`/`runId` as `dispatcher.ts:1588-1592` already does for evidence): return bounded, paginated posting/event summaries with `postingId`, `tick`, `verified`, and the snapshot `stateHash`; expose both hash families via `src/farmbench/validity/state-identity.ts`. Also add an optional `includePostings`/`cursor` window to `get_financial_report`.

---

## F3 — Low-Medium — `verify-run` does not recompute ledger/event row hashes

**Evidence class:** `source-verified`.

`src/farmbench/cli/commands/verify-run.ts#runVerifyRun` calls `store.readRun` (latest snapshot hash), `verifyRunManifest`, and `verifyRunArchiveManifest`, but never `store.readLedgerEvidence` or `store.readEventEvidence`. A tampered `ledger.payload_json` is caught by `readLedgerEvidence` (probe: `ROW_HASH_MISMATCH`) but `verify-run` would only catch it indirectly via the whole-file archive digest, if an archive manifest exists.

**Fix:** in `runVerifyRun`, add:

```ts
store.readLedgerEvidence(runId);
store.readEventEvidence(runId);
store.readSnapshotStates(runId);
```

and report the `PersistedDataError` code/message (`STATE_HASH_MISMATCH` / `ROW_HASH_MISMATCH`) in the non-zero exit output.

---

## F4 — Low — Snapshot/ledger reconciliation runs only during migration

**Evidence class:** `source-verified`.

`src/farmbench/persistence/run-store.ts#snapshotRowHashes` (line 1137) is called only by `backfillRowHashes` (line 1169) during migration v10. Normal reads validate snapshot state against `state_hash` and ledger rows against `row_hash` independently, but never assert they agree. Combined with F1, a snapshot can carry a posting that disagrees with its `ledger` row without any read failing.

**Fix:** extract a `verifySnapshotMatchesLedger(db, runId, snapshotId)` helper from `snapshotRowHashes` and call it from `readSnapshotStates`, `verifyRun`, and the replay path.

---

## F5 — Low — No public rewrite/reversal path at all

**Evidence class:** `runtime-probed` + `source-verified`.

The registry scan returned zero tools matching `/(ledger|posting|void|revers|edit_record|rewrite|amend)/`. Immutability holds trivially, but the documented "rejects any post-commit edit" guarantee is never exercised by agent actions. If corrections are needed later, they must be append-only reversing postings.

**Fix:** document the append-only correction policy in `lat.md/persistence.md` and `lat.md/tools.md`; if corrections become a product need, add an explicit `void_posting` that appends a reversing posting and never mutates the original.

---

## Caller / liveness summary

| Symbol | Live caller chain | Status |
|---|---|---|
| `snapshot-storage.ts#persistLedgerAndEvents` | `writeSnapshotImpl:68` → `commitPhaseImpl:1431` → `RunStore.commitPhase` → `commitSessionPhase` (`session-commit.ts:87`) → `advanceInteractivePhase` (`dispatcher.ts:814,1722`); plus `backfillNormalizedRecords:1230` | live |
| `snapshot-storage.ts#parseSnapshotRow` | `readSnapshotStates:679`, `readSnapshotImpl:1025`, `readOpeningStateImpl:1021` → `readLatestSnapshot`/`readRun` → dispatcher restore, CLI verify-run, `replay-cursor.ts:84` | live |
| `snapshot-storage.ts#parseHashedRow` | `parseLedgerRow`/`parseEventRow` → `readLedgerRows:294`/`readEventRows:304` → `RunStore.readLedgerEvidence:648`/`readEventEvidence:651` → web route `runs.ts:288`/`718` | live (operator-side only) |
| `snapshot-storage.ts#writeSnapshotImpl` | `run-store.ts:403` (`createRun`), `551` (`writeSnapshot`), `1431` (`commitPhaseImpl`) | live |
| `snapshot-storage.ts#writeWatermarks` / `readWatermarks` | `persistLedgerAndEvents`; `readWatermarksOrNull` → `RunStore.readAppendWatermarks` | live |
| `snapshot-storage.ts#readSchemaVersion` | `persistLedgerAndEvents`, `openRunStore`, routes | live |
| `engine/observe.ts#buildObservation` | `observe.ts` `get_observation` (order 0) → dispatcher `invokeTool` | live |
| `tools/input-schema-fallbacks.ts#fallbackArgKeysFor` | `registry.ts` tool schema assembly | live |

No documented helper named in `lat.md/persistence-formats.md#Snapshot storage module` was found without a live caller.

---

# Implementation status

Implemented and verified on 2026-12-31 against the current tree. Every finding below is closed by a code change with a targeted regression test or probe; the append-only policy is documented rather than replaced by a rewrite tool.

| Finding | Severity | Status | Files and symbols changed | Test / probe evidence | Intentional behavior change |
|---|---|---|---|---|---|
| F1 — Watermark blind spot | Medium | Implemented and verified | `src/farmbench/persistence/snapshot-storage.ts#persistLedgerAndEvents` (prefix re-verification for postings and events when `hasRowHashes` and the watermark is non-zero, throwing `PersistedDataError('ROW_HASH_MISMATCH', ...)`) | `tests/unit/persistence/integrity.test.ts` → "an in-place edit below the append watermark is rejected" and "an in-place event edit below the append watermark is rejected"; audit probe now reports `watermarkedEditResult: "rejected: ROW_HASH_MISMATCH"`, `snapshotCarriesRewrittenMemo: false` | Re-committing an altered prefix now throws `ROW_HASH_MISMATCH` instead of silently writing a divergent snapshot |
| F2 — Integrity state not observable to the agent | Medium | Implemented and verified | `src/farmbench/tools/registry/observe.ts#commitIntegrityTool` (new read-only `get_commit_integrity`, order 6.55, explicit closed schema); `src/farmbench/tools/registry/observe.ts#financialReportTool` (`includePostings` + `cursor`/`limit`); `src/farmbench/tools/registry/observe.ts#verifiedPostingSummary`/`#verifiedEventSummary`; `src/farmbench/persistence/snapshot-storage.ts#verifyHashedRowPayload`; `tests/unit/tools/registry-inventory.test.ts` tool list | `tests/unit/persistence/integrity.test.ts` → "get_commit_integrity exposes verified rows and detects tampering"; `tests/unit/tools/financial-report.test.ts` → "includePostings pages the committed posting rows in the window"; `probes/probe-postcommit-fixed.seed1.ts` → `integrityTool.verified: true`, `snapshotMatchesObservation: true` | The agent can now query per-row verification, raw/canonical state hashes, append watermarks and the correction policy; `get_financial_report` admits `includePostings` |
| F3 — `verify-run` did not recompute ledger/event row hashes | Low-Medium | Implemented and verified | `src/farmbench/cli/commands/verify-run.ts#runVerifyRun` (calls `readLedgerEvidence`, `readEventEvidence`, `readSnapshotStates` and reports `PersistedDataError` codes) | `tests/unit/persistence/integrity.test.ts` → "verify-run recomputes ledger row hashes and reports the failure code" | A tampered ledger/event row now fails `verify-run` with the typed code (`ROW_HASH_MISMATCH`/`STATE_HASH_MISMATCH`) instead of relying on an archive digest |
| F4 — Snapshot/ledger reconciliation only on migration | Low | Implemented and verified | `src/farmbench/persistence/snapshot-storage.ts#readNormalizedRowIndex`, `#assertSnapshotMatchesNormalizedRows`, `#verifySnapshotMatchesLedger`; `src/farmbench/persistence/run-store.ts#RunStore.readSnapshotStates`, `#readOpeningStateImpl`; `src/farmbench/persistence/snapshot-storage.ts#readSnapshotImpl` | `tests/unit/persistence/integrity.test.ts` → "a snapshot that disagrees with its normalized rows fails reconciliation"; `probes/probe-postcommit-fixed.seed1.ts` → `snapshotLedgerReconciliation: "blocked: ROW_HASH_MISMATCH"` | Snapshot reads now fail `ROW_HASH_MISMATCH` when a frame disagrees with the normalized rows, even if both hashes are internally valid |
| F5 — No public rewrite path | Low | Implemented and verified (policy documented) | `lat.md/persistence.md#Run store`, `lat.md/persistence-formats.md#Snapshot storage module`, `lat.md/tools.md#Observations`, `lat.md/tool-catalog.md#Observation and memory`; the new `get_commit_integrity` tool publishes `appendOnly: true` and `correctionPolicy` | `lat check`; docs verify with `lat.md/tests/unit-persistence.md#post-commit immutability` | No rewrite/reversal tool was added: committed rows stay immutable and corrections must append a reversing posting |

## Notes

- `tests/unit/persistence/integrity.test.ts` also had a stale expectation in "shape-valid state with broken invariants is rejected on read": it wrote `state_hash = NULL` and expected `INVALID_PERSISTED_DATA`, but the documented fail-closed rule rejects a null hash as `STATE_HASH_MISMATCH` first. The test now stamps a recomputed digest so the invariant check is what rejects the row; the fail-closed null-hash behavior is unchanged.
- `docs/reference/tools/observe.json` (generated) was not regenerated; it does not list `get_commit_integrity` and does not show the new `get_financial_report` properties. Regenerate with `bun run docs:tools` if the generated reference is expected to track the live tool surface.
