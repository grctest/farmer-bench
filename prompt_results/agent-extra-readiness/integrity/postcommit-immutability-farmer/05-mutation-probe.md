# Stage 5 — Mutation probe

The prompt asks whether a same-id rewrite is rejected rather than silently accepted or only logged.

**What works (`source-verified`).** `persistLedgerAndEvents` reacts to `result.changes === 0` by reading the stored row and comparing both `payload_json` and `row_hash`, throwing `ledger posting … changed after commit` / `event … changed after commit` (`snapshot-storage.ts:190-201,209-220`). This is enforcement (a thrown error), not an advisory log. Live chain: `commitPhaseImpl` → `writeSnapshotImpl` → `persistLedgerAndEvents`.

**What is broken/missing (`source-verified`).** The conflict check runs only over `.slice(postingStart)` / `.slice(eventStart)` (`:155-160,184,203`); an in-place rewrite of a row *before* the stored watermark is not compared on write. See F3.

**Fix.** At v10+, iterate all postings/events on write (the insert is already idempotent via `ON CONFLICT DO NOTHING`) or add a periodic full verification keyed by tick; add a regression test. See F3 in `findings-and-fixes.md`.
