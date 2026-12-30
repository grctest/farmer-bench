# 05 — Mutation probe

Attempt to rewrite a committed row through any public path and observe whether it is rejected.

**Verdict:** No public rewrite path exists — the agent surface is append-only by construction, so a committed row cannot be rewritten through tools. Two guard behaviours were probed directly:

1. Re-appending the same `posting_id` with different content after a rescan is **rejected** (`ledger posting POST-000001 changed after commit`).
2. Editing an existing posting **below the append watermark** in memory and re-committing is **accepted** (watermark blind spot) — the next snapshot carries the edited row while the normalized `ledger` row keeps the original content.

## Docs that define intent

- [[lat.md/persistence-formats.md#Snapshot storage module]]: "`persistLedgerAndEvents` appends only records newer than the per-run watermark and rejects any post-commit edit to a ledger posting or event."
- [[lat.md/persistence.md]]: the store is the durable audit trail; "content-addressed ledger/event rows are intentionally retained across `truncateRunAfter`".
- [[lat.md/provenance-integrity.md#Snapshot integrity]]: content-addressing makes re-persistence idempotent and prevents a rewrite from landing.

## Probe results (`runtime-probed`, `--seed 1`)

`probes/probe-postcommit.seed1.ts`:

| Mutation attempt | Path | Observed result |
|---|---|---|
| Any ledger/event rewrite tool | `TOOL_REGISTRY` scan for `/(ledger|posting|void|revers|edit_record|rewrite|amend)/` | `publicRewriteToolNames: []` — **no public rewrite path** |
| In-place edit of `POST-000001` memo + re-commit at a new tick | `store.commitPhase(...)` with edited `state.ledger.postings` | `watermarkedEditResult: "accepted"`, `normalizedRowIntact: true`, `snapshotCarriesRewrittenMemo: true` |
| Same `posting_id` with different content, forced through full rescan (`posting_watermark = 0`) | `store.commitPhase(...)` | `rejected: Error: ledger posting POST-000001 changed after commit` |

## Why the watermark edit slips through (`source-verified`)

In `src/farmbench/persistence/snapshot-storage.ts#persistLedgerAndEvents`:

```ts
const postingStart =
  state.ledger.postings.length < watermarks.postingCount
    ? 0
    : watermarks.postingCount;
...
for (const posting of state.ledger.postings.slice(postingStart)) { ... }
```

Once `postings.length >= postingCount`, only indices `[postingCount, length)` are inspected. Any edit to indices `[0, postingCount)` is invisible to the content-addressed guard. The guard triggers only when the array shrinks below the watermark (forcing a rescan) or when a **new** id collides.

The probe confirms both sides: the normalized `ledger` table still holds the original `payload_json`/`row_hash` (so `readLedgerEvidence` still verifies), while the newly committed snapshot (new `state_hash`) embeds the rewritten memo. No runtime path reconciles the snapshot's embedded postings with the normalized rows (`snapshotRowHashes` in `src/farmbench/persistence/run-store.ts` is only used by the v10 `backfillRowHashes` migration).

## Reachability

- No current `src/farmbench/tools/**` code mutates an existing `state.ledger.postings` entry or `state.events` entry in place (verified by search for `postings`/`events` reassignment; `postLedgerEntry` in `src/farmbench/engine/ledger.ts` always appends a new posting with a monotonic id).
- Therefore this is a **latent** gap: not reachable through today's tools, but it weakens the documented "any post-commit edit" guarantee and would become live if any tool amended an existing record or if a replay/restore path rewound state without shrinking the posted arrays.

## Fix

1. In `src/farmbench/persistence/snapshot-storage.ts#persistLedgerAndEvents`, when `hasRowHashes` and `postingStart > 0`, loop over `state.ledger.postings.slice(0, postingStart)` and compare each recomputed payload/hash to the stored row for that `posting_id`; throw `PersistedDataError('ROW_HASH_MISMATCH', 'ledger posting ... differs from committed row')` on mismatch. Do the same for `state.events.slice(0, eventStart)`.
2. Add a read-time consistency check so a snapshot whose embedded ledger/events disagree with the normalized rows fails verification (`verifyRun` / replay).
3. Document explicitly that corrections must be append-only (reversing postings); add a regression test in `tests/unit/persistence/integrity.test.ts` covering the in-place-below-watermark edit.

## Evidence

- `runtime-probed`: `probes/probe-postcommit.seed1.ts` → `publicRewriteToolNames`, `mutationProbe`, `appendCollisionProbe`.
- `source-verified`: `src/farmbench/persistence/snapshot-storage.ts#persistLedgerAndEvents`, `src/farmbench/engine/ledger.ts#postLedgerEntry`, `src/farmbench/persistence/run-store.ts#backfillRowHashes`.
