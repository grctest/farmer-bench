# Stage 8 - Evidence and settlement

Does a fixed-seed 365-day year show committed rows immutable, or is post-commit mutation silently accepted or only logged?

## Source-level evidence (runtime not re-probed)

- **Not silently accepted, not merely logged**: a differing rewrite throws in `persistLedgerAndEvents` (`snapshot-storage.ts:190-201,209-220`), and a tampered row throws on read (`parseHashedRow`, `:232-249`). Both are hard failures.
- **Append-only by construction**: the SQL insert is `ON CONFLICT DO NOTHING` with no `UPDATE` on `ledger`/`events` anywhere in `src/farmbench/persistence` (only `run_meta`, `inference_request` and migration metadata are updated).
- The state hash, per-row hashes and the archive root form a layered evidence chain (`lat.md/provenance-integrity.md`).
- The 365-day season commits a snapshot per phase (or nightly) through the same `commitPhase` transaction (`run-store.ts:1192-1202`), so every committed posting/event in a season passes the same path.

## What is missing for a fully evidenced claim

- No `--seed 1` season with a deliberate post-commit rewrite was executed (overnight rules). The decisive probe: commit a phase, then attempt to re-persist an altered posting through the store API and assert the throw; then alter `payload_json` directly and assert `readLedgerRows` throws `ROW_HASH_MISMATCH`.
- No test pins the divergent-replay rejection message.

## Verdict

Post-commit immutability is source-verified as enforced. Runtime not re-probed (environment restriction, not a source finding).
