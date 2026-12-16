# Stage 2 — Posting commit

Question: trace `persistLedgerAndEvents`; does it append rows in a way that fixes their content at commit?

## What works

- `src/farmbench/persistence/snapshot-storage.ts#persistLedgerAndEvents` inserts each posting with `ON CONFLICT (run_id, posting_id) DO NOTHING`; when the insert changes nothing it reads the existing row and throws `ledger posting <id> changed after commit` if either the canonical payload or the stored row hash differs (source-verified, lines 141–225).
- The payload is `canonicalStringify(posting)` and the row hash is `sha256HexUtf8(payload)` - the content is fixed by commit.
- Append watermarks (`readWatermarks`/`writeWatermarks`) make the write incremental; a rollback below the watermark triggers a rescan from zero, and the equality guard keeps re-persistence idempotent (lines 155–170, 218–225).

## What is broken or missing

- The guard throws a plain `Error`, not a typed `PersistedDataError` with a stable code (F1).

## Evidence

- Source-verified: `snapshot-storage.ts` lines 128–300.
